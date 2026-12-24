import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { query, sql } from '@/lib/db';

/**
 * Pronóstico para el bot de WhatsApp (flujo n8n "IAGRO · Bot WhatsApp") y su imagen.
 * Fuente: /todas/hourly de la API IAGRO (promedio de Ventusky, Windy y Foreca); si esa ruta todavía no
 * está publicada (404), /forecast/hourly (solo Ventusky). La API atiende de a una consulta (con varias a la
 * vez se cuelga): aquí van en fila, y cada zona (~1 km) se guarda 30 min, así la imagen que pide Meta
 * no vuelve a consultarla. Los días se resumen igual que en el bot (nodo "Formatear Pronóstico + Radar").
 */

export type DiaPronostico = {
  fecha: string;          // dd/MM/yyyy
  nombre: string;         // Lunes
  corto: string;          // Lun
  ddmm: string;           // 02/11
  min: number | null;
  max: number | null;
  mm: number;             // lluvia total del día (1 decimal)
  prob: number;           // probabilidad máxima de las horas con lluvia (0 = sin dato o sin lluvia)
  inicio: string | null;  // hora de la primera lluvia (HH:mm)
  tramo: string | null;   // cuándo llueve más: madrugada, mañana, tarde o noche
  viento: number;         // km/h promedio
  rafaga: number | null;  // ráfaga máxima (km/h)
  dir: string;            // dirección más frecuente (N, NE, E, SE, S, SO, O, NO)
  dir45: number | null;   // la misma en grados (0, 45 … 315), de dónde viene el viento
  parcial: string | null; // hoy con pocas horas por delante: "Esta noche", "Hoy (tarde y noche)"…
  acuerdo?: { llueve: number; total: number } | null;   // solo en el promedio: modelos que prevén lluvia ese día
};

/** Fuentes de /todas (en la imagen van con otro nombre: ver NOMBRE_MODELO en la imagen) */
export const MODELOS = ['ventusky', 'windy', 'foreca'] as const;
export type Modelo = (typeof MODELOS)[number];

/** La hora actual (/todas/next24h): para el recuadro "ahora" de la imagen */
export type Ahora = {
  hora: string | null;
  condicion: string | null;   // "nubes altas", "despejado"… (la API no da humedad)
  temp: number | null;
  lluvia: number;
  prob: number | null;
  viento: number | null;
  dir: string;
  dir45: number | null;
};

export type Pronostico = {
  dias: DiaPronostico[]; fuentes: string[]; modelos: Partial<Record<Modelo, DiaPronostico[]>>; ahora: Ahora | null;
};

type HoraNext24 = {
  hora?: string; condicion?: string; temperatura_c?: unknown; precipitacion_mm?: unknown; probabilidad_precipitacion?: unknown;
  direccion_viento?: string; direccion_grados?: unknown; velocidad_viento_kmh?: unknown;
};

type Hora = { h?: string; td?: unknown; sr?: unknown; rp?: unknown; vsd?: unknown; vg?: unknown; vdId?: string; vd45?: unknown };
type DiaApi = { fecha?: string; horarios?: Hora[] };

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const TRAMOS = ['madrugada', 'mañana', 'tarde', 'noche'];
const DURACION = 30 * 60_000;
const DIAS_MAX = 8;

const num = (v: unknown) => { const n = parseFloat(String(v)); return Number.isFinite(n) ? n : NaN; };
const hora = (h?: string) => Number(String(h ?? '').slice(0, 2));
const tramoDe = (h?: string) => TRAMOS[Math.min(3, Math.floor(hora(h) / 6))];

function resumir(data: DiaApi[]): DiaPronostico[] {
  return data.filter((d) => /^\d{2}\/\d{2}\/\d{4}$/.test(d.fecha ?? '')).slice(0, DIAS_MAX).map((d, i) => {
    const horas = d.horarios ?? [];
    const temps = horas.map((h) => num(h.td)).filter((v) => !Number.isNaN(v));
    const vientos = horas.map((h) => num(h.vsd)).filter((v) => !Number.isNaN(v));
    const rafagas = horas.map((h) => num(h.vg)).filter((v) => !Number.isNaN(v) && v > 0);
    // Bloques con lluvia de verdad: el promedio de 3 fuentes deja décimas sueltas en casi todas las horas
    const lluvia = horas.filter((h) => num(h.sr) >= 0.2);
    const dirs = new Map<string, { n: number; g: number }>();
    for (const h of horas) if (h.vdId) dirs.set(h.vdId, { n: (dirs.get(h.vdId)?.n ?? 0) + 1, g: num(h.vd45) });
    const dir = [...dirs.entries()].sort((a, b) => b[1].n - a[1].n)[0];
    // Tramo con más lluvia
    const porTramo = new Map<string, number>();
    for (const h of lluvia) porTramo.set(tramoDe(h.h), (porTramo.get(tramoDe(h.h)) ?? 0) + num(h.sr));
    const tramo = [...porTramo.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    // Hoy: la API trae solo las horas que faltan; si quedan pocas, se dice de qué parte del día es
    const tramosHoy = [...new Set(horas.map((h) => tramoDe(h.h)))];
    const parcial = i === 0 && tramosHoy.length && tramosHoy.length < 3
      ? (tramosHoy.length === 1 && tramosHoy[0] === 'noche' ? 'Esta noche' : `Hoy (${tramosHoy.join(' y ')})`)
      : null;
    const probs = lluvia.map((h) => num(h.rp)).filter((v) => !Number.isNaN(v) && v >= 0);   // -1 = sin dato
    const [dia, mes, anio] = d.fecha!.split('/').map(Number);
    const semana = new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
    return {
      fecha: d.fecha!,
      nombre: DIAS[semana],
      corto: CORTOS[semana],
      ddmm: d.fecha!.slice(0, 5),
      min: temps.length ? Math.round(Math.min(...temps)) : null,
      max: temps.length ? Math.round(Math.max(...temps)) : null,
      mm: Math.round(horas.reduce((s, h) => s + (num(h.sr) || 0), 0) * 10) / 10,
      prob: probs.length ? Math.round(Math.max(...probs)) : 0,
      inicio: lluvia[0]?.h ? String(lluvia[0].h).slice(0, 5) : null,
      tramo,
      viento: vientos.length ? Math.round(vientos.reduce((a, b) => a + b, 0) / vientos.length) : 0,
      rafaga: rafagas.length ? Math.round(Math.max(...rafagas)) : null,
      dir: dir?.[0] ?? '',
      dir45: dir && Number.isFinite(dir[1].g) ? dir[1].g : null,
      parcial,
    };
  });
}

const cache = new Map<string, { pronostico: Pronostico; hasta: number }>();
const enCurso = new Map<string, Promise<Pronostico>>();
let fila: Promise<unknown> = Promise.resolve();

const claveZona = (lat: number, lon: number) => `${lat.toFixed(2)},${lon.toFixed(2)}`;

async function consultar(lat: number, lon: number): Promise<Pronostico> {
  const [c] = await query<{ url: string }>(sql`SELECT bot_clima.cfg_texto('lluvia_api_url', '') AS url`);
  const base = (c?.url ?? '').replace(/\/+$/, '');
  if (!base) throw new Error('Falta la URL de la API IAGRO (Configuración → Alerta de lluvia).');
  return pronosticoDeApi(base, lat, lon);
}

/** Consulta la API IAGRO en `base` (ej. http://192.168.1.10:3001) y resume los días */
export async function pronosticoDeApi(base: string, lat: number, lon: number): Promise<Pronostico> {
  const pedir = (ruta: string) => fetch(`${base}${ruta}?lat=${lat}&lon=${lon}`, { cache: 'no-store', signal: AbortSignal.timeout(40_000) });

  // Promedio de las 3 fuentes; si la API todavía no tiene /todas (404), la de siempre (Ventusky)
  let r = await pedir('/todas/hourly');
  let fuentes: string[];
  let data: DiaApi[];
  const modelos: Partial<Record<Modelo, DiaPronostico[]>> = {};
  if (r.status === 404) {
    r = await pedir('/forecast/hourly');
    if (!r.ok) throw new Error(`La API IAGRO respondió ${r.status}`);
    data = ((await r.json()) as { data?: DiaApi[] }).data ?? [];
    fuentes = ['ventusky'];
  } else {
    if (!r.ok) throw new Error(`La API IAGRO respondió ${r.status}${r.status === 502 ? ' (fallaron las tres fuentes)' : ''}`);
    type Bloque = { data?: DiaApi[] } | null;
    const j = (await r.json()) as { fuentes?: string[]; errores?: Record<string, string>; promedio?: Bloque } & Partial<Record<Modelo, Bloque>>;
    data = j.promedio?.data ?? [];
    fuentes = (j.fuentes ?? []).filter((f) => !j.errores?.[f]);
    if (j.errores && Object.keys(j.errores).length) console.warn('[whatsapp] fuentes caídas:', JSON.stringify(j.errores));
    // Cada modelo por separado, para la imagen comparativa (una fuente caída viene en null)
    for (const m of MODELOS) {
      const dm = j[m]?.data;
      if (dm?.length) modelos[m] = resumir(dm);
    }
  }
  const dias = resumir(data);
  if (!dias.length) throw new Error('La API IAGRO no devolvió días de pronóstico');
  // La hora actual: condición del cielo de /todas/next24h; si no responde, la primera hora del pronóstico
  let ahora: Ahora | null = null;
  try {
    const rn = await pedir(fuentes.length > 1 ? '/todas/next24h' : '/forecast/next24h');
    if (rn.ok) {
      const jn = (await rn.json()) as { promedio?: { data?: HoraNext24[] }; data?: HoraNext24[] };
      const h = (jn.promedio?.data ?? jn.data ?? [])[0];
      if (h) {
        const n = (v: unknown) => (Number.isFinite(num(v)) ? Math.round(num(v)) : null);
        ahora = {
          hora: h.hora ?? null, condicion: h.condicion?.trim() || null, temp: n(h.temperatura_c),
          lluvia: Math.round((num(h.precipitacion_mm) || 0) * 10) / 10, prob: n(h.probabilidad_precipitacion),
          viento: n(h.velocidad_viento_kmh), dir: h.direccion_viento ?? '', dir45: n(h.direccion_grados),
        };
      }
    }
  } catch { /* sin "ahora": la imagen usa la primera hora */ }
  if (!ahora) {
    const h = data[0]?.horarios?.[0];
    if (h) {
      ahora = {
        hora: h.h ?? null, condicion: null, temp: Number.isFinite(num(h.td)) ? Math.round(num(h.td)) : null,
        lluvia: Math.round((num(h.sr) || 0) * 10) / 10, prob: Number.isFinite(num(h.rp)) && num(h.rp) >= 0 ? Math.round(num(h.rp)) : null,
        viento: Number.isFinite(num(h.vsd)) ? Math.round(num(h.vsd)) : null, dir: h.vdId ?? '', dir45: Number.isFinite(num(h.vd45)) ? num(h.vd45) : null,
      };
    }
  }

  // Cuántos modelos dicen que llueve (≥ 1 mm) cada día: "3 de 3 modelos"
  for (const d of dias) {
    const delDia = Object.values(modelos).map((lista) => lista?.find((x) => x.fecha === d.fecha)).filter(Boolean) as DiaPronostico[];
    d.acuerdo = delDia.length ? { llueve: delDia.filter((x) => x.mm >= 1).length, total: delDia.length } : null;
  }
  return { dias, fuentes, modelos, ahora };
}

export async function pronosticoWa(lat: number, lon: number): Promise<Pronostico> {
  const k = claveZona(lat, lon);
  const guardado = cache.get(k);
  if (guardado && guardado.hasta > Date.now()) return guardado.pronostico;
  let p = enCurso.get(k);
  if (!p) {
    const tarea = fila.then(() => consultar(lat, lon));
    fila = tarea.catch(() => {});
    p = tarea
      .then((pronostico) => {
        if (cache.size > 2000) for (const [x, v] of cache) if (v.hasta < Date.now()) cache.delete(x);
        cache.set(k, { pronostico, hasta: Date.now() + DURACION });
        return pronostico;
      })
      .finally(() => enCurso.delete(k));
    enCurso.set(k, p);
  }
  return p;
}

// ---------- Firma de la imagen: solo se dibujan imágenes que el panel entregó al flujo ----------

function secreto() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET debe tener al menos 32 caracteres (ver .env.example).');
  return s;
}

export type ParamsImagen = { lat: string; lon: string; lugar: string; general: '0' | '1'; hora: string; idioma?: 'es' | 'pt' };

// El idioma entra en la firma solo si es portugués: las direcciones de antes (español) siguen valiendo
const textoFirma = (p: ParamsImagen) => [p.lat, p.lon, p.lugar, p.general, p.hora, ...(p.idioma === 'pt' ? ['pt'] : [])].join('|');
export const firmarImagen = (p: ParamsImagen) => createHmac('sha256', secreto()).update(`wa-img:${textoFirma(p)}`).digest('base64url').slice(0, 16);

export function firmaImagenValida(p: ParamsImagen, s: string | null) {
  if (!s) return false;
  const a = Buffer.from(firmarImagen(p));
  const b = Buffer.from(s);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Ruta de la imagen del pronóstico (la hora en la URL hace que WhatsApp no reutilice una vieja) */
export function paramsImagen(lat: number, lon: number, lugar: string, general: boolean, idioma: 'es' | 'pt' = 'es'): ParamsImagen {
  return {
    ...(idioma === 'pt' ? { idioma } : {}),
    lat: lat.toFixed(4), lon: lon.toFixed(4), lugar: lugar.slice(0, 40), general: general ? '1' : '0',
    hora: String(Math.floor(Date.now() / 3_600_000)),
  };
}

export function rutaImagen(p: ParamsImagen) {
  const q = new URLSearchParams({ ...p, s: firmarImagen(p) });
  return `/panel/api/whatsapp/imagen?${q.toString()}`;
}

/** Token que manda n8n (Configuración → wa_api_token) */
export async function tokenWaValido(recibido: string | null) {
  if (!recibido) return false;
  const [r] = await query<{ token: string | null }>(sql`SELECT bot_clima.cfg_texto('wa_api_token', '') AS token`);
  const esperado = Buffer.from(r?.token ?? '');
  const dado = Buffer.from(recibido);
  return esperado.length > 0 && esperado.length === dado.length && timingSafeEqual(esperado, dado);
}
