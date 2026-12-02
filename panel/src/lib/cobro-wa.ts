import 'server-only';
import { query, sql } from '@/lib/db';

/**
 * Verificación del pago en Chatwoot: el asesor pone la etiqueta pago_verificado (o pago_rechazado) en la
 * conversación y el webhook del panel llama a pagoEnChatwoot(). Se activa el plan del último pedido
 * (bot_clima.confirmar_pedido), la conversación vuelve al bot (sin etiquetas de pago ni asesor asignado)
 * y el cliente recibe la confirmación por WhatsApp.
 */

export const ETIQUETA_VERIFICADO = 'pago_verificado';
export const ETIQUETA_RECHAZADO = 'pago_rechazado';
const DE_PAGO = ['humano', 'pago_pendiente', ETIQUETA_VERIFICADO, ETIQUETA_RECHAZADO];

type Conversacion = {
  id?: number; labels?: string[];
  meta?: { sender?: { phone_number?: string | null }; assignee?: { name?: string | null } | null };
};

async function chatwoot() {
  const token = process.env.CHATWOOT_API_TOKEN?.trim();
  const [c] = await query<{ url: string; cuenta: string }>(sql`
    SELECT bot_clima.cfg_texto('chatwoot_url_publica', '') AS url, bot_clima.cfg_texto('chatwoot_account_id', '') AS cuenta`);
  if (!token || !c?.url || !c.cuenta) throw new Error('Falta CHATWOOT_API_TOKEN o la URL/cuenta de Chatwoot');
  const base = `${c.url.replace(/\/+$/, '')}/api/v1/accounts/${c.cuenta}`;
  return async (ruta: string, cuerpo: unknown) => {
    const r = await fetch(`${base}${ruta}`, {
      method: 'POST', headers: { api_access_token: token, 'content-type': 'application/json' },
      body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) throw new Error(`Chatwoot respondió ${r.status} en ${ruta}: ${(await r.text()).slice(0, 200)}`);
  };
}

const fecha = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};

/** La conversación trae pago_verificado o pago_rechazado: procesa el pago y la devuelve al bot */
export async function pagoEnChatwoot(conv: Conversacion) {
  const etiquetas = (conv.labels ?? []).map((x) => String(x).toLowerCase());
  const aprobado = etiquetas.includes(ETIQUETA_VERIFICADO);
  if (!aprobado && !etiquetas.includes(ETIQUETA_RECHAZADO)) return;
  const tel = String(conv.meta?.sender?.phone_number ?? '').replace(/\D/g, '');
  if (!conv.id || tel.length < 8) return;

  const post = await chatwoot();
  const mensajes = `/conversations/${conv.id}/messages`;
  const asesor = conv.meta?.assignee?.name?.trim();
  const [r] = await query<{ r: { ok: boolean; aprobado?: boolean; motivo?: string; plan?: string; monto?: number; vence_el?: string } }>(sql`
    SELECT bot_clima.confirmar_pedido(${tel}, ${aprobado}, ${`${aprobado ? 'Verificado' : 'Rechazado'} en Chatwoot${asesor ? ` por ${asesor}` : ''}`}) AS r`);
  const res = r?.r;

  if (!res?.ok) {
    // No se puede procesar: se quita solo la etiqueta del asesor y se le explica en una nota privada
    await post(`/conversations/${conv.id}/labels`, { labels: etiquetas.filter((x) => x !== ETIQUETA_VERIFICADO && x !== ETIQUETA_RECHAZADO) });
    const motivo = res?.motivo === 'sin_registro'
      ? `Este número todavía no está registrado (le falta enviar la ubicación de su lote). Regístralo en el panel o pídele la ubicación, y vuelve a poner la etiqueta ${ETIQUETA_VERIFICADO}.`
      : `No hay un pedido de pago pendiente para este número. Si pagó, regístralo en el panel → Usuarios → Marcar pagado.`;
    await post(mensajes, { content: `⚠️ ${motivo}`, message_type: 'outgoing', private: true });
    return;
  }

  // Vuelve al bot: sin etiquetas de pago y sin asesor asignado (el bot no responde a chats asignados)
  await post(`/conversations/${conv.id}/labels`, { labels: etiquetas.filter((x) => !DE_PAGO.includes(x)) });
  await post(`/conversations/${conv.id}/assignments`, { assignee_id: null }).catch(() => {});
  await post(mensajes, {
    content: res.aprobado
      ? `🎉 *¡Pago confirmado!* Tu plan *${res.plan}* está activo hasta el *${fecha(res.vence_el!)}*.\n\nEscribe *hola* para ver el pronóstico de tu lote. ¡Gracias por confiar en IAGRO! 🌾`
      : `😕 No pudimos verificar tu pago del plan *${res.plan}*.\n\nRevisa el comprobante o escríbenos: un asesor te ayuda. Para ver los planes otra vez, escribe *planes*.`,
    message_type: 'outgoing',
    private: false,
  });
}
