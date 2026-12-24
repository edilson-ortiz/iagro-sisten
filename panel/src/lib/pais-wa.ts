import 'server-only';
import { query, sql } from '@/lib/db';

/**
 * País de un número de WhatsApp (idioma, moneda y texto de pago): ver bot_clima.wa_pais (migración 0040).
 * Bolivia es el de siempre; Brasil habla portugués. Los textos del panel al cliente usan t().
 */

export type Idioma = 'es' | 'pt';
export type PaisWa = { codigo: string; nombre: string; bandera: string; idioma: Idioma; moneda: string; pago_texto: string | null };

export const BOLIVIA: PaisWa = { codigo: 'BO', nombre: 'Bolivia', bandera: '🇧🇴', idioma: 'es', moneda: 'BOB', pago_texto: null };

export async function paisDe(telefono: string): Promise<PaisWa> {
  const [r] = await query<{ p: PaisWa | null }>(sql`SELECT bot_clima.wa_pais(${telefono}) AS p`).catch(() => []);
  return r?.p ?? BOLIVIA;
}

/** El texto en el idioma del país */
export const t = (idioma: Idioma | string | undefined, es: string, pt: string) => (idioma === 'pt' ? pt : es);

/** 95 → "Bs 95" · "R$ 49,90" · "$ 15.000" · "US$ 20" */
export function dinero(monto: number, moneda = 'BOB', idioma: Idioma | string = 'es') {
  const v = Number(monto).toLocaleString(idioma === 'pt' ? 'pt-BR' : 'es-BO', { maximumFractionDigits: 2 });
  switch (moneda.toUpperCase()) {
    case 'BOB': return `Bs ${v}`;
    case 'BRL': return `R$ ${v}`;
    case 'ARS': return `$ ${v}`;
    case 'USD': return `US$ ${v}`;
    default: return `${v} ${moneda.toUpperCase()}`;
  }
}

/** Código de idioma de las plantillas de Meta */
export const idiomaPlantilla = (idioma: Idioma | string) => (idioma === 'pt' ? 'pt_BR' : 'es');
