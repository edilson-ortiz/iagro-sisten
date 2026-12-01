import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { query, sql } from '@/lib/db';
import { interRadar as inter, monoRadar as mono, zillaRadar as zilla } from '@/fuentes/fuentes';
import s from './radar.module.css';

export const dynamic = 'force-dynamic';

type Campo = { nombre: string | null; lat: number | null; lon: number | null };

/**
 * Campo del cliente (bot_clima.usuarios: la misma ficha que edita el panel y que usan el bot y las alertas).
 * /radar/santa-cruz: radar general, para el botón "Ver radar" del bot de WhatsApp a quien aún no envió su ubicación.
 */
const campo = cache(async (id: string): Promise<Campo | null> => {
  if (id === 'santa-cruz') return { nombre: 'Santa Cruz de la Sierra', lat: -17.7833, lon: -63.1821 };
  if (!/^\d{1,12}$/.test(id)) return null;
  const [c] = await query<Campo>(sql`
    SELECT nombre, latitud AS lat, longitud AS lon FROM bot_clima.usuarios WHERE id = ${Number(id)}`);
  return c ?? null;
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await campo((await params).id);
  return {
    title: { absolute: c ? `${c.nombre ?? 'Mi campo'} · Radar de lluvia iAgro` : 'Radar no encontrado · iAgro' },
    icons: { icon: '/img/logo.png' },
    robots: { index: false, follow: false },
  };
}

export const viewport = { themeColor: '#0f3d2e', maximumScale: 1, userScalable: false };

export default async function RadarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await campo(id);
  if (!c) notFound();

  const nombre = c.nombre?.trim() || `Radar ${id}`;
  const conUbicacion = Number.isFinite(c.lat) && Number.isFinite(c.lon) && c.lat !== null && c.lon !== null;
  // Capa "radar" por defecto (en el mapa se puede cambiar a lluvia, viento…); zoom de región alrededor del campo
  const mapa = conUbicacion
    ? `https://embed.ventusky.com/?p=${c.lat};${c.lon};7&l=radar&w=soft&pin=${c.lat};${c.lon};dot;${encodeURIComponent(nombre)}`
    : null;

  return (
    <div className={`${s.app} ${zilla.variable} ${inter.variable} ${mono.variable}`}>
      <header className={s.cabecera}>
        <div className={s.logo}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/app-192.png" alt="IAGRO 360" />
        </div>
        <div className={s.textos}>
          <div className={s.marca}>IAGRO 360 · Radar de lluvia</div>
          <h1 className={s.nombre}>{nombre}</h1>
          <div className={s.chips}>
            <span className={s.enVivo}><i />En vivo</span>
            {conUbicacion && <span className={s.coords}>{c.lat!.toFixed(4)}, {c.lon!.toFixed(4)}</span>}
          </div>
        </div>
      </header>

      <main className={s.mapa}>
        <div className={s.cargando}>
          {mapa ? <><span className={s.giro} />Cargando radar…</> : 'Este campo no tiene ubicación registrada'}
        </div>
        {mapa && (
          <>
            <iframe className={s.frame} src={mapa} sandbox="allow-scripts allow-same-origin" allowFullScreen title={`Radar de lluvia de ${nombre}`} />
            {/* El logo de Ventusky se ve, pero tocarlo no saca al cliente del radar (el enlace está en el pie) */}
            <div className={s.escudo} aria-hidden="true" />
          </>
        )}
      </main>

      <footer className={s.pie}>
        <span>Radar en tiempo real · IAGRO 360</span>
        <a href="https://www.ventusky.com" target="_blank" rel="noopener noreferrer">Datos: Ventusky.com</a>
      </footer>
    </div>
  );
}
