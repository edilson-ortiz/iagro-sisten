-- =====================================================================
-- 0028 · Pedidos de pago que vencen solos y usuarios de cortesía (gratis ilimitado)
--  · Pedido sin pagar: recordatorio a las pago_recordatorio_horas y, a las pago_pendiente_horas, se cancela,
--    se quitan las etiquetas humano/pago_pendiente y el chat vuelve al bot (lo hace el panel cada minuto).
--    Si el cliente ya mandó el comprobante (foto o archivo), no se libera: lo está verificando un asesor.
--  · Cortesía: acceso completo sin pagar (promotores, amigos). Por dentro queda como "pagado" hasta 2099
--    para que las alertas y el resto del sistema lo traten como cliente vigente; al quitarla vuelve como estaba.
-- =====================================================================

ALTER TABLE bot_clima.pagos_pedidos ADD COLUMN IF NOT EXISTS chatwoot_conversation_id bigint;
ALTER TABLE bot_clima.pagos_pedidos ADD COLUMN IF NOT EXISTS comprobante_el timestamptz;
ALTER TABLE bot_clima.pagos_pedidos ADD COLUMN IF NOT EXISTS recordado_el timestamptz;

ALTER TABLE bot_clima.usuarios ADD COLUMN IF NOT EXISTS cortesia boolean NOT NULL DEFAULT false;
ALTER TABLE bot_clima.usuarios ADD COLUMN IF NOT EXISTS cortesia_antes jsonb;
COMMENT ON COLUMN bot_clima.usuarios.cortesia IS 'Acceso gratis ilimitado (promotores): vence 2099-12-31 mientras dure';

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden) VALUES
('pago_pendiente_horas', '4', 'numero', 'suscripcion', 'Liberar el pedido de pago sin pagar (horas)',
 'Si el cliente eligió un plan y no envió el comprobante en estas horas, se cancela el pedido y el chat vuelve al bot.', 18),
('pago_recordatorio_horas', '2', 'numero', 'suscripcion', 'Recordar el pago (horas)',
 'A las cuántas horas de elegir un plan sin pagar se le recuerda que envíe el comprobante. 0 = sin recordatorio.', 19)
ON CONFLICT DO NOTHING;

DROP FUNCTION IF EXISTS bot_clima.wa_cliente(text, text, double precision, double precision, text, text, boolean);

-- wa_cliente: igual que en 0027, más la conversación de Chatwoot del pedido y la cortesía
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


-- Llegó una foto o archivo del cliente con un pedido pendiente: es el comprobante (ya no se libera solo)
CREATE OR REPLACE FUNCTION bot_clima.comprobante_recibido(p_telefono text) RETURNS jsonb
LANGUAGE sql AS $$
  WITH p AS (
    UPDATE bot_clima.pagos_pedidos pe SET comprobante_el = now()
     WHERE pe.id = (SELECT id FROM bot_clima.pagos_pedidos
                     WHERE telefono = regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g') AND estado = 'pendiente'
                     ORDER BY creado_el DESC LIMIT 1)
       AND pe.comprobante_el IS NULL
    RETURNING pe.plan_id, pe.monto
  )
  SELECT jsonb_build_object('plan', pl.nombre, 'monto', p.monto) FROM p LEFT JOIN bot_clima.planes pl ON pl.id = p.plan_id
$$;

-- Activa o quita la cortesía (gratis ilimitado); al quitarla, el usuario vuelve al estado y vencimiento que tenía
CREATE OR REPLACE FUNCTION bot_clima.cambiar_cortesia(p_usuario_id bigint, p_activa boolean) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE v_u bot_clima.usuarios;
BEGIN
  SELECT * INTO v_u FROM bot_clima.usuarios WHERE id = p_usuario_id FOR UPDATE;
  IF NOT FOUND OR v_u.cortesia = p_activa THEN RETURN; END IF;
  IF p_activa THEN
    UPDATE bot_clima.usuarios
       SET cortesia = true, cortesia_antes = jsonb_build_object('estado', estado, 'vence_el', vence_el),
           estado = 'pagado', vence_el = DATE '2099-12-31', gracia_usadas = 0
     WHERE id = p_usuario_id;
  ELSE
    UPDATE bot_clima.usuarios
       SET cortesia = false,
           vence_el = coalesce((cortesia_antes->>'vence_el')::date, bot_clima.hoy()),
           estado = CASE WHEN coalesce((cortesia_antes->>'vence_el')::date, bot_clima.hoy()) < bot_clima.hoy() THEN 'vencido'
                         ELSE coalesce(cortesia_antes->>'estado', 'prueba') END,
           cortesia_antes = NULL
     WHERE id = p_usuario_id;
  END IF;
  PERFORM bot_clima.log('info', 'usuarios:cortesia', CASE WHEN p_activa THEN 'Cortesía activada' ELSE 'Cortesía quitada' END,
                        jsonb_build_object('usuario_id', p_usuario_id));
END $$;
