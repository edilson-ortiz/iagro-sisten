-- =====================================================================
-- 0026 · Dirección pública del sitio (el dominio pasó de iagro360.xyz a iagro-360.com)
-- La usan los flujos de n8n para llamar al panel y armar los enlaces (imagen del pronóstico,
-- radar, chat web /l/…). Si el dominio vuelve a cambiar, se cambia aquí, sin tocar los flujos.
-- =====================================================================

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden) VALUES
('sitio_url', '"https://iagro-360.com"', 'texto', 'general', 'Dirección del sitio',
 'Dirección pública del panel y del sitio, sin / al final (ej. https://iagro-360.com). La usan los flujos de n8n.', 2)
ON CONFLICT DO NOTHING;
