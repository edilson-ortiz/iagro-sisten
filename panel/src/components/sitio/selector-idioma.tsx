'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { IDIOMAS, NOMBRE_IDIOMA, rutaEn, separarRuta, type Idioma } from '@/lib/i18n/idiomas';

/**
 * ES · EN · PT en la cabecera: lleva a la misma página en el otro idioma. El español va con "?idioma=es"
 * para que el middleware lo recuerde aunque el navegador esté en otro idioma.
 */
export function SelectorIdioma({ idioma, etiqueta }: { idioma: Idioma; etiqueta: string }) {
  const { ruta } = separarRuta(usePathname() || '/');
  return (
    <nav className="lang-switch" aria-label={etiqueta}>
      {IDIOMAS.map((i) => (
        <a
          key={i}
          href={i === 'es' ? `${ruta}?idioma=es` : rutaEn(i, ruta)}
          hrefLang={i}
          lang={i}
          aria-current={i === idioma ? 'true' : undefined}
          title={NOMBRE_IDIOMA[i]}
        >
          {i.toUpperCase()}
        </a>
      ))}
    </nav>
  );
}

/** El <html lang> es del layout raíz (compartido con el panel): se ajusta aquí al idioma de la página */
export function IdiomaHtml({ idioma }: { idioma: Idioma }) {
  useEffect(() => { document.documentElement.lang = idioma; }, [idioma]);
  return null;
}
