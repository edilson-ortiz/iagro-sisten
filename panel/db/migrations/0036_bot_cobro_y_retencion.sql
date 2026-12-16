-- =====================================================================
-- 0036 · Bot de WhatsApp: cobrar más fácil y retener
--  · "Ver planes" / "pasa qr" / "ya se venció": un solo mensaje con el QR, los precios (y Bs por mes) y los
--    botones de los planes. El QR es el del plan recomendado (o el primero que tenga): uno solo para todos.
--  · wa_planes devuelve hasta 6 planes y el precio por mes; los botones siguen siendo 3 (límite de WhatsApp).
--  · Radar libre unos días después de vencer (gancho), pasar a un asesor con horario de atención.
--  · Recordatorio de renovación (7, 3 y 1 días antes): mensaje gratis si escribió en las últimas 24 h; si no,
--    la plantilla de utilidad aprobada por Meta (vacía = no se envía).
--  · Mensajes que el bot no entendió (para revisarlos cada semana) y el último mensaje de cada número.
-- =====================================================================

-- Último mensaje del cliente (cualquiera): para saber si hay ventana de 24 h abierta
ALTER TABLE bot_clima.notif_clientes ADD COLUMN IF NOT EXISTS ultimo_mensaje_el timestamptz;

CREATE TABLE IF NOT EXISTS bot_clima.wa_no_entendidos (
  id        bigserial   PRIMARY KEY,
  telefono  varchar(20) NOT NULL,
  texto     text        NOT NULL,
  creado_el timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS wa_no_entendidos_fecha ON bot_clima.wa_no_entendidos (creado_el DESC);
COMMENT ON TABLE bot_clima.wa_no_entendidos IS 'Mensajes que el bot de WhatsApp no entendió (respondió con el pronóstico): revisarlos para agregar intenciones';

-- Cada mensaje que llega al bot (lo llama el nodo "Cliente" junto con wa_cliente)
CREATE OR REPLACE FUNCTION bot_clima.wa_mensaje(p_telefono text, p_no_entendido text DEFAULT NULL) RETURNS boolean
LANGUAGE plpgsql AS $$
DECLARE
  v_tel text := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
BEGIN
  IF length(v_tel) < 8 THEN RETURN false; END IF;
  INSERT INTO bot_clima.notif_clientes (telefono, ultimo_mensaje_el) VALUES (v_tel, now())
  ON CONFLICT (telefono) DO UPDATE SET ultimo_mensaje_el = now();
  IF nullif(trim(p_no_entendido), '') IS NOT NULL THEN
    INSERT INTO bot_clima.wa_no_entendidos (telefono, texto) VALUES (v_tel, left(trim(p_no_entendido), 500));
  END IF;
  RETURN true;
END $$;

-- Planes del bot: hasta 6, con el precio por mes (redondeado) para los de 2 meses o más
CREATE OR REPLACE FUNCTION bot_clima.wa_planes() RETURNS jsonb
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'id', p.id, 'nombre', p.nombre, 'subtitulo', p.subtitulo, 'dias', p.dias, 'monto', p.monto,
           'moneda', p.moneda, 'destacado', p.destacado, 'qr', p.qr IS NOT NULL,
           'precio', p.precio || CASE WHEN p.moneda = 'BOB' THEN ' Bs' ELSE ' ' || p.moneda END,
           'por_mes', CASE WHEN p.dias >= 60 THEN round(p.monto / (p.dias / 30.0)) END,
           'boton', left(p.nombre || ' · ' || p.precio || CASE WHEN p.moneda = 'BOB' THEN ' Bs' ELSE ' ' || p.moneda END, 20)
         ) ORDER BY p.orden, p.id), '[]'::jsonb)
    FROM (SELECT x.*, rtrim(rtrim(x.monto::text, '0'), '.') AS precio
            FROM bot_clima.planes x WHERE x.activo AND x.monto > 0 ORDER BY x.orden, x.id LIMIT 6) p
$$;

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden) VALUES
('radar_extra_dias', '3', 'numero', 'suscripcion', 'Radar libre después de vencer (días)',
 'Días que el radar sigue disponible después de que termina la prueba o el plan, como gancho. 0 = se bloquea junto con el pronóstico.', 20),
('recordatorio_dias', '"7,3,1"', 'texto', 'suscripcion', 'Recordar la renovación (días antes)',
 'Días antes del vencimiento en que se recuerda renovar, separados por coma. Vacío = sin recordatorios. Sale entre las 8:00 y las 12:00.', 21),
('recordatorio_plantilla', '""', 'texto', 'suscripcion', 'Plantilla del recordatorio (Meta)',
 'Nombre de la plantilla de utilidad aprobada por Meta, para quien no escribió en las últimas 24 h. Vacía = a esos no se les envía.', 22),
('atencion_semana', '"08:00-19:00"', 'texto', 'suscripcion', 'Atención de lunes a viernes',
 'Horario en que un asesor responde cuando el cliente pide hablar con una persona. Ej. 08:00-19:00.', 23),
('atencion_sabado', '"08:00-12:00"', 'texto', 'suscripcion', 'Atención los sábados',
 'Horario de los sábados. Vacío = no se atiende. Los domingos no se atiende.', 24),
('chatwoot_asesor_id', '0', 'numero', 'suscripcion', 'Asesor que atiende (ID en Chatwoot)',
 'ID del agente de Chatwoot al que se asigna la conversación cuando el cliente pide un asesor. 0 = no asignar (solo etiqueta humano).', 25)
ON CONFLICT DO NOTHING;

-- Recordatorios de renovación enviados (uno por vencimiento y por día de aviso)
CREATE TABLE IF NOT EXISTS bot_clima.recordatorios_plan (
  id        bigserial   PRIMARY KEY,
  telefono  varchar(20) NOT NULL,
  vence_el  date        NOT NULL,
  dias      int         NOT NULL,
  via       varchar(12) NOT NULL CHECK (via IN ('servicio', 'plantilla', 'omitido')),
  ok        boolean     NOT NULL,
  error     text,
  creado_el timestamptz NOT NULL DEFAULT now(),
  UNIQUE (telefono, vence_el, dias)
);
