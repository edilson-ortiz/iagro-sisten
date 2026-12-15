-- =====================================================================
-- 0034 · Pantalla verde como botonera: el botón grande con el texto de la notificación y debajo otras
-- opciones (radar, mañana, hora de la lluvia). Cada botón abre WhatsApp con ese mensaje escrito.
-- Una opción por línea: "Lo que dice el botón | lo que se escribe en WhatsApp".
-- =====================================================================

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden) VALUES
('notif_botonera', to_jsonb(E'🌦️ Ver pronóstico | Ver pronóstico\n🌧️ Ver radar | Ver radar\n📅 Mañana | Mañana\n⏰ ¿A qué hora llueve? | ¿A qué hora llueve?'::text),
 'texto_largo', 'push_textos', 'Opciones de la pantalla verde',
 'Una por línea: lo que dice el botón | lo que se escribe en WhatsApp. Hasta 6. La primera de arriba siempre es la de la notificación.', 239)
ON CONFLICT DO NOTHING;
