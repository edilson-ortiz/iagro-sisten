import type { Metadata } from 'next';
import { Suspense } from 'react';
import { query, sql } from '@/lib/db';
import { firmaValida } from '@/lib/chat-web';
import { pronosticoWa, type DiaPronostico } from '@/lib/pronostico-wa';
import { BOTONERA_PREDETERMINADA, enlaceWhatsapp, opcionesBotonera } from '@/lib/botonera-wa';
import s from './pronostico.module.css';

/**
 * Página del pronóstico (/alertas/pronostico/{teléfono}?k=firma): lo que abre tocar una notificación en el
 * modo "Página del pronóstico". Abrir una página propia no tiene la pregunta de Chrome, así que con un
 * toque el cliente ya ve el pronóstico de su lote, con forma de chat de WhatsApp. Los botones de abajo
 * abren WhatsApp con el mensaje escrito (ahí sí hay un toque dentro de la página, así que no pregunta).
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'Tu pronóstico · IAGRO' },
  icons: { icon: '/img/app-192.png', apple: '/img/app-apple-180.png' },
  robots: { index: false, follow: false },
};

export const viewport = { themeColor: '#008069' };

const POR_DEFECTO = { lat: -17.7833, lon: -63.1821, lugar: 'Santa Cruz' };

type Props = { params: Promise<{ tel: string }>; searchParams: Promise<{ k?: string }> };
type Usuario = { nombre: string | null; zona: string | null; lat: string | null; lon: string | null };

const hora = () => new Intl.DateTimeFormat('es-BO', { timeZone: 'America/La_Paz', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
const grados = (n: number | null) => (n == null ? '–' : `${Math.round(n)}°`);
const mm = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toString().replace('.', ',');
const icono = (d: DiaPronostico) => (d.mm >= 1 ? '🌧️' : d.mm > 0 ? '🌦️' : '☀️');

export default async function PronosticoPage({ params, searchParams }: Props) {
  const { tel } = await params;
  const { k } = await searchParams;
  const valido = firmaValida(tel, k);

  const [c] = await query<{ numero: string; sitio: string; botonera: string }>(sql`
    SELECT bot_clima.cfg_texto('whatsapp_numero', '59176783965') AS numero,
           bot_clima.cfg_texto('sitio_url', '') AS sitio,
           bot_clima.cfg_texto('notif_botonera', ${BOTONERA_PREDETERMINADA}) AS botonera`).catch(() => []);
  const numero = (c?.numero ?? '59176783965').replace(/\D/g, '');
  const sitio = (c?.sitio || 'https://iagro-360.com').replace(/\/+$/, '');
  const [u] = valido
    ? await query<Usuario>(sql`SELECT nombre, zona, latitud::text AS lat, longitud::text AS lon FROM bot_clima.usuarios WHERE telefono = ${tel} LIMIT 1`).catch(() => [])
    : [];
  const botones = opcionesBotonera(c?.botonera);

  return (
    <main className={s.pantalla}>
      <header className={s.barra}>
        <img src="/img/logo.png" alt="" width={40} height={40} className={s.avatar} />
        <div>
          <b>IAGRO</b>
          <span>Pronóstico de tu lote</span>
        </div>
      </header>

      <section className={s.chat}>
        <span className={s.fecha}>HOY</span>
        {valido ? (
          <Suspense fallback={<div className={`${s.globo} ${s.escribiendo}`}><i /><i /><i /></div>}>
            <Pronostico u={u} />
          </Suspense>
        ) : (
          <div className={s.globo}>
            <p>Este enlace ya no es válido. Toca un botón y te enviamos tu pronóstico por WhatsApp. 👇</p>
            <time>{hora()}</time>
          </div>
        )}

        <nav className={s.botones} aria-label="Consultar en WhatsApp">
          {botones.map((b) => (
            <a key={b.texto} href={enlaceWhatsapp(numero, sitio, b.texto)}>{b.etiqueta}</a>
          ))}
        </nav>
      </section>

      <footer className={s.pie}>
        <a href={enlaceWhatsapp(numero, sitio, '')}>
          <span>Escribir a IAGRO en WhatsApp</span>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M2 21 23 12 2 3v7l15 2-15 2z" /></svg>
        </a>
      </footer>
    </main>
  );
}

/** El mensaje con el pronóstico (llega aparte: mientras, se ve "escribiendo…") */
async function Pronostico({ u }: { u?: Usuario }) {
  const conLote = u?.lat != null && u?.lon != null;
  const lat = conLote ? Number(u!.lat) : POR_DEFECTO.lat;
  const lon = conLote ? Number(u!.lon) : POR_DEFECTO.lon;
  const lugar = u?.zona || (conLote ? 'Tu lote' : POR_DEFECTO.lugar);
  const nombre = (u?.nombre ?? '').trim().split(/\s+/)[0];

  let p: Awaited<ReturnType<typeof pronosticoWa>> | null = null;
  try { p = await pronosticoWa(lat, lon); } catch { p = null; }
  const dias = p?.dias ?? [];

  if (!dias.length) {
    return (
      <div className={s.globo}>
        <p>⚠️ No pude traer el pronóstico en este momento. Toca <b>Ver pronóstico</b> y te lo envío por WhatsApp.</p>
        <time>{hora()}</time>
      </div>
    );
  }

  const hoy = dias[0];
  const proxima = dias.find((d) => d.mm >= 1);
  const ahora = p?.ahora;

  return (
    <article className={s.globo}>
      {nombre && <p>¡Hola {nombre}! 👋</p>}
      <p className={s.lugar}>
        📍 <b>{lugar}</b>
        {conLote && <a href={`https://maps.google.com/?q=${lat},${lon}`} target="_blank" rel="noopener">ver en el mapa</a>}
      </p>

      {ahora?.temp != null && (
        <p>
          🌡️ <b>Ahora {grados(ahora.temp)}</b>{ahora.condicion ? ` · ${ahora.condicion}` : ''}
          {ahora.viento != null ? ` · 💨 ${Math.round(ahora.viento)} km/h ${ahora.dir}` : ''}
        </p>
      )}

      <p>
        <b>{hoy.parcial ?? `Hoy ${hoy.nombre} ${hoy.ddmm}`}</b><br />
        {icono(hoy)} {grados(hoy.min)} / {grados(hoy.max)} · 💨 {Math.round(hoy.viento)} km/h {hoy.dir}
        {hoy.mm > 0 ? ` · 💧 ${mm(hoy.mm)} mm` : ''}
      </p>

      <p className={proxima ? s.lluvia : s.seco}>
        {proxima ? (
          <>
            🌧️ <b>Próxima lluvia: {proxima === hoy ? 'hoy' : `${proxima.nombre} ${proxima.ddmm}`}</b>
            {proxima.inicio ? ` desde las ${proxima.inicio}` : ''}<br />
            Unos {mm(proxima.mm)} mm{proxima.prob ? ` · probabilidad ${proxima.prob}%` : ''}
          </>
        ) : (
          <>☀️ <b>Sin lluvias importantes</b> en los próximos días</>
        )}
      </p>

      <p><b>📅 Próximos días</b></p>
      <table className={s.dias}>
        <tbody>
          {dias.slice(1, 7).map((d) => (
            <tr key={d.fecha}>
              <td>{d.corto} {d.ddmm}</td>
              <td>{icono(d)}</td>
              <td>{grados(d.min)}–{grados(d.max)}</td>
              <td>{d.mm > 0 ? `💧 ${mm(d.mm)} mm` : `💨 ${Math.round(d.viento)}`}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className={s.firma}>📡 IAGRO · Monitoreo climático</p>
      <time>{hora()}</time>
    </article>
  );
}
