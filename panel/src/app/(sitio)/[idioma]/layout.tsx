import { notFound } from 'next/navigation';
import { esIdioma, IDIOMAS } from '@/lib/i18n/idiomas';
import { Cabecera } from '@/components/sitio/cabecera';
import { Pie } from '@/components/sitio/pie';
import { IdiomaHtml } from '@/components/sitio/selector-idioma';

/**
 * Páginas del sitio en cada idioma. El español se ve sin prefijo (/contacto) y por dentro llega como /es/contacto
 * (lo reescribe src/middleware.ts); inglés y portugués van en /en/… y /pt/….
 */
export const dynamicParams = false;
export const generateStaticParams = () => IDIOMAS.map((idioma) => ({ idioma }));

export default async function IdiomaLayout({ children, params }: { children: React.ReactNode; params: Promise<{ idioma: string }> }) {
  const { idioma } = await params;
  if (!esIdioma(idioma)) notFound();
  return (
    <>
      <IdiomaHtml idioma={idioma} />
      <Cabecera idioma={idioma} />
      {children}
      <Pie idioma={idioma} />
    </>
  );
}
