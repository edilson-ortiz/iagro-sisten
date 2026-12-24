import type { Idioma } from '@/lib/i18n/idiomas';
import { CULTIVOS, type Cultivo } from '@/lib/sitio-cultivos';
import es, { type Diccionario } from './es';
import en from './en';
import pt from './pt';

export type { Diccionario };

const DICCIONARIOS: Record<Idioma, Diccionario> = { es, en, pt };

/** Textos del sitio público en el idioma pedido */
export const textos = (idioma: Idioma): Diccionario => DICCIONARIOS[idioma];

/** Cultivos con nombres y etapas traducidos (la forma del ciclo y los colores no cambian) */
export function cultivosEn(idioma: Idioma): Cultivo[] {
  const t = DICCIONARIOS[idioma].cultivos;
  return CULTIVOS.map((c) => {
    const x = t[c.id];
    if (!x) return c;
    return {
      ...c, nombre: x.nombre, epoca: x.epoca,
      etapas: c.etapas.map((e, i) => (x.etapas[i] ? { ...e, nombre: x.etapas[i][0], clima: x.etapas[i][1], aviso: x.etapas[i][2] } : e)),
    };
  });
}
