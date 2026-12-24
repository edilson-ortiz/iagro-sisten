import type { MetadataRoute } from 'next';

/** Mapa del sitio para Google (/sitemap.xml): solo las páginas públicas */
const SITIO = (process.env.SITIO_URL || 'https://iagro-360.com').replace(/\/+$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  const hoy = new Date();
  return [
    { url: `${SITIO}/`, lastModified: hoy, changeFrequency: 'daily', priority: 1 },
    { url: `${SITIO}/radar`, lastModified: hoy, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITIO}/registro`, lastModified: hoy, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITIO}/contacto`, lastModified: hoy, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITIO}/privacidad`, lastModified: hoy, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITIO}/terminos`, lastModified: hoy, changeFrequency: 'yearly', priority: 0.2 },
  ];
}
