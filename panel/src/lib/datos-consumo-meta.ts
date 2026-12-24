import 'server-only';
import { confMeta, consumoEnvios, consumoPrecios, datosCuenta, faltaConf } from '@/lib/meta-wa';

/** Consumo de WhatsApp según Meta (lo que Meta cuenta y cobra), por mes en hora de Bolivia */

export const CATEGORIA_META = ['SERVICE', 'MARKETING', 'UTILITY', 'AUTHENTICATION'] as const;
export type CategoriaMeta = (typeof CATEGORIA_META)[number];

export type DiaMeta = { dia: string } & Record<CategoriaMeta, number>;
export type ResumenMeta = {
  mes: string;
  cuenta: { nombre: string; moneda: string; numeros: { display_phone_number: string; verified_name: string; quality_rating?: string; messaging_limit_tier?: string }[] };
  enviados: number; entregados: number;
  porCategoria: Record<CategoriaMeta, { mensajes: number; cobrados: number; gratis: number; costo: number }>;
  porTipo: { tipo: string; mensajes: number; costo: number }[];
  porPais: { pais: string; mensajes: number; costo: number }[];
  costo: number;
  dias: DiaMeta[];
};

const HORA_BO = 4; // Bolivia = UTC-4 (sin horario de verano)
const inicioMes = (mes: string) => { const [a, m] = mes.split('-').map(Number); return Math.floor(Date.UTC(a!, m! - 1, 1, HORA_BO) / 1000); };
const diaBo = (ts: number) => new Date((ts - HORA_BO * 3600) * 1000).toISOString().slice(0, 10);

export function mesesMeta(n = 12): string[] {
  const hoy = new Date(Date.now() - HORA_BO * 3600e3);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - i, 1));
    return d.toISOString().slice(0, 7);
  });
}

const categoria = (c?: string): CategoriaMeta =>
  c?.startsWith('MARKETING') ? 'MARKETING' : c?.startsWith('UTILITY') ? 'UTILITY' : c?.startsWith('AUTHENTICATION') ? 'AUTHENTICATION' : 'SERVICE';

export async function resumenMeta(mes: string): Promise<ResumenMeta | { error: string }> {
  const c = await confMeta();
  const falta = faltaConf(c);
  if (falta) return { error: falta };
  const [a, m] = mes.split('-').map(Number);
  const desde = inicioMes(mes);
  const siguiente = inicioMes(new Date(Date.UTC(a!, m!, 1)).toISOString().slice(0, 7));
  const hasta = Math.min(siguiente, Math.floor(Date.now() / 1000));
  if (hasta <= desde) return { error: 'Ese mes todavía no empezó.' };

  try {
    const [precios, envios, cuenta] = await Promise.all([consumoPrecios(c, desde, hasta), consumoEnvios(c, desde, hasta), datosCuenta(c)]);
    const vacio = () => ({ mensajes: 0, cobrados: 0, gratis: 0, costo: 0 });
    const porCategoria = { SERVICE: vacio(), MARKETING: vacio(), UTILITY: vacio(), AUTHENTICATION: vacio() };
    const tipos = new Map<string, { mensajes: number; costo: number }>();
    const paises = new Map<string, { mensajes: number; costo: number }>();

    // Todos los días del mes (hasta hoy), aunque no haya mensajes
    const dias = new Map<string, DiaMeta>();
    for (let t = desde; t < hasta; t += 86400) dias.set(diaBo(t), { dia: diaBo(t), SERVICE: 0, MARKETING: 0, UTILITY: 0, AUTHENTICATION: 0 });

    for (const p of precios) {
      const cat = categoria(p.pricing_category);
      const costo = p.cost ?? 0;
      const gratis = p.pricing_type?.startsWith('FREE') ?? false;
      porCategoria[cat].mensajes += p.volume;
      porCategoria[cat][gratis ? 'gratis' : 'cobrados'] += p.volume;
      porCategoria[cat].costo += costo;
      const tp = tipos.get(p.pricing_type ?? 'REGULAR') ?? { mensajes: 0, costo: 0 };
      tp.mensajes += p.volume; tp.costo += costo; tipos.set(p.pricing_type ?? 'REGULAR', tp);
      const ps = paises.get(p.country ?? '—') ?? { mensajes: 0, costo: 0 };
      ps.mensajes += p.volume; ps.costo += costo; paises.set(p.country ?? '—', ps);
      const d = dias.get(diaBo(p.start));
      if (d) d[cat] += p.volume;
    }

    return {
      mes, cuenta,
      enviados: envios.reduce((s, e) => s + (e.sent ?? 0), 0),
      entregados: envios.reduce((s, e) => s + (e.delivered ?? 0), 0),
      porCategoria,
      porTipo: [...tipos].map(([tipo, v]) => ({ tipo, ...v })).sort((x, y) => y.mensajes - x.mensajes),
      porPais: [...paises].map(([pais, v]) => ({ pais, ...v })).sort((x, y) => y.mensajes - x.mensajes),
      costo: Object.values(porCategoria).reduce((s, x) => s + x.costo, 0),
      dias: [...dias.values()],
    };
  } catch (e) {
    return { error: `Meta respondió: ${(e as Error).message}` };
  }
}
