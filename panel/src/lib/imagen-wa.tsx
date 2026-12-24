import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { pronosticoWa, type ParamsImagen } from '@/lib/pronostico-wa';
import { recorteSatelital } from '@/lib/mapa-satelital';
import { ALTO, ANCHO, CUERPO_ALTO, CUERPO_ANCHO, ImagenTarjeta, PIN_X, PIN_Y } from '@/app/panel/api/whatsapp/imagen/imagen-tarjeta';

/**
 * Imagen del pronóstico del bot de WhatsApp, lista para enviar: JPEG optimizado (el mapa satelital en PNG
 * pesaba ~800 KB; en JPEG ~150 KB, sin diferencia a la vista) y guardada 30 min.
 * /panel/api/whatsapp/pronostico la empieza a generar apenas n8n pide el pronóstico, así cuando Meta la
 * descarga ya está hecha (si tarda, Meta no espera y el mensaje no sale).
 */

const DURACION = 30 * 60_000;
const listas = new Map<string, { imagen: Promise<Imagen>; hasta: number }>();

export type Imagen = { datos: Buffer; tipo: string };

// Inter en sus pesos (public/fuentes-og): la fuente que trae next/og solo tiene peso normal
type Fuente = { name: string; data: Buffer; weight: 400 | 500 | 600 | 700; style: 'normal' | 'italic' };
let fuentes: Promise<Fuente[]> | null = null;
export function cargarFuentes() {
  fuentes ??= Promise.all(([
    ['inter-400.ttf', 400, 'normal'], ['inter-600.ttf', 600, 'normal'], ['inter-700.ttf', 700, 'normal'], ['inter-500-italica.ttf', 500, 'italic'],
  ] as const).map(async ([archivo, weight, style]) => ({
    name: 'Inter', data: await readFile(path.join(process.cwd(), 'public', 'fuentes-og', archivo)), weight, style,
  })));
  fuentes.catch(() => { fuentes = null; });   // si faltara un archivo, se reintenta en la próxima imagen
  return fuentes;
}

const clave = (p: ParamsImagen) => [p.lat, p.lon, p.lugar, p.general, p.hora, p.idioma ?? 'es'].join('|');

async function dibujar(p: ParamsImagen): Promise<Imagen> {
  const lat = Number(p.lat);
  const lon = Number(p.lon);
  const general = p.general === '1';
  // Mapa satelital de fondo con el lugar a la izquierda (zona de la ciudad si es el pronóstico general)
  const [{ dias, ahora }, mosaico, letras] = await Promise.all([
    pronosticoWa(lat, lon),
    recorteSatelital(lat, lon, general ? 12 : 15, CUERPO_ANCHO, CUERPO_ALTO, PIN_X, PIN_Y).catch(() => null),
    cargarFuentes().catch(() => []),
  ]);
  const png = Buffer.from(await new ImageResponse(
    <ImagenTarjeta dias={dias} ahora={ahora} lugar={p.lugar || (p.idioma === 'pt' ? 'Sua localização' : 'Tu ubicación')} general={general} lat={lat} lon={lon} mosaico={mosaico} idioma={p.idioma ?? 'es'} />,
    { width: ANCHO, height: ALTO, fonts: letras },
  ).arrayBuffer());
  return aJpeg(png);
}

/** PNG de next/og → JPEG optimizado (si sharp no está, se queda en PNG) */
export async function aJpeg(png: Buffer): Promise<Imagen> {
  try {
    const sharp = (await import('sharp')).default;
    const jpeg = await sharp(png).jpeg({ quality: 82, mozjpeg: true, progressive: true, chromaSubsampling: '4:4:4' }).toBuffer();
    return { datos: jpeg, tipo: 'image/jpeg' };
  } catch (err) {
    console.warn('[whatsapp] imagen sin JPEG (sharp no disponible):', (err as Error).message);
    return { datos: png, tipo: 'image/png' };
  }
}

/** La imagen de esos parámetros: la guardada si existe, si no se genera (una sola vez aunque la pidan varios) */
export function imagenWa(p: ParamsImagen): Promise<Imagen> {
  const k = clave(p);
  const guardada = listas.get(k);
  if (guardada && guardada.hasta > Date.now()) return guardada.imagen;
  const imagen = dibujar(p);
  listas.set(k, { imagen, hasta: Date.now() + DURACION });
  imagen.catch(() => listas.delete(k));        // si falló, la próxima vez se intenta de nuevo
  if (listas.size > 300) for (const [x, v] of listas) if (v.hasta < Date.now()) listas.delete(x);
  return imagen;
}
