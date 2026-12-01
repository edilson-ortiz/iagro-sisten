import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { firmaImagenValida, pronosticoWa, type ParamsImagen } from '@/lib/pronostico-wa';
import { recorteSatelital } from '@/lib/mapa-satelital';
import { ALTO, ANCHO, CUERPO_ALTO, CUERPO_ANCHO, ImagenTarjeta, PIN_X, PIN_Y } from './imagen-tarjeta';

/**
 * Imagen del pronóstico (PNG, 1200 × 630) para el encabezado del mensaje del bot de WhatsApp.
 * La URL la arma /panel/api/whatsapp/pronostico (firmada): Meta la descarga al enviar el mensaje.
 * Usa el pronóstico guardado de esa zona, así no vuelve a consultar la API IAGRO.
 */
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Inter en sus pesos (public/fuentes-og): la fuente que trae next/og solo tiene peso normal
type Fuente = { name: string; data: Buffer; weight: 400 | 500 | 600 | 700; style: 'normal' | 'italic' };
let fuentes: Promise<Fuente[]> | null = null;
function cargarFuentes() {
  fuentes ??= Promise.all(([
    ['inter-400.ttf', 400, 'normal'], ['inter-600.ttf', 600, 'normal'], ['inter-700.ttf', 700, 'normal'], ['inter-500-italica.ttf', 500, 'italic'],
  ] as const).map(async ([archivo, weight, style]) => ({
    name: 'Inter', data: await readFile(path.join(process.cwd(), 'public', 'fuentes-og', archivo)), weight, style,
  })));
  fuentes.catch(() => { fuentes = null; });   // si faltara un archivo, se reintenta en la próxima imagen
  return fuentes;
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const p: ParamsImagen = {
    lat: q.get('lat') ?? '', lon: q.get('lon') ?? '', lugar: q.get('lugar') ?? '',
    general: q.get('general') === '1' ? '1' : '0', hora: q.get('hora') ?? '',
  };
  if (!firmaImagenValida(p, q.get('s'))) return new Response('Imagen no válida', { status: 403 });
  const lat = Number(p.lat);
  const lon = Number(p.lon);
  try {
    const general = p.general === '1';
    // Mapa satelital de fondo con el lugar a la izquierda (zona de la ciudad si es el pronóstico general)
    const [{ dias, ahora }, mosaico, letras] = await Promise.all([
      pronosticoWa(lat, lon),
      recorteSatelital(lat, lon, general ? 12 : 15, CUERPO_ANCHO, CUERPO_ALTO, PIN_X, PIN_Y).catch(() => null),
      cargarFuentes().catch(() => []),
    ]);
    return new ImageResponse(
      <ImagenTarjeta dias={dias} ahora={ahora} lugar={p.lugar || 'Tu ubicación'} general={general} lat={lat} lon={lon} mosaico={mosaico} />,
      { width: ANCHO, height: ALTO, fonts: letras, headers: { 'cache-control': 'public, max-age=1800' } },
    );
  } catch (err) {
    console.error('[whatsapp] imagen', (err as Error).message);
    return new Response('Pronóstico no disponible', { status: 502 });
  }
}
