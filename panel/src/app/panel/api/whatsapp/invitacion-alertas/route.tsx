import { ImageResponse } from 'next/og';
import { aJpeg, cargarFuentes, type Imagen } from '@/lib/imagen-wa';
import { ALTO, ANCHO, ImagenInvitacion } from './imagen-invitacion';

/**
 * Imagen de la invitación a activar las alertas (JPEG, 1080 × 1350). La descarga Meta al enviar la invitación
 * por WhatsApp; es fija, así que se dibuja una sola vez.
 */
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const guardadas = new Map<boolean, Promise<Imagen>>();

/** ?f=boton → "Toca el botón de abajo" (invitación con botón); si no, "Toca el enlace de abajo" */
export async function GET(req: Request) {
  const boton = new URL(req.url).searchParams.get('f') === 'boton';
  try {
    let imagen = guardadas.get(boton);
    if (!imagen) {
      imagen = (async () => aJpeg(Buffer.from(await new ImageResponse(<ImagenInvitacion boton={boton} />,
        { width: ANCHO, height: ALTO, fonts: await cargarFuentes().catch(() => []) }).arrayBuffer())))();
      guardadas.set(boton, imagen);
      imagen.catch(() => guardadas.delete(boton));
    }
    const { datos, tipo } = await imagen;
    return new Response(new Uint8Array(datos), { headers: { 'content-type': tipo, 'content-length': String(datos.length), 'cache-control': 'public, max-age=3600' } });
  } catch (err) {
    console.error('[whatsapp] imagen de invitación', (err as Error).message);
    return new Response('Imagen no disponible', { status: 502 });
  }
}
