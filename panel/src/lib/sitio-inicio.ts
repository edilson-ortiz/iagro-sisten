import 'server-only';
import { query, sql } from '@/lib/db';
import { pronosticoWa, type DiaPronostico } from '@/lib/pronostico-wa';
import { pluviometrosEjemplo, type RedPluviometros } from '@/lib/mock/pluviometros';

/**
 * Datos de la página de inicio del sitio público. Si la base no responde, la página igual se muestra
 * (con los valores por defecto): nunca debe caerse la portada.
 */

export const SITIO_POR_DEFECTO = 'https://iagro-360.com';
/** App IAGRO en Google Play */
export const APP_PAQUETE = 'com.iagro360.app';

export type PlanSitio = { id: number; nombre: string; dias: number; monto: number; destacado: boolean; por_mes: number | null };
export type ConfSitio = { whatsapp: string; sitio: string; playStore: string; appPaquete: string; pruebaDias: number };

export async function confSitio(): Promise<ConfSitio> {
  const [c] = await query<{ numero: string; sitio: string; play: string; paquete: string; prueba: number }>(sql`
    SELECT bot_clima.cfg_texto('whatsapp_numero', '59176783965') AS numero,
           bot_clima.cfg_texto('sitio_url', ${SITIO_POR_DEFECTO}) AS sitio,
           bot_clima.cfg_texto('app_play_url', '') AS play,
           bot_clima.cfg_texto('app_paquete_android', '') AS paquete,
           bot_clima.cfg_num('prueba_dias', 7)::int AS prueba`).catch(() => []);
  const paquete = (c?.paquete ?? '').trim();
  return {
    whatsapp: (c?.numero ?? '59176783965').replace(/\D/g, ''),
    sitio: (c?.sitio || SITIO_POR_DEFECTO).replace(/\/+$/, ''),
    // Sin enlace configurado: la búsqueda de IAGRO en Play Store
    playStore: c?.play?.trim() || `https://play.google.com/store/apps/details?id=${paquete || APP_PAQUETE}`,
    appPaquete: paquete || APP_PAQUETE,
    pruebaDias: Number(c?.prueba) || 7,
  };
}

export async function planesSitio(): Promise<PlanSitio[]> {
  const [r] = await query<{ p: PlanSitio[] }>(sql`SELECT bot_clima.wa_planes() AS p`).catch(() => []);
  return (r?.p ?? []).map((x) => ({ ...x, monto: Number(x.monto), por_mes: x.por_mes == null ? null : Number(x.por_mes) }));
}

/** Pronóstico de Santa Cruz (el mismo del bot, 30 min de caché): null si la API no responde */
export async function pronosticoSantaCruz(): Promise<DiaPronostico[] | null> {
  try {
    const p = await pronosticoWa(-17.7833, -63.1821);
    return p.dias.length ? p.dias.slice(0, 7) : null;
  } catch {
    return null;
  }
}

/** Red de pluviómetros: por ahora datos de ejemplo (ver lib/mock/pluviometros.ts) */
export async function redPluviometros(): Promise<RedPluviometros> {
  return pluviometrosEjemplo();
}

/** Enlace a WhatsApp con el mensaje escrito */
export const enlaceWa = (numero: string, texto = '') => `https://wa.me/${numero}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
