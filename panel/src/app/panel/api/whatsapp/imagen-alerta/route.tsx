import { ImageResponse } from 'next/og';
import { aJpeg, cargarFuentes, type Imagen } from '@/lib/imagen-wa';
import { ALTO, ANCHO, ImagenAlerta, TIPOS, type TipoImagen } from './imagen-alerta';

/**
 * GET /panel/api/whatsapp/imagen-alerta?t=lluvia|calor|helada|viento|pronostico
 * Imagen genérica de las notificaciones (JPEG). Es fija por tipo: se dibuja una vez y queda guardada,
 * así el celular la descarga al instante.
 */
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const guardadas = new Map<TipoImagen, Promise<Imagen>>();

export async function GET(req: Request) {
  const pedido = new URL(req.url).searchParams.get('t') as TipoImagen;
  const tipo: TipoImagen = TIPOS.includes(pedido) ? pedido : 'lluvia';
  try {
    let imagen = guardadas.get(tipo);
    if (!imagen) {
      imagen = (async () => aJpeg(Buffer.from(await new ImageResponse(<ImagenAlerta tipo={tipo} />,
        { width: ANCHO, height: ALTO, fonts: await cargarFuentes().catch(() => []) }).arrayBuffer())))();
      guardadas.set(tipo, imagen);
      imagen.catch(() => guardadas.delete(tipo));
    }
    const { datos, tipo: mime } = await imagen;
    return new Response(new Uint8Array(datos), { headers: { 'content-type': mime, 'content-length': String(datos.length), 'cache-control': 'public, max-age=86400' } });
  } catch (err) {
    console.error('[notificaciones] imagen de alerta', (err as Error).message);
    return new Response('Imagen no disponible', { status: 502 });
  }
}
