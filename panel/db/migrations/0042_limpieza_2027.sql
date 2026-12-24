-- =====================================================================
-- 0042 · Limpieza para 2027: ajustes que ya no lee nadie
--  · Textos del bot antiguo (msg_*) y el control de vencimientos viejo:
--    hoy los mensajes los arma el bot de WhatsApp y los recordatorios de renovación
--    salen de Configuración → Suscripción.
--  · Difusiones antiguas por n8n (reemplazadas por las difusiones por plantilla).
--  · Chat web (se quitó: el bot de WhatsApp responde directo).
-- Las tablas con historial (difusiones, chat_web_clientes…) no se tocan.
-- =====================================================================

DELETE FROM bot_clima.configuracion WHERE clave IN (
  'msg_bienvenida', 'msg_pedir_ubicacion', 'msg_registro_ok', 'msg_vencido', 'msg_aviso_vencimiento',
  'vencimiento_hora', 'aviso_vencimiento_activo', 'aviso_vencimiento_dias', 'plantilla_vencimiento',
  'plantilla_difusion', 'n8n_webhook_difusion', 'n8n_token', 'difusion_pausar_sin_respuesta',
  'chatwoot_web_inbox_id'
);

-- La clave de las APIs del bot quedaba escondida con el módulo viejo: nombre más claro
UPDATE bot_clima.configuracion
   SET etiqueta = 'Clave de n8n para consultar al panel',
       descripcion = 'Los flujos de n8n la mandan en el encabezado x-token al pedir el pronóstico, la ubicación, la IA o la voz. Si la cambias, cámbiala también en n8n.'
 WHERE clave = 'wa_api_token';
