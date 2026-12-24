import { firmaImagenValida, type ParamsImagen } from '@/lib/pronostico-wa';
import { imagenWa } from '@/lib/imagen-wa';

/**
 * Imagen del pronóstico (JPEG, 1200 × 630) para el encabezado del mensaje del bot de WhatsApp.
 * La URL la arma /panel/api/whatsapp/pronostico (firmada), que además ya la deja generada: Meta la
 * descarga al enviar el mensaje y la recibe al instante.
 */
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const p: ParamsImagen = {
    lat: q.get('lat') ?? '', lon: q.get('lon') ?? '', lugar: q.get('lugar') ?? '',
    general: q.get('general') === '1' ? '1' : '0', hora: q.get('hora') ?? '',
    ...(q.get('idioma') === 'pt' ? { idioma: 'pt' as const } : {}),
  };
  if (!firmaImagenValida(p, q.get('s'))) return new Response('Imagen no válida', { status: 403 });
  try {
    const { datos, tipo } = await imagenWa(p);
    return new Response(new Uint8Array(datos), {
      headers: { 'content-type': tipo, 'content-length': String(datos.length), 'cache-control': 'public, max-age=1800' },
    });
  } catch (err) {
    console.error('[whatsapp] imagen', (err as Error).message);
    return new Response('Pronóstico no disponible', { status: 502 });
  }
}
