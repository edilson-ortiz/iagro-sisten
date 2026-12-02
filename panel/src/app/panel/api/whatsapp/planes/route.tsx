import { ImageResponse } from 'next/og';
import { query, sql } from '@/lib/db';
import { aJpeg, cargarFuentes, type Imagen } from '@/lib/imagen-wa';
import { ALTO, ANCHO, ImagenPlanes, type PlanImagen } from './imagen-planes';

/**
 * Imagen de los planes (JPEG, 1200 × 630) que el bot de WhatsApp manda con "💳 Ver planes".
 * Sale de los planes activos del panel (Configuración → Planes); se vuelve a dibujar solo cuando cambian.
 */
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

let guardada: { version: string; imagen: Promise<Imagen> } | null = null;

export async function GET() {
  try {
    const [r] = await query<{ planes: (PlanImagen & { monto: string | number })[]; version: string }>(sql`
      SELECT bot_clima.wa_planes() AS planes,
             (SELECT coalesce(max(updated_at), now())::text FROM bot_clima.planes) AS version`);
    const planes = (r?.planes ?? []).map((p) => ({ ...p, monto: Number(p.monto) }));
    if (!planes.length) return new Response('Sin planes activos', { status: 404 });
    if (!guardada || guardada.version !== r!.version) {
      const imagen = (async () => aJpeg(Buffer.from(await new ImageResponse(<ImagenPlanes planes={planes} />,
        { width: ANCHO, height: ALTO, fonts: await cargarFuentes().catch(() => []) }).arrayBuffer())))();
      guardada = { version: r!.version, imagen };
      imagen.catch(() => { guardada = null; });
    }
    const { datos, tipo } = await guardada.imagen;
    return new Response(new Uint8Array(datos), { headers: { 'content-type': tipo, 'content-length': String(datos.length), 'cache-control': 'public, max-age=300' } });
  } catch (err) {
    console.error('[whatsapp] imagen de planes', (err as Error).message);
    return new Response('Planes no disponibles', { status: 502 });
  }
}
