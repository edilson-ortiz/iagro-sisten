import type { Metadata } from 'next';
import './sitio.css';

export const metadata: Metadata = {
  // Para que canonical y hreflang salgan con el dominio completo en todas las páginas
  metadataBase: new URL((process.env.SITIO_URL || 'https://iagro-360.com').replace(/\/+$/, '')),
  icons: { icon: '/img/logo.png' },
};

/** Sitio público iagro-360.com (español, inglés y portugués: ver [idioma]/layout.tsx y src/middleware.ts) */
export default function SitioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
