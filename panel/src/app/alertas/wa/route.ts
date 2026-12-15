import { query, sql } from '@/lib/db';
import { registrarToque } from '@/lib/notificaciones';

/**
 * GET /alertas/wa?t=texto&r=ref&a=accion — notificaciones de la versión anterior y la página de activación.
 * Redirige a wa.me (Android lo entrega a la app de WhatsApp) con el número de IAGRO (configuración: no sirve
 * para redirigir a otro lado). Si trae ref, registra el toque.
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

  const { numero } = await datos().catch(() => ({ numero: '59176783965' }));
  const t = encodeURIComponent(texto);
  const wame = `https://wa.me/${numero}${texto ? `?text=${t}` : ''}`;
  // wa.me directo: Android lo entrega a la app de WhatsApp (intent:// lo bloquea Chrome sin un toque en la página)
  const destino = wame;
  return new Response(null, { status: 302, headers: { location: destino, 'cache-control': 'no-store' } });
}
