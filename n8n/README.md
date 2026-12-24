# Flujos de n8n de IAGRO

Todos usan la misma base (`iagro` en el servidor, credencial **Postgres account**) y la misma credencial de Chatwoot
(**Header Auth account**, header `api_access_token`). La configuración (umbrales, horarios, plantillas,
IDs de Chatwoot) se edita en el panel → **Configuración**; los flujos la leen en cada ejecución.

## Flujos activos

| Archivo | Qué hace | Cuándo corre |
|---|---|---|
| `iagro-bot.json` | **Bot principal** (pronóstico, radar, registro con código, lluvias, alertas, fumigar, riego, satélite). Versión oficial: cuando lo cambies en n8n, expórtalo (⋯ → Download) y reemplaza este archivo. Los clientes se leen y se registran en **`bot_clima.usuarios`** (nodos *Buscar Usuario por Teléfono* e *Insertar Nuevo Usuario*); `public.users` ya no se usa. Incluye el **registro por WhatsApp** (sección 9, nodos *Registro: …* e *Invitación: …*): quien no está registrado se registra en el chat con su ubicación 📎, escribiendo su ciudad o con la lista departamento → ciudad; y el botón **📤 Invitar amigos** (tercer botón en pronóstico, radar y "¿a qué hora llueve?", con la línea "Invita a N amigos y gana…"; la meta y el premio salen del panel → Configuración). **Pausa por agente** (nodos *Leer Conversación* y *¿Atiende un Agente?*): no responde si la conversación está asignada a un agente que la abrió en las últimas 6 h o tiene la etiqueta `humano`. | Webhook de Chatwoot (cada mensaje) |
| `iagro-enviar-whatsapp.json` | **Sub-flujo.** Busca o crea el contacto en Chatwoot, lo vincula al inbox de WhatsApp, usa o abre la conversación y envía plantilla o texto. Lo usan los otros dos. | Cuando lo llaman |
| `iagro-alerta-lluvia.json` | Revisa el pronóstico de cada cliente vigente; si llueve en ≤ 24 h y tiene las alertas activas, le envía la plantilla `notificacion_pronostico`. Guarda la próxima lluvia para el panel y desactiva a quien no responde N alertas seguidas. | Cada hora (minuto 5) |
| `iagro-bot-whatsapp.json` | **Bot de WhatsApp sin IA** (reemplaza a `iagro-whatsapp-a-web` en WhatsApp: activar solo uno). Responde con **mensajes de servicio** directo a la API de WhatsApp: **imagen de 7 días + texto + botones** en un mensaje. Intenciones por reglas: saludo/semana, hoy/mañana/un día, ¿cuándo llueve?, radar (botón **Ver radar** → `/radar/{id}` o `/radar/santa-cruz`), cambiar lote (pide la ubicación), gracias, fuera de alcance, invitación. Sin ubicación: Santa Cruz (general) + **📍 Mi ubicación**; la ubicación compartida (📎, o un enlace de Google Maps — también `maps.app.goo.gl` —, Apple Maps, Waze, OpenStreetMap, `geo:` o coordenadas escritas, que lee el panel en `/panel/api/whatsapp/ubicacion`) se guarda con `bot_clima.wa_cliente`. La imagen lleva arriba el mapa satelital del lote con su pin. El pronóstico (API IAGRO) y la imagen los da el panel (`/panel/api/whatsapp/pronostico`, token `wa_api_token`). Credencial **WhatsApp API**. | Webhook/automatización de Chatwoot (cada mensaje de WhatsApp) |
| ↳ **Cobro** (en `iagro-bot-whatsapp.json`) | "Ver planes", "pasa qr", "precio", "cuánto cuesta", "ya se venció"… → **un solo mensaje**: el **QR** (el del plan recomendado; uno para todos), los precios con Bs/mes y un botón por plan (3, límite de WhatsApp). Una foto o PDF en las 48 h siguientes = **comprobante**: responde "Recibimos tu comprobante" y pone `pago_pendiente`. Al tocar un plan: su pedido, etiquetas `humano` + `pago_pendiente`; el asesor pone **`pago_verificado`** y el panel activa el plan. Prueba vencida: adelanto ("hay lluvia el jueves en tu lote") + QR; el **radar sigue libre** `radar_extra_dias`. **Asesor**: "humano", "asesor", "reclamo", "no funciona", "ayuda" → etiqueta `humano`, se asigna a `chatwoot_asesor_id` y fuera de horario responde cuándo lo atienden. **"Lluvia para Montero"**: busca el lugar en Bolivia y ofrece **📍 Guardar este lugar**. Errores de tipeo leves (pronostco, rdar). Lo que no entiende queda en `bot_clima.wa_no_entendidos`. Recordatorio de renovación (7, 3 y 1 días, desde el panel) → ver Configuración → Suscripción. Requiere la migración 0036 del panel antes de importar. Respaldo de la versión anterior: `_respaldos/`. | — |
| ↳ **Agente con IA, países y voz** (en `iagro-bot-whatsapp.json`) | **IA (Groq):** las preguntas largas o que las reglas no entienden ("¿puedo fumigar mañana?", "¿qué hago con la soya en floración?") pasan por *¿Responde la IA?* → *Agente IA (panel)* (`/panel/api/whatsapp/agente`): responde con el pronóstico real del lote, recuerda la conversación (48 h) y el cultivo del cliente, y puede ofrecer botones o pasar al asesor. Si la IA falla o llega al límite diario, responde el bot de siempre. Se configura en el panel → Configuración → **Agente con IA** (clave de Groq, modelo, límite por día). **Notas de voz:** *¿Nota de voz?* → *Transcribir voz (panel)* (`/panel/api/whatsapp/voz`, Whisper) → nodo *Mensaje*, que sigue igual que un texto. **Países:** el panel → **Países** define idioma (español / portugués), moneda, planes y QR por país; el número se reconoce por su prefijo (si el país está activo) o por los **números de prueba** (59167816051 = Brasil). Todo lo que el bot dice en español también lo dice en portugués. Las conversaciones se ven en el panel → **Conversaciones IA**. Requiere la migración 0040. Respaldo de la versión anterior: `_respaldos/iagro-bot-whatsapp_2026-12-24_antes-ia-y-paises.json`. | — |
| `iagro-whatsapp-a-web.json` | **WhatsApp → chat web.** Cualquier mensaje que llega por WhatsApp se responde con un **mensaje de servicio** (no plantilla) con el botón de enlace **"Ver pronóstico"** (`cta_url`, enviado directo a `graph.facebook.com/{whatsapp_api_version}/{whatsapp_phone_number_id}/messages` con la credencial **WhatsApp API** de n8n; queda una nota privada en Chatwoot; si Meta lo rechaza, va el texto con el enlace por Chatwoot y el motivo del error como nota privada). El botón abre `https://iagro360.xyz/l/{código}` → el chat web personal del número. Una vez cada 30 min por número; no responde a los botones de las alertas ni si un agente atiende. El bot (`iagro-bot.json`) ya **no responde en WhatsApp** (condición *cond-no-whatsapp* del nodo *Filtrar Mensajes Entrantes*): atiende solo el chat web. | Webhook de Chatwoot (cada mensaje) |
| `iagro-seguimiento-estados.json` | **Arriba:** webhook de Chatwoot → registra las respuestas a las alertas (botón tocado), el botón *Dejar de recibir* (desactiva, lo saca de las difusiones y ofrece **⛈️ Solo lluvias fuertes**) y *ALTA* (vuelve a todo). **Abajo:** cada 10 min consulta entregado/leído de las alertas. | Webhook + cada 10 min |

**Orden para importar:** primero `iagro-enviar-whatsapp`, después los otros dos. En los nodos
*Enviar WhatsApp* (alerta) y *Confirmar al usuario* (seguimiento) elige el flujo *IAGRO · Enviar WhatsApp*.

## Chat web (alternativa a WhatsApp)

El panel tiene un chat con aspecto de WhatsApp en `/chat/{teléfono}?k={firma}`. El enlace de cada cliente se copia
desde el panel → ficha del usuario → **Chat web**. La firma `k` impide que alguien cambie el número y lea otro chat.

- Usa un inbox de Chatwoot de tipo **API** (sin URL de webhook). Su ID va en el panel → Configuración →
  *ID del inbox del chat web* (0 = apagado).
- El cliente escribe como mensaje *incoming*; el bot (`iagro-bot.json`) responde a esa conversación igual que en
  WhatsApp, porque identifica al cliente por el teléfono del contacto. Los botones (`input_select`) se ven como
  botones (hasta 3) o como lista *Ver opciones* (más de 3); al tocarlos se envía su título, como en WhatsApp.
- El webhook del bot tiene que recibir los mensajes de este inbox: si está en Chatwoot → Integraciones → Webhooks
  (de la cuenta), ya los recibe; si es un *Agent Bot*, conéctalo también al inbox nuevo.
- Las alertas y difusiones siguen saliendo por el inbox de WhatsApp (`iagro-enviar-whatsapp`).
- **Ubicación:** el cliente la envía desde el mapa (botón 📍) como texto `📍 nombre` + `https://maps.google.com/?q=lat,lon`
  (Chatwoot no deja crear adjuntos de ubicación por la API). El nodo *Parsear Mensaje y Detectar Intención* del bot
  reconoce ese enlace igual que un 📎 de WhatsApp.
- Es una app instalable (PWA) con notificaciones push: cuando el bot o un agente responde, el webhook del panel
  (Configuración → WhatsApp y Chatwoot → *Webhook del panel*) avisa al navegador del cliente. Sin ese webhook
  en Chatwoot, el chat funciona pero no llegan notificaciones.

## Lo que ahora hace el panel (ya no es de n8n)

| Antes (n8n) | Ahora |
|---|---|
| Webhook `registro-clima` (código de registro del sitio) | Panel: `/registro` guarda en `public.user_tmp` |
| Webhook del radar (`/webhook/…/client/{id}`) | Panel: `/radar/{id}` lee la base directo |
| `iagro-difusiones` (difusiones por segmentos) | Panel: módulo **Difusiones** (`/panel/campanas`), con su propio envío y seguimiento |

Cuando el sitio nuevo esté publicado y probado, esos webhooks de n8n se pueden desactivar.

## `_anteriores/` (no importar)

| Archivo | Qué era |
|---|---|
| `n8n-flow.json`, `n8n-flow-actualizado.json` | Copias viejas (7 oct) del **bot principal**. El vigente es el que está en n8n de producción. |
| `n8n-alertas-automaticas.json` | Alertas diarias a las 6:00 (versión anterior). **No activarlo junto con `iagro-alerta-lluvia`: mandaría alertas duplicadas.** |
| `iagro-difusiones.json` | Difusiones por segmentos vía n8n, reemplazado por el módulo del panel. |
