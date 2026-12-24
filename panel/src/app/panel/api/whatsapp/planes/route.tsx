import { ImageResponse } from 'next/og';
import { query, sql } from '@/lib/db';
import { aJpeg, cargarFuentes, type Imagen } from '@/lib/imagen-wa';
import { ALTO, ANCHO, ImagenPlanes, type PlanImagen } from './imagen-planes';

/**
 * Imagen de los planes (JPEG, 1200 × 630) que el bot de WhatsApp manda con "💳 Ver planes".
 * Sale de los planes activos del panel (Configuración → Planes) del país (?pais=BR, por defecto Bolivia), en su
 * idioma y moneda; se vuelve a dibujar solo cuando cambian.
 */
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Una imagen por país (?pais=BR): se vuelve a dibujar solo cuando cambian los planes o el país
const guardadas = new Map<string, { version: string; imagen: Promise<Imagen> }>();

export async function GET(req: Request) {
  const pais = (new URL(req.url).searchParams.get('pais') ?? 'BO').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'BO';
  try {
    const [r] = await query<{ planes: (PlanImagen & { monto: string | number })[]; version: string; idioma: string | null; moneda: string | null }>(sql`
      SELECT bot_clima.wa_planes(${pais}) AS planes,
             (SELECT coalesce(max(updated_at), now())::text FROM bot_clima.planes) || (SELECT coalesce(max(updated_at), now())::text FROM bot_clima.paises) AS version,
             (SELECT idioma FROM bot_clima.paises WHERE codigo = ${pais}) AS idioma,
             (SELECT moneda FROM bot_clima.paises WHERE codigo = ${pais}) AS moneda`);
    const planes = (r?.planes ?? []).map((p) => ({ ...p, monto: Number(p.monto) }));
    if (!planes.length) return new Response('Sin planes activos', { status: 404 });
    const idioma = r?.idioma === 'pt' ? 'pt' : 'es';
    const moneda = (planes[0] as { moneda?: string }).moneda ?? r?.moneda ?? 'BOB';
    let guardada = guardadas.get(pais);
    if (!guardada || guardada.version !== r!.version) {
      const imagen = (async () => aJpeg(Buffer.from(await new ImageResponse(<ImagenPlanes planes={planes} idioma={idioma} moneda={moneda} />,
        { width: ANCHO, height: ALTO, fonts: await cargarFuentes().catch(() => []) }).arrayBuffer())))();
      guardada = { version: r!.version, imagen };
      guardadas.set(pais, guardada);
      imagen.catch(() => { guardadas.delete(pais); });
    }
    const { datos, tipo } = await guardada.imagen;
    return new Response(new Uint8Array(datos), { headers: { 'content-type': tipo, 'content-length': String(datos.length), 'cache-control': 'public, max-age=300' } });
  } catch (err) {
    console.error('[whatsapp] imagen de planes', (err as Error).message);
    return new Response('Planes no disponibles', { status: 502 });
  }
}
