-- =====================================================================
-- 0033 · Cómo se abre WhatsApp al tocar una notificación (para comparar en celulares reales)
--  · directo: abre wa.me tal cual. Si Chrome lo pasa a la app, es 1 toque; si no, muestra la página de
--    WhatsApp con "¿Continuar?" (2 toques).
--  · pantalla: pantalla verde de WhatsApp; siempre 2 toques, sin la pregunta de Chrome (predeterminado).
-- =====================================================================

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden, opciones) VALUES
('notif_modo_apertura', '"pantalla"', 'opcion', 'push_textos', 'Al tocar la notificación',
 'Directo: abre WhatsApp con 1 toque cuando Chrome lo permite; si no, Chrome pregunta "¿Continuar?". Pantalla verde: siempre 2 toques, sin preguntas. Compáralos en "Probar con mi número".', 238,
 '[{"valor":"directo","etiqueta":"Directo (1 toque) · en prueba"},{"valor":"pantalla","etiqueta":"Pantalla verde (2 toques, sin preguntas)"}]')
ON CONFLICT DO NOTHING;
