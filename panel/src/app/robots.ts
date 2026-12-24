import type { MetadataRoute } from 'next';

/** /robots.txt: Google indexa el sitio público, no el panel ni las páginas personales de cada cliente */
const SITIO = (process.env.SITIO_URL || 'https://iagro-360.com').replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/panel', '/alertas', '/chat', '/l/', '/radar/'] }],
    sitemap: `${SITIO}/sitemap.xml`,
    host: SITIO,
  };
}
