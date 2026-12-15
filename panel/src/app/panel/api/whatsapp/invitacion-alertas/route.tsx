import { ImageResponse } from 'next/og';
import { aJpeg, cargarFuentes, type Imagen } from '@/lib/imagen-wa';
import { ALTO, ANCHO, ImagenInvitacion } from './imagen-invitacion';

/**
 * Imagen de la invitación a activar las alertas (JPEG, 1200 × 630). La descarga Meta al enviar la invitación
 * por WhatsApp; es fija, así que se dibuja una sola vez.
 */
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

let guardada: Promise<Imagen> | null = null;

export async function GET() {
  try {
    guardada ??= (async () => aJpeg(Buffer.from(await new ImageResponse(<ImagenInvitacion />,
      { width: ANCHO, height: ALTO, fonts: await cargarFuentes().catch(() => []) }).arrayBuffer())))();
    guardada.catch(() => { guardada = null; });
    const { datos, tipo } = await guardada;
    return new Response(new Uint8Array(datos), { headers: { 'content-type': tipo, 'content-length': String(datos.length), 'cache-control': 'public, max-age=3600' } });
  } catch (err) {
    console.error('[whatsapp] imagen de invitación', (err as Error).message);
    return new Response('Imagen no disponible', { status: 502 });
  }
}
