import 'server-only';
import { query, sql } from '@/lib/db';
import { dinero, paisDe, t } from '@/lib/pais-wa';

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

export async function chatwoot() {
  const token = process.env.CHATWOOT_API_TOKEN?.trim();
  const [c] = await query<{ url: string; cuenta: string }>(sql`
    SELECT bot_clima.cfg_texto('chatwoot_url_publica', '') AS url, bot_clima.cfg_texto('chatwoot_account_id', '') AS cuenta`);
  if (!token || !c?.url || !c.cuenta) throw new Error('Falta CHATWOOT_API_TOKEN o la URL/cuenta de Chatwoot');
  const base = `${c.url.replace(/\/+$/, '')}/api/v1/accounts/${c.cuenta}`;
  // Con cuerpo → POST; sin cuerpo → GET (devuelve el JSON)
  return async <T = unknown>(ruta: string, cuerpo?: unknown): Promise<T> => {
    const r = await fetch(`${base}${ruta}`, {
      method: cuerpo === undefined ? 'GET' : 'POST',
      headers: { api_access_token: token, 'content-type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo), signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) throw new Error(`Chatwoot respondió ${r.status} en ${ruta}: ${(await r.text()).slice(0, 200)}`);
    return (r.headers.get('content-type')?.includes('json') ? r.json() : null) as Promise<T>;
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
  const { idioma } = await paisDe(tel);
  await post(mensajes, {
    content: res.aprobado
      ? t(idioma,
        `🎉 *¡Pago confirmado!* Tu plan *${res.plan}* está activo hasta el *${fecha(res.vence_el!)}*.\n\nEscribe *hola* para ver el pronóstico de tu lote. ¡Gracias por confiar en IAGRO! 🌾`,
        `🎉 *Pagamento confirmado!* Seu plano *${res.plan}* está ativo até *${fecha(res.vence_el!)}*.\n\nEscreva *oi* para ver a previsão da sua lavoura. Obrigado por confiar na IAGRO! 🌾`)
      : t(idioma,
        `😕 No pudimos verificar tu pago del plan *${res.plan}*.\n\nRevisa el comprobante o escríbenos: un asesor te ayuda. Para ver los planes otra vez, escribe *planes*.`,
        `😕 Não conseguimos confirmar seu pagamento do plano *${res.plan}*.\n\nConfira o comprovante ou escreva para nós: um atendente te ajuda. Para ver os planos de novo, escreva *planos*.`),
    message_type: 'outgoing',
    private: false,
  });
}

/** Llegó una foto o archivo del cliente con un pedido pendiente: es el comprobante (ya no se libera solo) */
export async function comprobanteEnChatwoot(telefono: string, conversacion: number) {
  const [r] = await query<{ r: { plan: string | null; monto: number } | null }>(sql`SELECT bot_clima.comprobante_recibido(${telefono}) AS r`);
  if (!r?.r) return;
  const post = await chatwoot();
  const pais = await paisDe(telefono);
  await post(`/conversations/${conversacion}/messages`, {
    content: `📸 Llegó el comprobante del plan *${r.r.plan ?? '—'}* (${dinero(r.r.monto, pais.moneda)}${pais.codigo !== 'BO' ? ` · ${pais.nombre}` : ''}). Verifícalo y pon la etiqueta *${ETIQUETA_VERIFICADO}* (o *${ETIQUETA_RECHAZADO}*).`,
    message_type: 'outgoing', private: true,
  });
}

type Pedido = { id: number; telefono: string; conv: number | null; plan: string | null; monto: number; moneda: string | null; liberar: boolean };

/**
 * Cada minuto (trabajador del panel): a los pedidos sin pagar y sin comprobante, un recordatorio a las
 * pago_recordatorio_horas y, a las pago_pendiente_horas, se cancelan y el chat vuelve al bot.
 */
export async function revisarPedidos() {
  const pedidos = await query<Pedido>(sql`
    WITH cfg AS (
      SELECT GREATEST(bot_clima.cfg_num('pago_pendiente_horas', 4), 1) AS liberar,
             GREATEST(bot_clima.cfg_num('pago_recordatorio_horas', 2), 0) AS recordar
    )
    SELECT pe.id, pe.telefono, pe.chatwoot_conversation_id AS conv, pl.nombre AS plan, pe.monto, pl.moneda,
           pe.creado_el < now() - make_interval(hours => cfg.liberar::int) AS liberar
      FROM bot_clima.pagos_pedidos pe CROSS JOIN cfg
      LEFT JOIN bot_clima.planes pl ON pl.id = pe.plan_id
     WHERE pe.estado = 'pendiente' AND pe.comprobante_el IS NULL
       AND (pe.creado_el < now() - make_interval(hours => cfg.liberar::int)
            OR (cfg.recordar > 0 AND pe.recordado_el IS NULL AND pe.creado_el < now() - make_interval(hours => cfg.recordar::int)))
     LIMIT 20`);
  if (!pedidos.length) return 0;
  const post = await chatwoot();

  for (const p of pedidos) {
    try {
      const { idioma } = await paisDe(p.telefono);
      if (!p.liberar) {
        await query(sql`UPDATE bot_clima.pagos_pedidos SET recordado_el = now() WHERE id = ${p.id}`);
        if (p.conv) {
          await post(`/conversations/${p.conv}/messages`, {
            content: t(idioma,
              `👋 ¿Pudiste pagar tu plan *${p.plan ?? ''}* (${dinero(p.monto, p.moneda ?? 'BOB')})?\n\nEnvía aquí la *foto del comprobante* 📸 y lo activamos. Si prefieres otro plan, escribe *planes*.`,
              `👋 Conseguiu pagar seu plano *${p.plan ?? ''}* (${dinero(p.monto, p.moneda ?? 'BOB', 'pt')})?\n\nEnvie aqui a *foto do comprovante* 📸 e ativamos. Se preferir outro plano, escreva *planos*.`),
            message_type: 'outgoing', private: false,
          });
        }
        continue;
      }
      await query(sql`UPDATE bot_clima.pagos_pedidos SET estado = 'cancelado', resuelto_el = now(), nota = 'Sin pago: liberado solo' WHERE id = ${p.id}`);
      if (!p.conv) continue;
      // Vuelve al bot: sin etiquetas de pago y sin asesor asignado
      const actuales = await post<{ payload?: string[] }>(`/conversations/${p.conv}/labels`);
      await post(`/conversations/${p.conv}/labels`, { labels: (actuales?.payload ?? []).filter((x) => !DE_PAGO.includes(String(x).toLowerCase())) });
      await post(`/conversations/${p.conv}/assignments`, { assignee_id: null }).catch(() => {});
      await post(`/conversations/${p.conv}/messages`, {
        content: t(idioma,
          `⏰ Tu pedido del plan *${p.plan ?? ''}* venció sin pago.\n\nSi ya pagaste, envía aquí la foto del comprobante. Para ver los planes otra vez, escribe *planes*.`,
          `⏰ Seu pedido do plano *${p.plan ?? ''}* venceu sem pagamento.\n\nSe já pagou, envie aqui a foto do comprovante. Para ver os planos de novo, escreva *planos*.`),
        message_type: 'outgoing', private: false,
      });
      await post(`/conversations/${p.conv}/messages`, { content: '🤖 Pedido de pago liberado: pasaron las horas sin comprobante. El chat volvió al bot.', message_type: 'outgoing', private: true });
    } catch (err) {
      console.error('[cobro] pedido', p.id, (err as Error).message);
    }
  }
  return pedidos.length;
}
