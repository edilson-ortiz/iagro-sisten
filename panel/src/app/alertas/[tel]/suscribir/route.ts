import { NextResponse } from 'next/server';
import { firmaValida } from '@/lib/chat-web';
import { guardarSuscripcion, type Suscripcion } from '@/lib/chat-push';
import { alertasActivadas } from '@/lib/notificaciones';

/**
 * POST /alertas/{tel}/suscribir  { k, suscripcion, bienvenida }
 * Guarda la suscripción push de este navegador ligada al número y, si es nueva, envía la bienvenida.
 */
export const dynamic = 'force-dynamic';

const error = (mensaje: string, status: number) => NextResponse.json({ error: mensaje }, { status });

const esSuscripcion = (s: unknown): s is Suscripcion => {
  const x = s as Suscripcion | null;
  return !!x && typeof x.endpoint === 'string' && /^https:\/\//.test(x.endpoint) && x.endpoint.length < 1000
    && typeof x.keys?.p256dh === 'string' && typeof x.keys?.auth === 'string'
    && x.keys.p256dh.length < 200 && x.keys.auth.length < 100;
};

export async function POST(req: Request, { params }: { params: Promise<{ tel: string }> }) {
  const { tel } = await params;
  let cuerpo: { k?: string; suscripcion?: unknown; bienvenida?: boolean };
  try { cuerpo = await req.json(); } catch { return error('Solicitud no válida.', 400); }
  if (!firmaValida(tel, cuerpo.k)) return error('Enlace no válido.', 401);
  if (!esSuscripcion(cuerpo.suscripcion)) return error('Suscripción no válida.', 400);
  try {
    await guardarSuscripcion(tel, cuerpo.suscripcion, req.headers.get('user-agent'), 'alertas');
    const r = await alertasActivadas(tel, cuerpo.bienvenida === true);
    return NextResponse.json({ ok: true, enviados: r.enviados });
  } catch (err) {
    console.error('[alertas] suscribir', (err as Error).message);
    return error('No se pudo activar las alertas. Inténtalo de nuevo.', 500);
  }
}
