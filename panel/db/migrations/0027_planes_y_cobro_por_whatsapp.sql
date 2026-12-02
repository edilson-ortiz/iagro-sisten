-- =====================================================================
-- 0027 · Cobro por WhatsApp: planes con QR, consultas de gracia y pedidos de pago
--  · Prueba por vencer → aviso en cada respuesta del bot. Vencida → N consultas de gracia, después solo un
--    adelanto y el botón "💳 Ver planes".
--  · "💳 Ver planes" → imagen con los planes y un botón por plan. Al elegir uno, el bot manda su QR, registra
--    el pedido y pasa la conversación a un asesor (etiquetas humano + pago_pendiente).
--  · El asesor verifica en Chatwoot y pone la etiqueta pago_verificado (o pago_rechazado): el panel
--    (webhook de Chatwoot) activa el plan, devuelve la conversación al bot y le avisa al cliente.
-- =====================================================================

ALTER TABLE bot_clima.planes ADD COLUMN IF NOT EXISTS destacado boolean NOT NULL DEFAULT false;
ALTER TABLE bot_clima.planes ADD COLUMN IF NOT EXISTS subtitulo varchar(60);
ALTER TABLE bot_clima.planes ADD COLUMN IF NOT EXISTS qr bytea;
ALTER TABLE bot_clima.planes ADD COLUMN IF NOT EXISTS qr_tipo varchar(40);
COMMENT ON COLUMN bot_clima.planes.destacado IS 'Se muestra como RECOMENDADO en la imagen de planes del bot';
COMMENT ON COLUMN bot_clima.planes.qr IS 'Imagen del QR de pago de este plan (la manda el bot al elegir el plan)';

ALTER TABLE bot_clima.usuarios ADD COLUMN IF NOT EXISTS gracia_usadas integer NOT NULL DEFAULT 0;
ALTER TABLE bot_clima.usuarios ADD COLUMN IF NOT EXISTS gracia_vence_el date;
COMMENT ON COLUMN bot_clima.usuarios.gracia_usadas IS 'Consultas de gracia usadas desde gracia_vence_el (el último vencimiento)';

CREATE TABLE IF NOT EXISTS bot_clima.pagos_pedidos (
  id          bigserial      PRIMARY KEY,
  telefono    varchar(20)    NOT NULL,
  usuario_id  bigint         REFERENCES bot_clima.usuarios(id) ON DELETE SET NULL,
  plan_id     bigint         REFERENCES bot_clima.planes(id) ON DELETE SET NULL,
  monto       numeric(10, 2) NOT NULL DEFAULT 0,
  estado      varchar(12)    NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'pagado', 'rechazado', 'cancelado')),
  creado_el   timestamptz    NOT NULL DEFAULT now(),
  resuelto_el timestamptz,
  nota        text
);
CREATE INDEX IF NOT EXISTS idx_pagos_pedidos_tel ON bot_clima.pagos_pedidos (telefono, creado_el DESC);
COMMENT ON TABLE bot_clima.pagos_pedidos IS 'Plan que el cliente eligió en WhatsApp, hasta que un asesor verifica el pago';

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden) VALUES
('gracia_consultas', '3', 'numero', 'suscripcion', 'Consultas de gracia al vencer',
 'Consultas de pronóstico que el bot de WhatsApp sigue respondiendo después de vencer el plan. Después, solo un adelanto y los planes.', 16),
('aviso_plan_dias', '3', 'numero', 'suscripcion', 'Avisar que el plan vence (días antes)',
 'Desde cuántos días antes del vencimiento el bot de WhatsApp agrega el aviso "Tu plan vence en N días".', 17)
ON CONFLICT DO NOTHING;

-- Planes que ofrece el bot (los 3 primeros activos con precio): texto del botón ≤ 20 caracteres
CREATE OR REPLACE FUNCTION bot_clima.wa_planes() RETURNS jsonb
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'id', p.id, 'nombre', p.nombre, 'subtitulo', p.subtitulo, 'dias', p.dias, 'monto', p.monto,
           'moneda', p.moneda, 'destacado', p.destacado, 'qr', p.qr IS NOT NULL,
           'precio', p.precio || CASE WHEN p.moneda = 'BOB' THEN ' Bs' ELSE ' ' || p.moneda END,
           'boton', left(p.nombre || ' · ' || p.precio || CASE WHEN p.moneda = 'BOB' THEN ' Bs' ELSE ' ' || p.moneda END, 20)
         ) ORDER BY p.orden, p.id), '[]'::jsonb)
    FROM (SELECT x.*, rtrim(rtrim(x.monto::text, '0'), '.') AS precio
            FROM bot_clima.planes x WHERE x.activo AND x.monto > 0 ORDER BY x.orden, x.id LIMIT 3) p
$$;

-- wa_cliente ahora también dice el estado del plan y registra el plan elegido con su botón
DROP FUNCTION IF EXISTS bot_clima.wa_cliente(text, text, double precision, double precision, text);
CREATE OR REPLACE FUNCTION bot_clima.wa_cliente(
  p_telefono text, p_nombre text, p_lat double precision, p_lon double precision, p_codigo_invitado text,
  p_texto text DEFAULT NULL, p_consulta boolean DEFAULT false
) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  v_tel      text := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
  v_r        jsonb;
  v_guardada boolean := false;
  v_nuevo    boolean := false;
  v_u        bot_clima.usuarios;
  v_planes   jsonb := bot_clima.wa_planes();
  v_elegido  jsonb;
  v_hoy      date := bot_clima.hoy();
  v_gracia   integer := GREATEST(bot_clima.cfg_num('gracia_consultas', 3)::int, 0);
  v_aviso    integer := GREATEST(bot_clima.cfg_num('aviso_plan_dias', 3)::int, 0);
  v_dias     integer;
  v_usadas   integer := 0;
  v_acceso   boolean := true;
  v_estado   text;
BEGIN
  IF length(v_tel) < 8 THEN RETURN NULL; END IF;

  IF nullif(trim(p_codigo_invitado), '') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM bot_clima.usuarios WHERE telefono = v_tel) THEN
    PERFORM bot_clima.registro_chat_guardar(v_tel, 'ESPERANDO_UBICACION', 'fc', NULL, NULL, p_codigo_invitado);
  END IF;

  IF p_lat IS NOT NULL AND p_lon IS NOT NULL THEN
    v_r := bot_clima.registrar_desde_chat(v_tel, nullif(trim(p_nombre), ''), p_lat, p_lon, NULL, 'pin', NULL);
    v_guardada := true;
    v_nuevo := coalesce((v_r->>'es_nuevo')::boolean, false);
  END IF;

  SELECT * INTO v_u FROM bot_clima.usuarios WHERE telefono = v_tel;

  -- Tocó el botón de un plan ("3 meses · 95 Bs"): queda el pedido (reemplaza al que tuviera pendiente)
  IF nullif(trim(p_texto), '') IS NOT NULL THEN
    SELECT e INTO v_elegido FROM jsonb_array_elements(v_planes) e WHERE lower(e->>'boton') = lower(trim(p_texto)) LIMIT 1;
    IF v_elegido IS NOT NULL THEN
      UPDATE bot_clima.pagos_pedidos SET estado = 'cancelado', resuelto_el = now()
       WHERE telefono = v_tel AND estado = 'pendiente';
      INSERT INTO bot_clima.pagos_pedidos (telefono, usuario_id, plan_id, monto)
      VALUES (v_tel, v_u.id, (v_elegido->>'id')::bigint, (v_elegido->>'monto')::numeric);
    END IF;
  END IF;

  -- Estado del plan: activo | por_vencer | gracia | bloqueado | sin_registro
  IF v_u.id IS NULL THEN
    v_estado := 'sin_registro';
  ELSE
    v_dias := v_u.vence_el - v_hoy;
    IF v_dias >= 0 THEN
      v_estado := CASE WHEN v_dias <= v_aviso THEN 'por_vencer' ELSE 'activo' END;
    ELSE
      -- Las consultas de gracia se cuentan desde el último vencimiento (renovar las reinicia)
      IF v_u.gracia_vence_el IS DISTINCT FROM v_u.vence_el THEN
        UPDATE bot_clima.usuarios SET gracia_usadas = 0, gracia_vence_el = vence_el WHERE id = v_u.id;
        v_u.gracia_usadas := 0;
      END IF;
      v_usadas := v_u.gracia_usadas;
      IF p_consulta THEN
        IF v_usadas < v_gracia THEN
          v_usadas := v_usadas + 1;
          UPDATE bot_clima.usuarios SET gracia_usadas = v_usadas WHERE id = v_u.id;
          v_estado := 'gracia';
        ELSE
          v_acceso := false;
          v_estado := 'bloqueado';
        END IF;
      ELSE
        v_estado := CASE WHEN v_usadas < v_gracia THEN 'gracia' ELSE 'bloqueado' END;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'id', v_u.id, 'nombre', v_u.nombre, 'zona', v_u.zona, 'lat', v_u.latitud, 'lon', v_u.longitud,
    'ubicacion_guardada', v_guardada, 'nuevo', v_nuevo,
    'plan', jsonb_build_object(
      'estado', v_estado, 'tipo', v_u.estado, 'vence_el', v_u.vence_el, 'dias_restantes', v_dias,
      'gracia_restante', GREATEST(v_gracia - v_usadas, 0), 'acceso', v_acceso,
      'pendiente', EXISTS (SELECT 1 FROM bot_clima.pagos_pedidos WHERE telefono = v_tel AND estado = 'pendiente')),
    'planes', v_planes,
    'plan_elegido', v_elegido);
END $$;

-- El asesor verificó (o rechazó) el pago en Chatwoot: activa el plan del último pedido pendiente
CREATE OR REPLACE FUNCTION bot_clima.confirmar_pedido(p_telefono text, p_aprobado boolean, p_nota text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  v_tel  text := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
  v_p    bot_clima.pagos_pedidos;
  v_u    bot_clima.usuarios;
  v_plan bot_clima.planes;
  v_pago bot_clima.pagos;
BEGIN
  SELECT * INTO v_p FROM bot_clima.pagos_pedidos
   WHERE telefono = v_tel AND estado = 'pendiente' ORDER BY creado_el DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'motivo', 'sin_pedido'); END IF;
  SELECT * INTO v_plan FROM bot_clima.planes WHERE id = v_p.plan_id;

  IF NOT p_aprobado THEN
    UPDATE bot_clima.pagos_pedidos SET estado = 'rechazado', resuelto_el = now(), nota = p_nota WHERE id = v_p.id;
    RETURN jsonb_build_object('ok', true, 'aprobado', false, 'plan', v_plan.nombre, 'monto', v_p.monto);
  END IF;

  SELECT * INTO v_u FROM bot_clima.usuarios WHERE telefono = v_tel;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'motivo', 'sin_registro', 'plan', v_plan.nombre); END IF;

  v_pago := bot_clima.registrar_pago(v_u.id, v_p.plan_id, v_p.monto, NULL, NULL, coalesce(p_nota, 'Pago verificado en Chatwoot'));
  UPDATE bot_clima.pagos_pedidos SET estado = 'pagado', resuelto_el = now(), usuario_id = v_u.id, nota = p_nota WHERE id = v_p.id;
  UPDATE bot_clima.usuarios SET gracia_usadas = 0 WHERE id = v_u.id;
  PERFORM bot_clima.log('info', 'pagos:whatsapp', 'Pago verificado en Chatwoot',
                        jsonb_build_object('usuario_id', v_u.id, 'plan', v_plan.nombre, 'monto', v_p.monto, 'vence_el', v_pago.vence_nuevo));
  RETURN jsonb_build_object('ok', true, 'aprobado', true, 'plan', v_plan.nombre, 'monto', v_p.monto,
                            'vence_el', v_pago.vence_nuevo, 'usuario_id', v_u.id);
END $$;
