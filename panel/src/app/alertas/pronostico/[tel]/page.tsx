import type { Metadata } from 'next';
import { Suspense } from 'react';
import { query, sql } from '@/lib/db';
import { firmaValida } from '@/lib/firma-tel';
import { pronosticoWa, type DiaPronostico } from '@/lib/pronostico-wa';
import { BOTONERA_PREDETERMINADA, enlaceWhatsapp, opcionesBotonera } from '@/lib/botonera-wa';
import s from './pronostico.module.css';

/**
 * Página del pronóstico (/alertas/pronostico/{teléfono}?k=firma): lo que abre tocar una notificación en el
 * modo "Página del pronóstico". Abrir una página propia no tiene la pregunta de Chrome, así que con un
 * toque el cliente ya ve el pronóstico de su lote. Los botones abren WhatsApp con el mensaje escrito (ahí sí
 * hay un toque dentro de la página, así que no pregunta). Cada día se despliega al tocarlo (sin JavaScript).
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'Tu pronóstico · IAGRO' },
  icons: { icon: '/img/app-192.png', apple: '/img/app-apple-180.png' },
  robots: { index: false, follow: false },
};

export const viewport = { themeColor: '#0b6e4f' };

const POR_DEFECTO = { lat: -17.7833, lon: -63.1821, lugar: 'Santa Cruz' };

type Props = { params: Promise<{ tel: string }>; searchParams: Promise<{ k?: string }> };
type Usuario = { nombre: string | null; zona: string | null; lat: string | null; lon: string | null };

const hora = () => new Intl.DateTimeFormat('es-BO', { timeZone: 'America/La_Paz', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
const grados = (n: number | null) => (n == null ? '–' : `${Math.round(n)}°`);
const mm = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toString().replace('.', ',');
const icono = (d: DiaPronostico) => (d.mm >= 1 ? '🌧️' : d.mm > 0 ? '🌦️' : (d.max ?? 0) >= 35 ? '🔥' : '☀️');
const estado = (d: DiaPronostico) => (d.mm >= 10 ? 'Lluvia fuerte' : d.mm >= 1 ? 'Lluvia' : d.mm > 0 ? 'Algunas gotas' : (d.max ?? 0) >= 35 ? 'Mucho calor' : 'Seco');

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
  const dominio = sitio.replace(/^https?:\/\//, '');
  const [u] = valido
    ? await query<Usuario>(sql`SELECT nombre, zona, latitud::text AS lat, longitud::text AS lon FROM bot_clima.usuarios WHERE telefono = ${tel} LIMIT 1`).catch(() => [])
    : [];
  const botones = opcionesBotonera(c?.botonera);

  return (
    <main className={s.pantalla}>
      <header className={s.barra}>
        <img src="/img/logo.png" alt="" width={42} height={42} className={s.avatar} />
        <div className={s.titulo}>
          <b>IAGRO <span className={s.oficial} aria-label="Canal oficial">✓</span></b>
          <span>Pronóstico de tu lote</span>
        </div>
        <span className={s.seguro} title={`Página segura de ${dominio}`}>
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5zm-1.2 14.2-3.5-3.5 1.4-1.4 2.1 2.1 4.7-4.7 1.4 1.4z" /></svg>
          Seguro
        </span>
      </header>

      <div className={s.desliza}>
        {valido ? (
          <Suspense fallback={<Cargando />}>
            <Pronostico u={u} />
          </Suspense>
        ) : (
          <section className={`${s.tarjeta} ${s.entra}`}>
            <p>Este enlace ya no es válido. Toca un botón y te enviamos tu pronóstico por WhatsApp. 👇</p>
          </section>
        )}

        <section className={`${s.consultas} ${s.entra}`} style={{ animationDelay: '.25s' }} aria-label="Consultar en WhatsApp">
          <h2>Pregúntale a IAGRO en WhatsApp</h2>
          <p>Toca una opción: se abre tu WhatsApp con el mensaje escrito. Solo toca enviar.</p>
          <nav className={s.botones}>
            {botones.map((b) => (
              <a key={b.texto} href={enlaceWhatsapp(numero, sitio, b.texto)}>
                <span>{b.etiqueta}</span>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="m9 6 6 6-6 6-1.4-1.4 4.6-4.6-4.6-4.6z" /></svg>
              </a>
            ))}
          </nav>
        </section>

        <footer className={s.confianza}>
          <p>🔒 Página oficial de IAGRO · <b>{dominio}</b></p>
          <p>No te pedimos claves ni datos de tu banco. Tus consultas son solo por WhatsApp con el número oficial de IAGRO.</p>
        </footer>
      </div>

      <div className={s.pie}>
        <a href={enlaceWhatsapp(numero, sitio, '')}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z" /></svg>
          Escribir a IAGRO en WhatsApp
        </a>
      </div>
    </main>
  );
}

function Cargando() {
  return (
    <section className={s.tarjeta} aria-busy="true" aria-label="Cargando tu pronóstico">
      <div className={s.esqueleto} style={{ width: '45%' }} />
      <div className={s.esqueleto} style={{ width: '70%', height: 48, marginTop: 14 }} />
      <div className={s.esqueleto} style={{ width: '90%', marginTop: 14 }} />
      <p className={s.escribiendo}>IAGRO está preparando tu pronóstico <i /><i /><i /></p>
    </section>
  );
}

/** El pronóstico (llega aparte: mientras, se ve la tarjeta cargando) */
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
      <section className={`${s.tarjeta} ${s.entra}`}>
        <p>⚠️ No pude traer el pronóstico en este momento. Toca <b>Ver pronóstico</b> abajo y te lo envío por WhatsApp.</p>
      </section>
    );
  }

  const hoy = dias[0];
  const proxima = dias.find((d) => d.mm >= 1);
  const ahora = p?.ahora;
  const maxMm = Math.max(5, ...dias.slice(0, 7).map((d) => d.mm));
  const fuentes = p?.fuentes?.length ?? 0;

  return (
    <>
      <section className={`${s.tarjeta} ${s.principal} ${s.entra}`}>
        <p className={s.saludo}>{nombre ? `Hola ${nombre} 👋` : 'Hola 👋'}</p>
        <div className={s.lugar}>
          <span>📍 {lugar}</span>
          {conLote && <a href={`https://maps.google.com/?q=${lat},${lon}`} target="_blank" rel="noopener">Ver mapa</a>}
        </div>
        <div className={s.ahora}>
          <span className={s.grande}>{grados(ahora?.temp ?? hoy.max)}</span>
          <div>
            <b>{ahora?.condicion ? ahora.condicion.replace(/^./, (x) => x.toUpperCase()) : estado(hoy)}</b>
            <span>Hoy {grados(hoy.min)} / {grados(hoy.max)} · 💨 {Math.round(ahora?.viento ?? hoy.viento)} km/h {ahora?.dir || hoy.dir}</span>
          </div>
        </div>
        <p className={s.actualizado}>Actualizado a las {hora()}{fuentes > 1 ? ` · promedio de ${fuentes} modelos` : ''}</p>
      </section>

      <section className={`${s.tarjeta} ${proxima ? s.alerta : s.calma} ${s.entra}`} style={{ animationDelay: '.08s' }}>
        {proxima ? (
          <>
            <p className={s.etiqueta}>🌧️ Próxima lluvia</p>
            <p className={s.cuando}>{proxima === hoy ? 'Hoy' : `${proxima.nombre} ${proxima.ddmm}`}{proxima.inicio ? `, desde las ${proxima.inicio}` : ''}</p>
            <div className={s.datos}>
              <span><b>{mm(proxima.mm)} mm</b>lluvia</span>
              {proxima.prob ? <span><b>{proxima.prob}%</b>probabilidad</span> : null}
              {proxima.tramo ? <span><b>{proxima.tramo.replace(/^./, (x) => x.toUpperCase())}</b>más fuerte</span> : null}
            </div>
            {proxima.prob ? <div className={s.barraProb}><i style={{ width: `${Math.min(100, proxima.prob)}%` }} /></div> : null}
          </>
        ) : (
          <>
            <p className={s.etiqueta}>☀️ Sin lluvias importantes</p>
            <p className={s.cuando}>Días secos por delante</p>
            <p className={s.nota}>Te avisamos por aquí apenas cambie el tiempo.</p>
          </>
        )}
      </section>

      <section className={`${s.tarjeta} ${s.entra}`} style={{ animationDelay: '.16s' }}>
        <p className={s.etiqueta}>📅 Próximos días <small>Toca un día para ver más</small></p>
        <ul className={s.dias}>
          {dias.slice(0, 7).map((d, i) => (
            <li key={d.fecha}>
              <details>
                <summary>
                  <span className={s.dia}>{i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : d.nombre}<small>{d.ddmm}</small></span>
                  <span className={s.ico}>{icono(d)}</span>
                  <span className={s.lluvia}>
                    <i style={{ width: `${d.mm > 0 ? Math.max(6, (d.mm / maxMm) * 100) : 0}%` }} />
                    <small>{d.mm > 0 ? `${mm(d.mm)} mm` : 'seco'}</small>
                  </span>
                  <span className={s.temp}>{grados(d.min)}<b>{grados(d.max)}</b></span>
                </summary>
                <div className={s.detalle}>
                  <span>{estado(d)}</span>
                  {d.inicio && <span>🕒 Desde las {d.inicio}</span>}
                  {d.prob ? <span>🎯 {d.prob}% de probabilidad</span> : null}
                  <span>💨 {Math.round(d.viento)} km/h {d.dir}{d.rafaga ? ` · ráfagas ${Math.round(d.rafaga)}` : ''}</span>
                  {d.viento >= 20 || (d.rafaga ?? 0) >= 60 ? <span>⚠️ No conviene fumigar</span> : d.mm < 1 ? <span>✅ Buen día para aplicar, temprano</span> : null}
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
