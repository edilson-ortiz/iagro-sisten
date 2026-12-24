import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_IDIOMA, esIdioma, idiomaDelNavegador, POR_DEFECTO, rutaEn, separarRuta, type Idioma } from '@/lib/i18n/idiomas';

/**
 * Idioma del sitio público (solo corre en sus páginas: ver `config.matcher`).
 * - /en/… y /pt/… se sirven tal cual; el español va sin prefijo y por dentro se sirve desde /es/….
 * - La primera visita sin prefijo va al idioma del navegador (inglés o portugués); después manda la cookie.
 * - El selector de español enlaza a "/…?idioma=es" para poder volver al español aunque el navegador diga otra cosa.
 * - Los buscadores (sin Accept-Language) ven siempre el español en "/".
 */
const UN_ANIO = 60 * 60 * 24 * 365;

function conCookie(res: NextResponse, idioma: Idioma) {
  res.cookies.set(COOKIE_IDIOMA, idioma, { path: '/', maxAge: UN_ANIO, sameSite: 'lax' });
  return res;
}

export function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const { idioma, ruta } = separarRuta(url.pathname);
  const conPrefijo = /^\/(es|en|pt)(\/|$)/.test(url.pathname);

  // /es/… no se usa hacia afuera: el español vive sin prefijo
  if (conPrefijo && idioma === 'es') {
    const destino = url.clone();
    destino.pathname = ruta;
    return conCookie(NextResponse.redirect(destino), 'es');
  }

  // /en/… o /pt/…: se sirve y se recuerda
  if (conPrefijo) return conCookie(NextResponse.next(), idioma);

  // Elección explícita desde el selector: "/contacto?idioma=en"
  const pedido = url.searchParams.get('idioma');
  if (esIdioma(pedido)) {
    const destino = url.clone();
    destino.searchParams.delete('idioma');
    destino.pathname = rutaEn(pedido, ruta);
    return conCookie(NextResponse.redirect(destino), pedido);
  }

  // Sin prefijo: cookie o, la primera vez, el idioma del navegador
  const cookie = req.cookies.get(COOKIE_IDIOMA)?.value;
  const preferido = esIdioma(cookie) ? cookie : idiomaDelNavegador(req.headers.get('accept-language'));
  if (preferido && preferido !== POR_DEFECTO) {
    const destino = url.clone();
    destino.pathname = rutaEn(preferido, ruta);
    return conCookie(NextResponse.redirect(destino), preferido);
  }

  const destino = url.clone();
  destino.pathname = ruta === '/' ? '/es' : `/es${ruta}`;
  const res = NextResponse.rewrite(destino);
  return esIdioma(cookie) ? res : conCookie(res, 'es');
}

export const config = {
  matcher: ['/', '/contacto', '/privacidad', '/terminos', '/radar', '/es', '/es/:path*', '/en', '/en/:path*', '/pt', '/pt/:path*'],
};
