import { NextResponse } from 'next/server';
import { registrarToque } from '@/lib/notificaciones';

/**
 * POST /alertas/toque  { ref, accion }
 * Lo llama el service worker al tocar una notificación. El ref (aleatorio, viene en la notificación) identifica
 * el envío y su teléfono: así se sabe quién tocó y, si no escribe por WhatsApp, se le hace seguimiento.
 */
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  let cuerpo: { ref?: unknown; accion?: unknown };
  try { cuerpo = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const ref = typeof cuerpo.ref === 'string' ? cuerpo.ref : '';
  const accion = typeof cuerpo.accion === 'string' && /^[a-z0-9_-]{1,20}$/i.test(cuerpo.accion) ? cuerpo.accion : 'cuerpo';
  if (!UUID.test(ref)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    await registrarToque(ref, accion);
  } catch (err) {
    console.error('[alertas] toque', (err as Error).message);
  }
  return NextResponse.json({ ok: true });
}
