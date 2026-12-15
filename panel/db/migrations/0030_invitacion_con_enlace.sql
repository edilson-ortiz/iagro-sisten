-- =====================================================================
-- 0030 · Invitación a las alertas: imagen grande con el enlace en el texto (se abre en el navegador del
-- celular, no dentro de WhatsApp) y vuelta automática a WhatsApp después de activar.
-- =====================================================================

INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden, opciones) VALUES
('notif_invitar_formato', '"enlace"', 'opcion', 'push_invitacion', 'Cómo se envía la invitación',
 'Con enlace: la imagen se ve grande en el chat y el enlace abre el navegador del celular (Chrome). Con botón: el botón abre la página dentro de WhatsApp, donde a veces no se pueden activar las alertas.', 199,
 '[{"valor":"enlace","etiqueta":"Imagen grande + enlace en el texto (recomendado)"},{"valor":"boton","etiqueta":"Imagen chica + botón \"Activar alertas\""}]'),
('notif_volver_whatsapp', 'true', 'booleano', 'push_textos', 'Volver a WhatsApp al activar',
 'Apenas activa las alertas, se abre WhatsApp con el texto de "Al tocar la notificación" listo para enviar.', 250, NULL)
ON CONFLICT DO NOTHING;

-- Texto por defecto pensado para el enlace (solo si nadie lo cambió todavía)
UPDATE bot_clima.configuracion
   SET valor = to_jsonb(E'🔔 *¿Te avisamos antes de que llueva en tu lote?*\n\nActiva las alertas *gratis* en tu celular: te llega un aviso con sonido cuando se viene lluvia fuerte a tu zona.\n\n👇 Toca el enlace y luego *Activar alertas* (toma 5 segundos):'::text)
 WHERE clave = 'notif_invitar_texto' AND updated_by IS NULL;
