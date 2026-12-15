-- =====================================================================
-- 0031 · Toques en las notificaciones y pronóstico enviado a mano
--  · Cada notificación lleva un ref; al tocarla, el celular avisa al panel (/alertas/toque) y queda en
--    notif_toques. Si el cliente escribe por WhatsApp (wa_cliente) se marca como "envió".
--  · Seguimiento: si tocó y en N minutos no envió el mensaje, le llega otra notificación (una vez).
--  · "Enviar pronóstico ahora" desde el panel: tipo 'pronostico' (no cuenta para el máximo por día).
-- =====================================================================

ALTER TABLE bot_clima.notif_envios ADD COLUMN IF NOT EXISTS ref uuid;
CREATE UNIQUE INDEX IF NOT EXISTS notif_envios_ref ON bot_clima.notif_envios (ref) WHERE ref IS NOT NULL;
ALTER TABLE bot_clima.notif_envios DROP CONSTRAINT IF EXISTS notif_envios_tipo_check;
ALTER TABLE bot_clima.notif_envios ADD CONSTRAINT notif_envios_tipo_check
  CHECK (tipo IN ('invitacion', 'alerta', 'bienvenida', 'prueba', 'seguimiento', 'pronostico'));

CREATE TABLE IF NOT EXISTS bot_clima.notif_toques (
  id             bigserial    PRIMARY KEY,
  ref            uuid         NOT NULL,
  telefono       varchar(20)  NOT NULL,
  tipo_envio     varchar(12),
  accion         varchar(20)  NOT NULL DEFAULT 'cuerpo',
  creado_el      timestamptz  NOT NULL DEFAULT now(),
  respondio_el   timestamptz,
  seguimiento_el timestamptz
);
CREATE INDEX IF NOT EXISTS notif_toques_tel ON bot_clima.notif_toques (telefono, creado_el DESC);
CREATE INDEX IF NOT EXISTS notif_toques_pendientes ON bot_clima.notif_toques (creado_el) WHERE respondio_el IS NULL AND seguimiento_el IS NULL;

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden, opciones) VALUES
('notif_seguimiento_activo', 'true', 'booleano', 'push_seguimiento', 'Avisar a quien tocó pero no envió',
 'Si el cliente tocó la notificación y no envió el mensaje en WhatsApp, le llega otra notificación (una sola vez por toque, como máximo una por día).', 270, NULL),
('notif_seguimiento_minutos', '5', 'numero', 'push_seguimiento', 'Esperar antes del seguimiento', NULL, 271, NULL),
('notif_seguimiento_titulo', '"📩 Tu pronóstico está esperando"', 'texto', 'push_seguimiento', 'Seguimiento · título', NULL, 272, NULL),
('notif_seguimiento_texto', '"Se quedó sin enviar. Toca aquí y luego el botón Enviar ➤ en WhatsApp para recibir tu pronóstico."',
 'texto', 'push_seguimiento', 'Seguimiento · texto', NULL, 273, NULL)
ON CONFLICT DO NOTHING;

DROP FUNCTION IF EXISTS bot_clima.wa_cliente(text, text, double precision, double precision, text, text, boolean, bigint);

-- wa_cliente: igual que en 0029, más la marca de "envió el mensaje" en los toques
CREATE OR REPLACE FUNCTION bot_clima.wa_cliente(
  p_telefono text, p_nombre text, p_lat double precision, p_lon double precision, p_codigo_invitado text,
  p_texto text DEFAULT NULL, p_consulta boolean DEFAULT false, p_conversacion bigint DEFAULT NULL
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
      INSERT INTO bot_clima.pagos_pedidos (telefono, usuario_id, plan_id, monto, chatwoot_conversation_id)
      VALUES (v_tel, v_u.id, (v_elegido->>'id')::bigint, (v_elegido->>'monto')::numeric, p_conversacion);
    END IF;
  END IF;

  -- Estado del plan: activo | por_vencer | gracia | bloqueado | sin_registro
  IF v_u.id IS NULL THEN
    v_estado := 'sin_registro';
  ELSIF v_u.cortesia THEN
    v_estado := 'activo';          -- cortesía: todo, sin avisos ni consultas de gracia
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

  -- Consulta de pronóstico: se recuerda para invitarlo a las notificaciones (seguimiento a los N minutos)
  IF p_consulta THEN
    INSERT INTO bot_clima.notif_clientes (telefono, ultima_consulta_el, conversacion)
    VALUES (v_tel, now(), p_conversacion)
    ON CONFLICT (telefono) DO UPDATE
      SET ultima_consulta_el = now(),
          conversacion = coalesce(EXCLUDED.conversacion, bot_clima.notif_clientes.conversacion);
  END IF;

  -- Escribió por WhatsApp: los toques recientes en las notificaciones quedan como "envió el mensaje"
  UPDATE bot_clima.notif_toques SET respondio_el = now()
   WHERE telefono = v_tel AND respondio_el IS NULL AND creado_el > now() - interval '6 hours';

  RETURN jsonb_build_object(
    'id', v_u.id, 'nombre', v_u.nombre, 'zona', v_u.zona, 'lat', v_u.latitud, 'lon', v_u.longitud,
    'ubicacion_guardada', v_guardada, 'nuevo', v_nuevo,
    'plan', jsonb_build_object(
      'estado', v_estado, 'tipo', v_u.estado, 'vence_el', v_u.vence_el, 'dias_restantes', v_dias,
      'gracia_restante', GREATEST(v_gracia - v_usadas, 0), 'acceso', v_acceso, 'cortesia', coalesce(v_u.cortesia, false),
      'pendiente', EXISTS (SELECT 1 FROM bot_clima.pagos_pedidos WHERE telefono = v_tel AND estado = 'pendiente')),
    'planes', v_planes,
    'plan_elegido', v_elegido);
END $$;
