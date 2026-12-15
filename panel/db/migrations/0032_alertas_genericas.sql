-- =====================================================================
-- 0032 · Notificaciones genéricas: imagen atractiva por tipo (lluvia, calor, frío, viento, pronóstico) y textos
-- sin cifras, para que el cliente toque y vea el pronóstico en WhatsApp. "Enviar pronóstico ahora" ya no
-- consulta la API (sale a todos en segundos).
-- =====================================================================

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden, opciones) VALUES
('notif_imagen', '"generica"', 'opcion', 'push_alertas', 'Imagen de la alerta',
 'La genérica sale al instante y invita a tocar. La del pronóstico muestra los datos de su lote, pero tarda más.', 237,
 '[{"valor":"generica","etiqueta":"Genérica (Alerta de lluvia en tu zona)"},{"valor":"pronostico","etiqueta":"Tarjeta con el pronóstico de su lote"}]'),
('notif_alerta_texto', '"📍 {zona} · Toca y mira tu pronóstico en WhatsApp."', 'texto', 'push_textos', 'Alerta · texto',
 'Debajo del título (ej. "🌧️ Alerta de lluvia para mañana"). {zona} = zona del cliente.', 239, NULL),
('notif_manual_titulo', '"🌦️ Tu pronóstico de {dia} está listo"', 'texto', 'push_textos', '"Enviar pronóstico ahora" · título',
 '{dia} = hoy o mañana.', 251, NULL),
('notif_manual_texto', '"📍 {zona} · Toca y míralo al instante en WhatsApp."', 'texto', 'push_textos', '"Enviar pronóstico ahora" · texto',
 '{zona} = zona del cliente.', 252, NULL)
ON CONFLICT DO NOTHING;

UPDATE bot_clima.configuracion SET descripcion = 'En Android, la notificación muestra una imagen grande al desplegarla.'
 WHERE clave = 'notif_con_imagen';
