import 'server-only';
import webpush from 'web-push';
import { query, sql } from '@/lib/db';
import { rutaAlertas } from '@/lib/firma-tel';

/**
 * Notificaciones push de la página de alertas. Cada navegador que acepta las notificaciones guarda
 * su suscripción en bot_clima.chat_web_push (el nombre de la tabla viene del antiguo chat web).
 */

export type Suscripcion = { endpoint: string; keys: { p256dh: string; auth: string } };

let claves: { publica: string; privada: string } | null = null;

/** Claves VAPID del servidor: se generan la primera vez y quedan en la base */
export async function clavesVapid() {
  if (claves) return claves;
  let [c] = await query<{ publica: string; privada: string }>(sql`SELECT publica, privada FROM bot_clima.chat_web_vapid WHERE id = 1`);
  if (!c) {
    const n = webpush.generateVAPIDKeys();
    await query(sql`INSERT INTO bot_clima.chat_web_vapid (id, publica, privada) VALUES (1, ${n.publicKey}, ${n.privateKey}) ON CONFLICT DO NOTHING`);
    [c] = await query<{ publica: string; privada: string }>(sql`SELECT publica, privada FROM bot_clima.chat_web_vapid WHERE id = 1`);
  }
  claves = c;
  return c;
}

export async function guardarSuscripcion(tel: string, s: Suscripcion, navegador: string | null, origen: 'alertas' = 'alertas') {
  await query(sql`
    INSERT INTO bot_clima.chat_web_push (telefono, endpoint, p256dh, auth, navegador, origen)
    VALUES (${tel}, ${s.endpoint}, ${s.keys.p256dh}, ${s.keys.auth}, ${navegador?.slice(0, 200) ?? null}, ${origen})
    ON CONFLICT (endpoint) DO UPDATE SET telefono = EXCLUDED.telefono, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth,
                                         navegador = EXCLUDED.navegador, origen = EXCLUDED.origen`);
}

/**
 * Lo que llega al service worker (public/alertas-sw.js).
 *   url: a dónde lleva tocar la notificación (por defecto, su página de alertas); si es de otro sitio (wa.me) se abre directo.
 *   imagen: imagen grande al desplegarla (Android/PC). acciones: hasta 2 botones (Chrome).
 */
export type Aviso = {
  titulo: string; texto: string; tipo: 'difusion' | 'alerta';
  url?: string; imagen?: string; acciones?: { accion: string; titulo: string; url: string }[];
  ref?: string;   // para saber si la tocaron (/alertas/toque)
  abrir?: 'directo' | 'pantalla' | 'pagina';   // qué abre tocarla (configuración notif_modo_apertura)
  pagina?: string;   // página del pronóstico de ese número (modo 'pagina')
};

/** Envía el aviso a cada navegador suscrito del teléfono. Devuelve cuántos llegaron y cuántos fallaron. */
export async function enviarPush(tel: string, aviso: Aviso) {
  return enviarA(tel, aviso);
}

async function enviarA(tel: string, aviso: Aviso) {
  const subs = await query<{ id: number; endpoint: string; p256dh: string; auth: string }>(sql`
    SELECT id, endpoint, p256dh, auth FROM bot_clima.chat_web_push p
     WHERE telefono = ${tel}
       -- Una alerta va solo a los navegadores de la página de alertas (si los tiene): así no llega repetida
       AND (${aviso.tipo}::text <> 'alerta' OR p.origen = 'alertas'
            OR NOT EXISTS (SELECT 1 FROM bot_clima.chat_web_push x WHERE x.telefono = ${tel} AND x.origen = 'alertas'))`);
  if (!subs.length) return { enviados: 0, fallidos: 0 };

  const { publica, privada } = await clavesVapid();
  const datos = JSON.stringify({ ...aviso, url: aviso.url ?? rutaAlertas(tel) });
  let enviados = 0;
  let fallidos = 0;

  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, datos, {
        vapidDetails: { subject: 'https://iagro-360.com', publicKey: publica, privateKey: privada },
        TTL: aviso.tipo === 'alerta' ? 18 * 3600 : 3 * 86400, urgency: 'high', timeout: 10_000,
      });
      enviados++;
      await query(sql`UPDATE bot_clima.chat_web_push SET ultimo_envio_el = now() WHERE id = ${s.id}`);
    } catch (err) {
      fallidos++;
      const estado = (err as { statusCode?: number }).statusCode;
      if (estado === 404 || estado === 410) await query(sql`DELETE FROM bot_clima.chat_web_push WHERE id = ${s.id}`);
      else console.error('[push]', estado ?? '', (err as Error).message);
    }
  }));
  return { enviados, fallidos };
}

/**
 * Difusión desde el panel: una notificación a cada teléfono (todos sus navegadores).
 * De a 25 teléfonos a la vez para no saturar el servidor.
 */
export async function difundirPush(telefonos: string[], titulo: string, texto: string, extra: Partial<Aviso> | ((tel: string) => Partial<Aviso>) = {}) {
  const total = { personas: 0, enviados: 0, fallidos: 0 };
  for (let i = 0; i < telefonos.length; i += 25) {
    const lote = await Promise.all(telefonos.slice(i, i + 25).map((t) =>
      enviarA(t, { titulo, texto, tipo: 'difusion', ...(typeof extra === 'function' ? extra(t) : extra) })));
    for (const r of lote) {
      total.enviados += r.enviados;
      total.fallidos += r.fallidos;
      if (r.enviados) total.personas++;
    }
  }
  return total;
}
