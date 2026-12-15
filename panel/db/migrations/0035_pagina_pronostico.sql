-- =====================================================================
-- 0035 · Tocar la notificación abre la página del pronóstico (con forma de chat de WhatsApp):
-- abrir una página propia no tiene la pregunta de Chrome, así que el cliente ve su pronóstico con 1 toque.
-- Los botones de la página abren WhatsApp con el mensaje escrito. Queda como modo activo.
-- =====================================================================

UPDATE bot_clima.configuracion
   SET opciones = '[{"valor":"pagina","etiqueta":"Página del pronóstico (1 toque, recomendado)"},{"valor":"directo","etiqueta":"WhatsApp directo (1 toque en algunos celulares)"},{"valor":"pantalla","etiqueta":"Pantalla verde (2 toques, sin preguntas)"}]',
       valor = '"pagina"',
       descripcion = 'Página del pronóstico: con un toque ve el pronóstico de su lote, con botones para seguir en WhatsApp. WhatsApp directo: en algunos celulares Chrome pregunta "¿Continuar?". Pantalla verde: botones que abren WhatsApp. Compáralos en "Probar con mi número".'
 WHERE clave = 'notif_modo_apertura';

UPDATE bot_clima.configuracion
   SET descripcion = 'Botones de la pantalla verde y de la página del pronóstico. Una por línea: lo que dice el botón | lo que se escribe en WhatsApp. Hasta 6.'
 WHERE clave = 'notif_botonera';
