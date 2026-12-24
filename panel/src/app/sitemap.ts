import type { MetadataRoute } from 'next';
import { rutaEn } from '@/lib/i18n/idiomas';

/** Mapa del sitio para Google (/sitemap.xml): solo las páginas públicas, con sus versiones en inglés y portugués */
const SITIO = (process.env.SITIO_URL || 'https://iagro-360.com').replace(/\/+$/, '');

const PAGINAS: { ruta: string; frecuencia: 'daily' | 'weekly' | 'monthly' | 'yearly'; prioridad: number; idiomas?: boolean }[] = [
  { ruta: '/', frecuencia: 'daily', prioridad: 1, idiomas: true },
  { ruta: '/radar', frecuencia: 'weekly', prioridad: 0.7, idiomas: true },
  { ruta: '/registro', frecuencia: 'monthly', prioridad: 0.6 },
  { ruta: '/contacto', frecuencia: 'monthly', prioridad: 0.6, idiomas: true },
  { ruta: '/privacidad', frecuencia: 'yearly', prioridad: 0.2, idiomas: true },
  { ruta: '/terminos', frecuencia: 'yearly', prioridad: 0.2, idiomas: true },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const hoy = new Date();
  const url = (r: string) => `${SITIO}${r === '/' ? '/' : r}`;
  return PAGINAS.flatMap((p) => {
    if (!p.idiomas) return [{ url: url(p.ruta), lastModified: hoy, changeFrequency: p.frecuencia, priority: p.prioridad }];
    const languages = { 'es-BO': url(rutaEn('es', p.ruta)), 'en-US': url(rutaEn('en', p.ruta)), 'pt-BR': url(rutaEn('pt', p.ruta)) };
    return (['es', 'en', 'pt'] as const).map((i) => ({
      url: url(rutaEn(i, p.ruta)), lastModified: hoy, changeFrequency: p.frecuencia,
      priority: i === 'es' ? p.prioridad : Math.round(p.prioridad * 0.8 * 10) / 10, alternates: { languages },
    }));
  });
}
