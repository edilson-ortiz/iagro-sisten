import 'server-only';
import { query, sql } from '@/lib/db';

/**
 * API de WhatsApp de Meta (Graph API) para plantillas y consumo.
 * Datos: Configuración (whatsapp_waba_id, meta_app_id, whatsapp_api_token) o el .env
 * (WHATSAPP_WABA_ID, META_APP_ID, WHATSAPP_TOKEN). El token nunca sale del servidor.
 */
export type ConfMeta = { token: string; waba: string; app: string; version: string };

export class ErrorMeta extends Error {
  constructor(mensaje: string, public codigo?: number) { super(mensaje); }
}

export async function confMeta(): Promise<ConfMeta> {
  const filas = await query<{ clave: string; valor: unknown }>(sql`
    SELECT clave, valor FROM bot_clima.configuracion
     WHERE clave IN ('whatsapp_api_token', 'whatsapp_waba_id', 'meta_app_id', 'whatsapp_api_version')`).catch(() => []);
  const m = new Map(filas.map((f) => [f.clave, typeof f.valor === 'string' ? f.valor.trim() : '']));
  const token = (m.get('whatsapp_api_token') || process.env.WHATSAPP_TOKEN || '').replace(/^Bearer\s+/i, '').trim();
  const waba = m.get('whatsapp_waba_id') || process.env.WHATSAPP_WABA_ID || '';
  const app = m.get('meta_app_id') || process.env.META_APP_ID || '';
  return { token, waba, app, version: m.get('whatsapp_api_version') || 'v25.0' };
}

/** Qué falta para usar la API (null = todo listo) */
export function faltaConf(c: ConfMeta): string | null {
  if (!c.token) return 'Falta el token de WhatsApp (App y notificaciones → Token de WhatsApp).';
  if (!c.waba) return 'Falta el ID de la cuenta de WhatsApp Business (Configuración → WhatsApp).';
  return null;
}

type ErrorGraph = { error?: { message?: string; error_user_title?: string; error_user_msg?: string; code?: number } };

async function graph<T>(c: ConfMeta, ruta: string, opciones: { metodo?: string; cuerpo?: unknown; cache?: number } = {}): Promise<T> {
  const r = await fetch(`https://graph.facebook.com/${c.version}/${ruta}`, {
    method: opciones.metodo ?? 'GET',
    headers: { authorization: `Bearer ${c.token}`, ...(opciones.cuerpo ? { 'content-type': 'application/json' } : {}) },
    body: opciones.cuerpo ? JSON.stringify(opciones.cuerpo) : undefined,
    signal: AbortSignal.timeout(25_000),
    ...(opciones.cache ? { next: { revalidate: opciones.cache } } : { cache: 'no-store' as const }),
  });
  const j = (await r.json().catch(() => null)) as (T & ErrorGraph) | null;
  if (!r.ok || !j || j.error) {
    const e = j?.error;
    throw new ErrorMeta(e?.error_user_msg || e?.error_user_title || e?.message || `Meta respondió ${r.status}`, e?.code);
  }
  return j;
}

// ------------------------------------------------------------------ Plantillas

export type BotonMeta =
  | { type: 'QUICK_REPLY'; text: string }
  | { type: 'URL'; text: string; url: string; example?: string[] }
  | { type: 'PHONE_NUMBER'; text: string; phone_number: string }
  | { type: string; text: string; url?: string; phone_number?: string };

export type ComponenteMeta = {
  type: 'HEADER' | 'BODY' | 'FOOTER' | 'BUTTONS' | string;
  format?: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | string;
  text?: string;
  example?: { header_handle?: string[]; header_text?: string[]; body_text?: string[][]; header_url?: string[] };
  buttons?: BotonMeta[];
};

export type PlantillaMeta = {
  id: string; name: string; language: string; status: string; category: string;
  quality_score?: { score?: string }; rejected_reason?: string; components: ComponenteMeta[];
  parameter_format?: string;
};

export async function listarPlantillasMeta(c: ConfMeta): Promise<PlantillaMeta[]> {
  const todas: PlantillaMeta[] = [];
  let ruta: string | null = `${c.waba}/message_templates?fields=id,name,language,status,category,quality_score,rejected_reason,components,parameter_format&limit=100`;
  for (let i = 0; ruta && i < 10; i++) {
    const r: { data: PlantillaMeta[]; paging?: { next?: string; cursors?: { after?: string } } } = await graph(c, ruta);
    todas.push(...r.data);
    ruta = r.paging?.next && r.paging.cursors?.after
      ? `${c.waba}/message_templates?fields=id,name,language,status,category,quality_score,rejected_reason,components,parameter_format&limit=100&after=${r.paging.cursors.after}`
      : null;
  }
  return todas.sort((a, b) => a.name.localeCompare(b.name) || a.language.localeCompare(b.language));
}

export async function crearPlantillaMeta(c: ConfMeta, p: { name: string; language: string; category: string; components: unknown[] }) {
  return graph<{ id: string; status: string; category: string }>(c, `${c.waba}/message_templates`, {
    metodo: 'POST', cuerpo: { ...p, allow_category_change: true },
  });
}

/** Con id borra solo ese idioma; sin id, todos los idiomas con ese nombre */
export async function eliminarPlantillaMeta(c: ConfMeta, nombre: string, id?: string) {
  return graph<{ success: boolean }>(c, `${c.waba}/message_templates?name=${encodeURIComponent(nombre)}${id ? `&hsm_id=${id}` : ''}`, { metodo: 'DELETE' });
}

/**
 * Sube la imagen de ejemplo del encabezado (API de subida reanudable de Meta) y devuelve el "handle"
 * que pide la plantilla. Necesita el ID de la app.
 */
export async function subirEjemplo(c: ConfMeta, datos: Buffer, tipo: string, archivo: string): Promise<string> {
  if (!c.app) throw new ErrorMeta('Falta el ID de la app de Meta (Configuración → WhatsApp).');
  const sesion = await graph<{ id: string }>(c,
    `${c.app}/uploads?file_name=${encodeURIComponent(archivo)}&file_length=${datos.length}&file_type=${encodeURIComponent(tipo)}`, { metodo: 'POST' });
  const r = await fetch(`https://graph.facebook.com/${c.version}/${sesion.id}`, {
    method: 'POST',
    headers: { authorization: `OAuth ${c.token}`, file_offset: '0', 'content-type': tipo },
    body: new Uint8Array(datos),
    signal: AbortSignal.timeout(60_000),
  });
  const j = (await r.json().catch(() => null)) as ({ h?: string } & ErrorGraph) | null;
  if (!r.ok || !j?.h) throw new ErrorMeta(`No se pudo subir la imagen a Meta: ${j?.error?.message ?? r.status}`);
  return j.h;
}

// ------------------------------------------------------------------ Consumo

export type PuntoPrecio = { start: number; end: number; pricing_category?: string; pricing_type?: string; country?: string; volume: number; cost?: number };
export type PuntoEnvio = { start: number; end: number; sent: number; delivered: number };

/** Mensajes cobrados por categoría y tipo (Meta cobra por mensaje desde julio de 2025) */
export async function consumoPrecios(c: ConfMeta, desde: number, hasta: number): Promise<PuntoPrecio[]> {
  const r = await graph<{ pricing_analytics?: { data?: { data_points?: PuntoPrecio[] }[] } }>(c,
    `${c.waba}?fields=pricing_analytics.start(${desde}).end(${hasta}).granularity(DAILY).dimensions(["PRICING_CATEGORY","PRICING_TYPE","COUNTRY"])`,
    { cache: 600 });
  return r.pricing_analytics?.data?.flatMap((d) => d.data_points ?? []) ?? [];
}

/** Todos los mensajes enviados y entregados por día (incluye los gratis) */
export async function consumoEnvios(c: ConfMeta, desde: number, hasta: number): Promise<PuntoEnvio[]> {
  const r = await graph<{ analytics?: { data_points?: PuntoEnvio[] } }>(c,
    `${c.waba}?fields=analytics.start(${desde}).end(${hasta}).granularity(DAY)`, { cache: 600 });
  return r.analytics?.data_points ?? [];
}

export async function datosCuenta(c: ConfMeta) {
  const [cuenta, numeros] = await Promise.all([
    graph<{ name?: string; currency?: string }>(c, `${c.waba}?fields=name,currency`, { cache: 3600 }),
    graph<{ data: { id: string; display_phone_number: string; verified_name: string; quality_rating?: string; messaging_limit_tier?: string }[] }>(
      c, `${c.waba}/phone_numbers?fields=display_phone_number,verified_name,quality_rating,messaging_limit_tier`, { cache: 3600 }),
  ]);
  return { nombre: cuenta.name ?? '', moneda: cuenta.currency ?? 'USD', numeros: numeros.data };
}
