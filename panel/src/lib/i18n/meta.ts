import type { Metadata } from 'next';
import { esIdioma, OG_LOCALE, rutaEn, type Idioma } from '@/lib/i18n/idiomas';

/** El [idioma] de la URL ya validado (cualquier otro valor da 404 en el layout) */
export async function idiomaDe(params: Promise<{ idioma: string }>): Promise<Idioma> {
  const { idioma } = await params;
  return esIdioma(idioma) ? idioma : 'es';
}

/** Título, descripción, canonical y hreflang de una página del sitio en un idioma */
export function metaPagina(idioma: Idioma, ruta: string, titulo: string, descripcion: string): Metadata {
  return {
    title: { absolute: titulo },
    description: descripcion,
    alternates: {
      canonical: rutaEn(idioma, ruta),
      languages: { 'es-BO': rutaEn('es', ruta), 'en-US': rutaEn('en', ruta), 'pt-BR': rutaEn('pt', ruta), 'x-default': rutaEn('es', ruta) },
    },
    openGraph: { locale: OG_LOCALE[idioma], url: rutaEn(idioma, ruta), title: titulo, description: descripcion },
  };
}
