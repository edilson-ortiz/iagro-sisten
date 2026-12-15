import { query, sql } from '@/lib/db';
import { registrarToque } from '@/lib/notificaciones';

/**
 * GET /alertas/wa?t=texto&r=ref&a=accion
 * A dónde lleva tocar una notificación (o uno de sus botones). Responde con una redirección:
 *  · Android: intent:// con el paquete de WhatsApp → Chrome abre la app directo (con el texto escrito) y cierra
 *    la pestaña. El service worker no puede abrir intent:// (solo http/https): por eso pasa por aquí.
 *    Si WhatsApp no está, Chrome sigue a /alertas/wa/abrir (botones para abrir WhatsApp o WhatsApp Business).
 *  · iPhone y computadora: wa.me (en iPhone abre la app).
 * El número es siempre el de IAGRO (configuración): no sirve para redirigir a otro lado.
 * Si trae ref, se registra el toque (analítica "tocó pero no envió").
 */
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let conf: { numero: string; sitio: string; hasta: number } | null = null;
async function datos() {
  if (conf && conf.hasta > Date.now()) return conf;
  const [c] = await query<{ numero: string; sitio: string }>(sql`
    SELECT bot_clima.cfg_texto('whatsapp_numero', '59176783965') AS numero,
           bot_clima.cfg_texto('sitio_url', 'https://iagro-360.com') AS sitio`);
  conf = { numero: (c?.numero ?? '59176783965').replace(/\D/g, ''), sitio: (c?.sitio ?? '').replace(/\/+$/, ''), hasta: Date.now() + 60_000 };
  return conf;
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const texto = (u.searchParams.get('t') ?? '').slice(0, 300);
  const ref = u.searchParams.get('r') ?? '';
  const accion = /^[a-z0-9_-]{1,20}$/i.test(u.searchParams.get('a') ?? '') ? u.searchParams.get('a')! : 'cuerpo';
  if (UUID.test(ref)) void registrarToque(ref, accion).catch(() => {});

  const { numero, sitio } = await datos().catch(() => ({ numero: '59176783965', sitio: '' }));
  const t = encodeURIComponent(texto);
  const wame = `https://wa.me/${numero}${texto ? `?text=${t}` : ''}`;
  const android = /Android/i.test(req.headers.get('user-agent') ?? '');
  const respaldo = `${sitio || u.origin}/alertas/wa/abrir?t=${t}`;
  const destino = android
    ? `intent://send/?phone=${numero}&text=${t}#Intent;scheme=whatsapp;package=com.whatsapp;S.browser_fallback_url=${encodeURIComponent(respaldo)};end`
    : wame;
  return new Response(null, { status: 302, headers: { location: destino, 'cache-control': 'no-store' } });
}
