-- =====================================================================
-- 0038 · Sitio público: enlace de la app móvil en Play Store (botones "Descargar la app" de la portada)
-- =====================================================================

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden) VALUES
('app_play_url', '""', 'texto', 'general', 'Enlace de la app en Play Store',
 'Dirección de la app IAGRO en Google Play (ej. https://play.google.com/store/apps/details?id=com.iagro.app). Vacío = la búsqueda de "iagro" en Play Store.', 3),
('app_paquete_android', '""', 'texto', 'general', 'Paquete de la app Android',
 'El id de la app (ej. com.iagro.app). Con él, el botón "Abrir la app" abre la app si ya la tiene instalada.', 4)
ON CONFLICT DO NOTHING;
