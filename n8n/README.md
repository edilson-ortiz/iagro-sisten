# Flujos de n8n de IAGRO

Todos usan la misma base (`iagro` en el servidor, credencial **Postgres account**) y la misma credencial de Chatwoot
(**Header Auth account**, header `api_access_token`). La configuración (umbrales, horarios, plantillas,
IDs de Chatwoot) se edita en el panel → **Configuración**; los flujos la leen en cada ejecución.

## Flujos activos (son los únicos: no hay otros)

| Archivo | Qué hace | Cuándo corre |
|---|---|---|
| `iagro-bot-whatsapp.json` | **Bot de WhatsApp.** Responde con **mensajes de servicio** directo a la API de WhatsApp: **imagen de 7 días + texto + botones** en un mensaje. Intenciones por reglas: saludo/semana, hoy/mañana/un día, ¿cuándo llueve?, radar (botón **Ver radar** → `/radar/{id}` o `/radar/santa-cruz`), cambiar lote (pide la ubicación), gracias, fuera de alcance, invitación. Sin ubicación: Santa Cruz (general) + **📍 Mi ubicación**; la ubicación compartida (📎, o un enlace de Google Maps — también `maps.app.goo.gl` —, Apple Maps, Waze, OpenStreetMap, `geo:` o coordenadas escritas, que lee el panel en `/panel/api/whatsapp/ubicacion`) se guarda con `bot_clima.wa_cliente`. La imagen lleva arriba el mapa satelital del lote con su pin. El pronóstico (API IAGRO) y la imagen los da el panel (`/panel/api/whatsapp/pronostico`, clave `wa_api_token`). Credencial **WhatsApp API**. | Webhook/automatización de Chatwoot (cada mensaje de WhatsApp) |
| ↳ **Cobro** | "Ver planes", "pasa qr", "precio", "cuánto cuesta", "ya se venció"… → **un solo mensaje**: el **QR** del plan recomendado del país del cliente, los precios y un botón por plan (3, límite de WhatsApp). Una foto o PDF en las 48 h siguientes = **comprobante**: responde "Recibimos tu comprobante" y pone `pago_pendiente`. Al tocar un plan: su pedido, etiquetas `humano` + `pago_pendiente`; el asesor pone **`pago_verificado`** y el panel activa el plan. Prueba vencida: adelanto ("hay lluvia el jueves en tu lote") + QR; el **radar sigue libre** `radar_extra_dias`. **Asesor**: "humano", "asesor", "reclamo", "no funciona", "ayuda" → etiqueta `humano`, se asigna a `chatwoot_asesor_id` y fuera de horario responde cuándo lo atienden. **"Lluvia para Montero"**: busca el lugar y ofrece **📍 Guardar este lugar**. Lo que no entiende queda en `bot_clima.wa_no_entendidos`. | — |
| ↳ **Agente con IA, países y voz** | **IA (Groq):** las preguntas largas o que las reglas no entienden ("¿puedo fumigar mañana?") pasan por *¿Responde la IA?* → *Agente IA (panel)* (`/panel/api/whatsapp/agente`): responde con el pronóstico real del lote, recuerda la conversación (48 h) y el cultivo del cliente, y puede ofrecer botones o pasar al asesor. Si la IA falla o llega al límite diario, responde el bot de siempre. **Notas de voz:** *¿Nota de voz?* → *Transcribir voz (panel)* (`/panel/api/whatsapp/voz`) → nodo *Mensaje*. **Países:** el panel → **Países** define idioma (español / portugués), moneda, planes y QR por país. | — |
| `iagro-enviar-whatsapp.json` | **Sub-flujo.** Busca o crea el contacto en Chatwoot, lo vincula al inbox de WhatsApp, usa o abre la conversación y envía plantilla o texto. Lo usan los dos de abajo. | Cuando lo llaman |
| `iagro-alerta-lluvia.json` | Revisa el pronóstico de cada cliente vigente; si llueve en ≤ 24 h y tiene las alertas activas, le envía la plantilla `notificacion_pronostico`. Guarda la próxima lluvia para el panel y desactiva a quien no responde N alertas seguidas. | Cada hora (minuto 5) |
| `iagro-seguimiento-estados.json` | **Arriba:** webhook de Chatwoot → registra las respuestas a las alertas (botón tocado), el botón *Dejar de recibir* (desactiva y ofrece **⛈️ Solo lluvias fuertes**) y *ALTA* (vuelve a todo). **Abajo:** cada 10 min consulta entregado/leído de las alertas. | Webhook + cada 10 min |

**Orden para importar:** primero `iagro-enviar-whatsapp`, después los otros. En los nodos
*Enviar WhatsApp* (alerta) y *Confirmar al usuario* (seguimiento) elige el flujo *IAGRO · Enviar WhatsApp*.

Cuando cambies un flujo en n8n, expórtalo (⋯ → Download) y reemplaza su archivo aquí.
`_respaldos/` guarda la versión anterior del bot de WhatsApp (no importar salvo para volver atrás).

## Lo que hace el panel (ya no es de n8n)

| Antes (n8n) | Ahora |
|---|---|
| Webhook `registro-clima` (código de registro del sitio) | Panel: `/registro` |
| Webhook del radar | Panel: `/radar/{id}` lee la base directo |
| Difusiones por segmentos | Panel: **Difusiones** (`/panel/campanas`), por plantilla, con su propio envío y seguimiento |
| Plantillas de WhatsApp | Panel: **Plantillas** (crear con imagen y botones, ver estado y categoría) |

## Se quitaron en diciembre de 2026

El **chat web** (`/chat`, `/l/…`) con su bot (`iagro-bot.json`) y el flujo **WhatsApp → chat web**
(`iagro-whatsapp-a-web.json`): el bot de WhatsApp responde directo. También los flujos viejos de `_anteriores/`
y `_pruebas/`. Si alguno sigue activo en n8n, **desactívalo**. Quedan en el historial de git por si se necesitan.
