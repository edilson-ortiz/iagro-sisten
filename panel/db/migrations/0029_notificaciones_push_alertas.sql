-- =====================================================================
-- 0029 · Notificaciones push de alertas (lluvia, calor, helada, viento) ligadas al número del cliente
--  · Seguimiento: N minutos después de consultar el pronóstico por WhatsApp, si el cliente no tiene las
--    notificaciones activas, le llega por WhatsApp una imagen con el botón "Activar alertas"
--    (página /alertas/{teléfono}?k=firma). Lo hace el panel cada minuto (trabajador).
--  · Alertas: a la hora configurada se revisa el pronóstico de cada suscrito y, si se cumple alguna regla,
--    le llega una notificación con imagen y botones; al tocarla se abre WhatsApp con el texto ya escrito.
--  · Todo se configura en el panel → App y notificaciones.
-- =====================================================================

-- De dónde vino cada suscripción: el chat web o la página de alertas
ALTER TABLE bot_clima.chat_web_push ADD COLUMN IF NOT EXISTS origen varchar(10) NOT NULL DEFAULT 'chat';

-- Seguimiento por teléfono: última consulta de pronóstico, invitaciones enviadas y activación
CREATE TABLE IF NOT EXISTS bot_clima.notif_clientes (
  telefono           varchar(20)  PRIMARY KEY,
  ultima_consulta_el timestamptz,
  conversacion       bigint,
  invitado_el        timestamptz,
  invitaciones       int          NOT NULL DEFAULT 0,
  pagina_vista_el    timestamptz,
  activado_el        timestamptz
);
CREATE INDEX IF NOT EXISTS notif_clientes_consulta ON bot_clima.notif_clientes (ultima_consulta_el);

-- Historial de todo lo que se envió (invitaciones por WhatsApp, alertas, bienvenidas y pruebas)
CREATE TABLE IF NOT EXISTS bot_clima.notif_envios (
  id        bigserial    PRIMARY KEY,
  telefono  varchar(20)  NOT NULL,
  tipo      varchar(12)  NOT NULL CHECK (tipo IN ('invitacion', 'alerta', 'bienvenida', 'prueba')),
  titulo    text,
  texto     text,
  ok        boolean      NOT NULL DEFAULT true,
  error     text,
  detalle   jsonb,
  creado_el timestamptz  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notif_envios_tel ON bot_clima.notif_envios (telefono, creado_el DESC);
CREATE INDEX IF NOT EXISTS notif_envios_tipo ON bot_clima.notif_envios (tipo, creado_el DESC);

-- Una corrida de alertas por día y turno (tarde = pronóstico de mañana, mañana = pronóstico de hoy)
CREATE TABLE IF NOT EXISTS bot_clima.notif_corridas (
  dia       date         NOT NULL,
  turno     varchar(10)  NOT NULL,
  creado_el timestamptz  NOT NULL DEFAULT now(),
  terminado_el timestamptz,
  resultado jsonb,
  PRIMARY KEY (dia, turno)
);

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden, opciones) VALUES
-- ---------- Invitación por WhatsApp ----------
('notif_invitar_activa', 'true', 'booleano', 'push_invitacion', 'Invitar a activar las alertas',
 'Después de consultar el pronóstico por WhatsApp, al cliente le llega una imagen con el botón para activar las alertas en su celular.', 200, NULL),
('notif_invitar_minutos', '15', 'numero', 'push_invitacion', 'Esperar después de la consulta',
 'Se cuenta desde su última consulta: si sigue escribiendo, se espera. Máximo 1380 (23 h), porque después WhatsApp cobra el mensaje.', 201, NULL),
('notif_invitar_a', '"todos"', 'opcion', 'push_invitacion', 'A quién invitar',
 'Quiénes reciben la invitación después de consultar.', 202,
 '[{"valor":"todos","etiqueta":"Todos los que consultan"},{"valor":"vigentes","etiqueta":"Solo con plan vigente (prueba, pagado o cortesía)"},{"valor":"pagados","etiqueta":"Solo con plan pagado o cortesía"}]'),
('notif_invitar_max', '2', 'numero', 'push_invitacion', 'Máximo de invitaciones por cliente',
 'Si no activa las alertas, cuántas veces en total se le invita.', 203, NULL),
('notif_invitar_reintento_dias', '7', 'numero', 'push_invitacion', 'Volver a invitar después de',
 'Días que se esperan antes de volver a invitar a quien no activó (y volvió a consultar).', 204, NULL),
('notif_invitar_boton', '"Activar alertas"', 'texto', 'push_invitacion', 'Texto del botón',
 'Máximo 20 letras (límite de WhatsApp).', 205, NULL),
('notif_invitar_imagen_url', '""', 'texto', 'push_invitacion', 'Imagen propia (opcional)',
 'Dirección https de una imagen JPG o PNG. Vacío = la imagen de IAGRO.', 206, NULL),
('notif_invitar_texto', to_jsonb(E'🔔 *¿Te avisamos antes de que llueva en tu lote?*\n\nActiva las alertas *gratis* en tu celular: te llega un aviso con sonido cuando se viene lluvia fuerte a tu zona.\n\nToca el botón 👇 (toma 5 segundos).'::text),
 'texto_largo', 'push_invitacion', 'Mensaje de la invitación',
 'Va debajo de la imagen. *negrita* _cursiva_ · {nombre} = nombre del cliente.', 207, NULL),

-- ---------- Alertas automáticas ----------
('notif_alertas_activas', 'true', 'booleano', 'push_alertas', 'Enviar alertas automáticas',
 'Revisa el pronóstico de cada cliente con alertas activas y le avisa si se cumple alguna regla.', 220, NULL),
('notif_alertas_para', '"vigentes"', 'opcion', 'push_alertas', 'Quién recibe las alertas',
 'Las alertas solo llegan a quien las activó y tiene su ubicación registrada.', 221,
 '[{"valor":"vigentes","etiqueta":"Solo con plan vigente (prueba, pagado o cortesía)"},{"valor":"pagados","etiqueta":"Solo con plan pagado o cortesía"},{"valor":"todos","etiqueta":"Todos (también los vencidos)"}]'),
('notif_aviso_tarde_activo', 'true', 'booleano', 'push_alertas', 'Aviso de la tarde (pronóstico de mañana)',
 'Avisa la tarde anterior, para que el productor se organice.', 222, NULL),
('notif_aviso_tarde_hora', '"18:00"', 'hora', 'push_alertas', 'Hora del aviso de la tarde', NULL, 223, NULL),
('notif_aviso_manana_activo', 'false', 'booleano', 'push_alertas', 'Aviso de la mañana (pronóstico de hoy)',
 'Avisa temprano si hoy se cumple alguna regla.', 224, NULL),
('notif_aviso_manana_hora', '"06:00"', 'hora', 'push_alertas', 'Hora del aviso de la mañana', NULL, 225, NULL),
('notif_lluvia_activa', 'true', 'booleano', 'push_alertas', 'Avisar lluvia', NULL, 226, NULL),
('notif_lluvia_mm', '10', 'numero', 'push_alertas', 'Lluvia desde',
 'Milímetros en el día. Se avisa si llega a esta cantidad o a la probabilidad de abajo.', 227, NULL),
('notif_lluvia_prob', '70', 'numero', 'push_alertas', 'O probabilidad desde',
 'Probabilidad de lluvia (con al menos 1 mm). 0 = no se usa.', 228, NULL),
('notif_calor_activa', 'false', 'booleano', 'push_alertas', 'Avisar calor fuerte', NULL, 229, NULL),
('notif_calor_c', '36', 'numero', 'push_alertas', 'Calor desde', 'Temperatura máxima del día.', 230, NULL),
('notif_helada_activa', 'false', 'booleano', 'push_alertas', 'Avisar helada o frío fuerte', NULL, 231, NULL),
('notif_helada_c', '3', 'numero', 'push_alertas', 'Frío desde', 'Temperatura mínima del día (o menos).', 232, NULL),
('notif_viento_activa', 'false', 'booleano', 'push_alertas', 'Avisar viento fuerte', NULL, 233, NULL),
('notif_viento_kmh', '50', 'numero', 'push_alertas', 'Ráfagas desde', NULL, 234, NULL),
('notif_max_por_dia', '1', 'numero', 'push_alertas', 'Máximo de alertas por día', 'Por cliente, sumando los dos avisos.', 235, NULL),
('notif_con_imagen', 'true', 'booleano', 'push_alertas', 'Con la imagen del pronóstico',
 'En Android la notificación muestra la tarjeta del pronóstico de su lote al desplegarla.', 236, NULL),

-- ---------- Botones, página y textos ----------
('notif_toque_texto', '"Ver pronóstico"', 'texto', 'push_textos', 'Al tocar la notificación se escribe en WhatsApp',
 'Se abre el chat de IAGRO con este texto listo; el cliente solo toca enviar y el bot le responde.', 240, NULL),
('notif_boton1_titulo', '"🌦️ Pronóstico"', 'texto', 'push_textos', 'Botón 1 · título', 'Vacío = sin botón. Corto (máx. 25 letras).', 241, NULL),
('notif_boton1_texto', '"Ver pronóstico"', 'texto', 'push_textos', 'Botón 1 · se escribe en WhatsApp', NULL, 242, NULL),
('notif_boton2_titulo', '"📡 Radar"', 'texto', 'push_textos', 'Botón 2 · título', 'Vacío = sin botón. Chrome muestra como máximo 2 botones.', 243, NULL),
('notif_boton2_texto', '"Ver radar"', 'texto', 'push_textos', 'Botón 2 · se escribe en WhatsApp', NULL, 244, NULL),
('notif_pagina_titulo', '"Te avisamos antes de que llueva"', 'texto', 'push_textos', 'Página de activación · título', NULL, 245, NULL),
('notif_pagina_texto', '"Activa las alertas y te llega un aviso con sonido en tu celular cuando se viene lluvia fuerte a tu lote. Es gratis y las puedes quitar cuando quieras."',
 'texto_largo', 'push_textos', 'Página de activación · texto', NULL, 246, NULL),
('notif_pagina_boton', '"Activar alertas"', 'texto', 'push_textos', 'Página de activación · botón', NULL, 247, NULL),
('notif_bienvenida_titulo', '"✅ Alertas activadas"', 'texto', 'push_textos', 'Notificación de bienvenida · título',
 'Llega apenas el cliente activa las alertas (así comprueba que funciona).', 248, NULL),
('notif_bienvenida_texto', '"Listo, te avisaremos aquí antes de que llueva en tu lote. Toca para ver tu pronóstico."',
 'texto', 'push_textos', 'Notificación de bienvenida · texto', NULL, 249, NULL),

-- ---------- Token de WhatsApp (para que el panel envíe la invitación con botón) ----------
('whatsapp_api_token', '""', 'secreto', 'push_token', 'Token de la API de WhatsApp',
 'El mismo de la credencial "WhatsApp API" de n8n (sin la palabra Bearer).', 260, NULL)
ON CONFLICT DO NOTHING;

DROP FUNCTION IF EXISTS bot_clima.wa_cliente(text, text, double precision, double precision, text, text, boolean, bigint);

-- wa_cliente: igual que en 0028, más el registro de la consulta (para la invitación a las notificaciones)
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
