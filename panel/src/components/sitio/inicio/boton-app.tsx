'use client';

import { useEffect, useState } from 'react';
import s from './inicio.module.css';

/**
 * Botón de la app móvil: en Android, si la app ya está instalada la abre (intent con el paquete); si no,
 * Chrome va solo a Play Store. En los demás equipos, directo a Play Store.
 */
export function BotonApp({ play, paquete, texto = 'Google Play', clase, t }: {
  play: string; paquete: string; texto?: string; clase?: string; t: { disponible: string; buscala: string };
}) {
  const [href, setHref] = useState(play);
  useEffect(() => {
    if (paquete && /android/i.test(navigator.userAgent)) {
      setHref(`intent://#Intent;package=${paquete};S.browser_fallback_url=${encodeURIComponent(play)};end`);
    }
  }, [paquete, play]);
  return (
    <a className={clase ?? s.play} href={href} target={href.startsWith('intent:') ? undefined : '_blank'} rel="noopener">
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
        <path fill="#34A853" d="M3.6 1.8 13.3 12l-9.7 10.2c-.4-.2-.6-.6-.6-1.1V2.9c0-.5.2-.9.6-1.1z" />
        <path fill="#FBBC04" d="m16.6 15.3-3.3-3.3 3.3-3.3 3.8 2.2c1 .6 1 1.7 0 2.3z" />
        <path fill="#4285F4" d="M16.6 15.3 13.3 12l-9.7 10.2c.4.2.9.2 1.4-.1z" />
        <path fill="#EA4335" d="M16.6 8.7 5 2c-.5-.3-1-.3-1.4-.1L13.3 12z" />
      </svg>
      <span><small>{paquete ? t.disponible : t.buscala}</small>{texto}</span>
    </a>
  );
}
