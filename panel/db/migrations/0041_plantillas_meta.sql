-- =====================================================================
-- 0041 · Plantillas de WhatsApp creadas desde el panel y consumo de Meta
--  · IDs de Meta (no son secretos): cuenta de WhatsApp Business (WABA) y app.
--    El token es el mismo de siempre (whatsapp_api_token) o WHATSAPP_TOKEN en el .env.
--  · wa_plantilla_imagenes: la imagen del encabezado de cada plantilla, para enviarla
--    en las difusiones (Meta pide la imagen en cada envío).
--  · campanas.plantilla_imagen_url: imagen del encabezado de esa difusión.
-- =====================================================================

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden) VALUES
('whatsapp_waba_id', '"1782509453023372"', 'texto', 'whatsapp', 'ID de la cuenta de WhatsApp Business (WABA)',
 'WhatsApp Manager → Configuración de la cuenta. Sirve para crear y ver plantillas y el consumo de Meta.', 53),
('meta_app_id', '"1154785990562915"', 'texto', 'whatsapp', 'ID de la app de Meta',
 'developers.facebook.com → tu app. Sirve para subir la imagen de las plantillas.', 54)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS bot_clima.wa_plantilla_imagenes (
  nombre         varchar(512) NOT NULL,
  idioma         varchar(15)  NOT NULL,
  imagen         bytea        NOT NULL,
  tipo           varchar(20)  NOT NULL DEFAULT 'image/jpeg',
  actualizado_el timestamptz  NOT NULL DEFAULT now(),
  PRIMARY KEY (nombre, idioma)
);
COMMENT ON TABLE bot_clima.wa_plantilla_imagenes IS 'Imagen del encabezado de las plantillas creadas en el panel (se envía en cada difusión)';

ALTER TABLE bot_clima.campanas ADD COLUMN IF NOT EXISTS plantilla_imagen_url text;
COMMENT ON COLUMN bot_clima.campanas.plantilla_imagen_url IS 'Imagen del encabezado (plantillas con imagen)';
