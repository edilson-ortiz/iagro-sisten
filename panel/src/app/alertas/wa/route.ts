import { registrarToque } from '@/lib/notificaciones';

/**
 * GET /alertas/wa?t=texto&r=ref&a=accion — notificaciones de la versión anterior y la página de activación.
 * Redirige a la pantalla que abre la app de WhatsApp (/alertas/wa/abrir). Si trae ref, registra el toque.
 */
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: Request) {
  const u = new URL(req.url);
  const texto = (u.searchParams.get('t') ?? '').slice(0, 300);
  const ref = u.searchParams.get('r') ?? '';
  const accion = /^[a-z0-9_-]{1,20}$/i.test(u.searchParams.get('a') ?? '') ? u.searchParams.get('a')! : 'cuerpo';
  if (UUID.test(ref)) void registrarToque(ref, accion).catch(() => {});

  // Pantalla verde que abre la app (ver /alertas/wa/abrir): wa.me mostraba api.whatsapp.com con "Descargar"
  const destino = `/alertas/wa/abrir?t=${encodeURIComponent(texto)}`;
  return new Response(null, { status: 302, headers: { location: destino, 'cache-control': 'no-store' } });
}
