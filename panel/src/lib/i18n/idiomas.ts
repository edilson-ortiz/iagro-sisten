/**
 * Idiomas del sitio público. Español va sin prefijo (iagro-360.com/), inglés en /en y portugués en /pt.
 * Sin 'server-only': lo usan el middleware, las páginas y el selector de idioma.
 */

export const IDIOMAS = ['es', 'en', 'pt'] as const;
export type Idioma = (typeof IDIOMAS)[number];
export const POR_DEFECTO: Idioma = 'es';

export const esIdioma = (v: unknown): v is Idioma => typeof v === 'string' && (IDIOMAS as readonly string[]).includes(v);

/** Nombre de cada idioma en su propio idioma (para el selector) */
export const NOMBRE_IDIOMA: Record<Idioma, string> = { es: 'Español', en: 'English', pt: 'Português' };
/** Para fechas y números, Open Graph y hreflang */
export const LOCALE: Record<Idioma, string> = { es: 'es-BO', en: 'en-US', pt: 'pt-BR' };
export const OG_LOCALE: Record<Idioma, string> = { es: 'es_BO', en: 'en_US', pt: 'pt_BR' };

/** Páginas del sitio que existen en los tres idiomas (sin prefijo de idioma) */
export const PAGINAS = ['/', '/contacto', '/privacidad', '/terminos', '/radar'] as const;

/** Cookie con el idioma que eligió la persona (o el que se detectó la primera vez) */
export const COOKIE_IDIOMA = 'iagro_idioma';

/** "/contacto" en inglés → "/en/contacto"; "/" en portugués → "/pt" */
export function rutaEn(idioma: Idioma, ruta = '/') {
  const r = ruta.startsWith('/') ? ruta : `/${ruta}`;
  if (idioma === POR_DEFECTO) return r;
  return r === '/' ? `/${idioma}` : `/${idioma}${r}`;
}

/** Quita el prefijo de idioma: "/en/contacto" → { idioma: 'en', ruta: '/contacto' } */
export function separarRuta(ruta: string): { idioma: Idioma; ruta: string } {
  const m = ruta.match(/^\/(es|en|pt)(?=\/|$)(.*)$/);
  if (!m) return { idioma: POR_DEFECTO, ruta: ruta || '/' };
  return { idioma: m[1] as Idioma, ruta: m[2] || '/' };
}

/** Idioma preferido según el navegador (Accept-Language), entre los que tiene el sitio */
export function idiomaDelNavegador(cabecera: string | null): Idioma | null {
  if (!cabecera) return null;
  const pedidos = cabecera.split(',').map((p) => {
    const [tag, ...params] = p.trim().split(';');
    const q = Number(params.find((x) => x.trim().startsWith('q='))?.split('=')[1] ?? 1);
    return { base: tag.toLowerCase().split('-')[0], q: Number.isNaN(q) ? 0 : q };
  }).filter((x) => x.base && x.base !== '*').sort((a, b) => b.q - a.q);
  return pedidos.map((x) => x.base).find(esIdioma) ?? null;
}

/** Reemplaza {n}, {nombre}… en un texto del diccionario */
export const fmt = (texto: string, vars: Record<string, string | number>) =>
  texto.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
