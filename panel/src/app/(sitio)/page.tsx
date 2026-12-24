import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AgenteDemo } from '@/components/sitio/inicio/agente-demo';
import { BotonApp } from '@/components/sitio/inicio/boton-app';
import { Pluviometros } from '@/components/sitio/inicio/pluviometros';
import { RedNodos } from '@/components/sitio/inicio/red-nodos';
import { Campo } from '@/components/sitio/inicio/campo';
import { Cultivos } from '@/components/sitio/inicio/cultivos';
import { CULTIVOS } from '@/lib/sitio-cultivos';
import { Contador, IaCircuito, type NodoIa } from '@/components/sitio/inicio/ia-circuito';
import s from '@/components/sitio/inicio/inicio.module.css';
import { confSitio, enlaceWa, planesSitio, pronosticoSantaCruz, redPluviometros, SITIO_POR_DEFECTO } from '@/lib/sitio-inicio';

/**
 * Portada del sitio público (iagro-360.com): pluviómetros en tiempo real (por ahora de ejemplo), pronóstico real
 * de Santa Cruz, demo del agente de WhatsApp, la app en Play Store, planes y preguntas frecuentes.
 * Pensada para Google: textos con lo que busca el productor, datos estructurados (JSON-LD) y sitemap.
 */
export const dynamic = 'force-dynamic';

const TITULO = 'IAGRO · Pronóstico de lluvia y pluviómetros en tiempo real en Santa Cruz, Bolivia';
const DESCRIPCION = 'Inteligencia artificial para la agricultura: pronóstico de lluvia para tu lote, pluviómetros digitales en tiempo real, radar y alertas por WhatsApp para productores de Santa Cruz, Bolivia. App IAGRO en Google Play. Prueba gratis.';

export const metadata: Metadata = {
  metadataBase: new URL(SITIO_POR_DEFECTO),
  title: { absolute: TITULO },
  description: DESCRIPCION,
  keywords: ['pronóstico de lluvia Santa Cruz', 'pluviómetro digital Bolivia', 'clima agrícola Santa Cruz', 'radar de lluvia Bolivia',
    'alertas de lluvia WhatsApp', 'estación meteorológica agrícola', 'pronóstico del tiempo para el agro', 'lluvia Cuatro Cañadas', 'lluvia San Julián', 'inteligencia artificial agricultura Bolivia', 'IA para el agro', 'agente de IA WhatsApp', 'IAGRO'],
  alternates: { canonical: '/' },
  openGraph: { type: 'website', locale: 'es_BO', url: '/', siteName: 'IAGRO', title: TITULO, description: DESCRIPCION },
  twitter: { card: 'summary_large_image', title: TITULO, description: DESCRIPCION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
  icons: { icon: '/img/logo.png', apple: '/img/app-apple-180.png' },
};

const PREGUNTAS = [
  { p: '¿Cómo recibo el pronóstico de lluvia de mi lote?', r: 'Escríbele al agente de IAGRO por WhatsApp y envíale la ubicación de tu lote con 📎. Desde ahí te responde con el pronóstico de ese punto: hoy, mañana, la semana y a qué hora llueve.' },
  { p: '¿Qué es un pluviómetro digital y para qué me sirve?', r: 'Es un equipo que mide cada milímetro de lluvia en tu campo y lo envía solo, en tiempo real. Ves cuánto llovió hoy, en el mes y en la campaña, sin ir a revisar el pluviómetro.' },
  { p: '¿Tiene costo?', r: 'Tienes una prueba gratis. Después eliges un plan mensual, trimestral, semestral o anual, y pagas con QR desde la app de tu banco.' },
  { p: '¿Funciona en mi zona?', r: 'Sí, en todo Santa Cruz y en el resto de Bolivia: el pronóstico se calcula para el punto exacto de tu lote. Los pluviómetros se instalan en las zonas productivas.' },
  { p: '¿Necesito instalar algo?', r: 'No. El agente funciona en el WhatsApp que ya tienes. Si quieres ver tus pluviómetros, históricos y el radar, descarga la app IAGRO de Google Play.' },
  { p: '¿Qué tan confiable es el pronóstico?', r: 'Promediamos varios modelos meteorológicos y lo cruzamos con la lluvia que miden nuestros pluviómetros, para darte el dato más probable de tu lote.' },
];

const wa = (svg = 20) => (
  <svg viewBox="0 0 24 24" width={svg} height={svg} aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z" /></svg>
);

const bs = (n: number) => `Bs ${n.toLocaleString('es-BO', { maximumFractionDigits: 2 })}`;

export default async function Pagina() {
  const [c, planes, red] = await Promise.all([confSitio(), planesSitio(), redPluviometros()]);
  const masLluvia = [...red.estaciones].sort((a, b) => b.hoyMm - a.hoyMm)[0];
  const enLinea = red.estaciones.filter((e) => e.enLinea).length;
  const desdeMes = planes.length ? Math.round(Math.min(...planes.map((p) => p.por_mes ?? (p.monto * 30) / Math.max(p.dias, 1)))) : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization', '@id': `${c.sitio}/#empresa`, name: 'IAGRO', alternateName: 'Iagro 360', url: c.sitio,
        logo: `${c.sitio}/img/logo.png`, areaServed: 'Bolivia',
        contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: `+${c.whatsapp}`, availableLanguage: 'es' },
      },
      {
        '@type': 'LocalBusiness', '@id': `${c.sitio}/#negocio`, name: 'IAGRO', image: `${c.sitio}/img/logo.png`, url: c.sitio,
        telephone: `+${c.whatsapp}`, priceRange: 'Bs',
        address: { '@type': 'PostalAddress', addressLocality: 'Santa Cruz de la Sierra', addressRegion: 'Santa Cruz', addressCountry: 'BO' },
        geo: { '@type': 'GeoCoordinates', latitude: -17.7833, longitude: -63.1821 },
        description: DESCRIPCION,
      },
      {
        '@type': 'MobileApplication', name: 'IAGRO', operatingSystem: 'Android', applicationCategory: 'WeatherApplication',
        downloadUrl: c.playStore, offers: { '@type': 'Offer', price: '0', priceCurrency: 'BOB' }, publisher: { '@id': `${c.sitio}/#empresa` },
      },
      { '@type': 'WebSite', '@id': `${c.sitio}/#sitio`, url: c.sitio, name: 'IAGRO', inLanguage: 'es-BO', publisher: { '@id': `${c.sitio}/#empresa` } },
      {
        '@type': 'FAQPage',
        mainEntity: PREGUNTAS.map((x) => ({ '@type': 'Question', name: x.p, acceptedAnswer: { '@type': 'Answer', text: x.r } })),
      },
    ],
  };

  return (
    <div className={s.inicio}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      {/* ---------- Portada ---------- */}
      <section className={s.hero}>
        <RedNodos />
        <Campo />
        <div className={s.lluviaFondo} aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.37) % 3}s`, animationDuration: `${1.2 + (i % 5) * 0.25}s` }} />)}</div>
        <div className={s.contenedor}>
          <div className={s.heroTexto}>
            <span className={s.chip}><i /> Inteligencia artificial + datos del campo · Santa Cruz, Bolivia</span>
            <h1>El pronóstico de lluvia <em>de tu lote</em>, en tu WhatsApp</h1>
            <p>Inteligencia artificial para la agricultura: pluviómetros digitales que miden cada milímetro, pronóstico para el punto exacto de tu campo y alertas antes de que llueva. Pregúntale al agente de IAGRO como a un amigo.</p>
            <div className={s.acciones}>
              <a className={`${s.btn} ${s.btnWa}`} href={enlaceWa(c.whatsapp, 'Hola, quiero el pronóstico de mi lote')} target="_blank" rel="noopener">{wa()} Hablar con el agente</a>
              <BotonApp play={c.playStore} paquete={c.appPaquete} />
            </div>
            <ul className={s.confianza}>
              <li>✓ {c.pruebaDias} días gratis</li>
              <li>✓ Sin instalar nada</li>
              <li>✓ Pago con QR</li>
            </ul>
          </div>

          <div className={s.heroTarjeta} aria-label="Pluviómetro en vivo">
            <div className={s.tarjetaCabeza}><span className={s.vivo}><i /> EN VIVO</span><span>{masLluvia?.nombre}</span></div>
            <div className={s.medidor}>
              <div className={s.tubo}><span style={{ height: `${Math.min(100, (masLluvia?.hoyMm ?? 0) * 3)}%` }} /></div>
              <div>
                <b className={s.medidorValor}>{(masLluvia?.hoyMm ?? 0).toLocaleString('es-BO')}<small> mm</small></b>
                <span>lluvia de hoy</span>
              </div>
            </div>
            <div className={s.miniDatos}>
              <span><b>{masLluvia?.humedad}%</b>humedad</span>
              <span><b>{masLluvia?.temperatura}°</b>temperatura</span>
              <span><b>{enLinea}/{red.estaciones.length}</b>en línea</span>
            </div>
            <a href="#pluviometros" className={s.verMas}>Ver la red de pluviómetros →</a>
          </div>
        </div>
      </section>

      {/* ---------- Lo que hacemos ---------- */}
      <section className={s.franja}>
        <div className={`${s.contenedor} ${s.pilares}`}>
          <div><span>💧</span><b>Pluviómetros digitales</b><p>Cada milímetro de lluvia de tu campo, sin ir a revisar.</p></div>
          <div><span>🌦️</span><b>Pronóstico de tu lote</b><p>Varios modelos promediados para el punto exacto.</p></div>
          <div><span>💬</span><b>Agente de WhatsApp</b><p>Pregunta «¿llueve mañana?» y te responde al instante.</p></div>
          <div><span>🔔</span><b>Alertas a tiempo</b><p>Lluvia, calor, helada y viento antes de que pasen.</p></div>
        </div>
      </section>

      {/* ---------- IA en todo IAGRO ---------- */}
      <section id="ia" className={`${s.seccion} ${s.seccionIa}`}>
        <div className={s.contenedor}>
          <header className={s.cabeza}>
            <span className={s.etiqueta}>Inteligencia artificial</span>
            <h2>La <span className={s.textoIa}>IA de IAGRO</span> trabaja en todo, para tu campo</h2>
            <p>Del pluviómetro al pronóstico, del agente de WhatsApp a la app: toca cada parte y mira cómo te ayuda.</p>
          </header>
          <IaCircuito nodos={nodosIa(c.whatsapp)} />
          <div className={s.iaCifras}>
            <div><b><Contador valor={24} />/7</b><span>el agente responde</span></div>
            <div><b><Contador valor={7} /></b><span>días de pronóstico para tu lote</span></div>
            <div><b><Contador valor={30} /> min</b><span>y el pronóstico se actualiza</span></div>
            <div><b><Contador valor={6} /></b><span>cultivos con consejos por etapa</span></div>
          </div>
        </div>
      </section>

      {/* ---------- Pluviómetros ---------- */}
      <section id="pluviometros" className={s.seccion}>
        <div className={s.contenedor}>
          <header className={s.cabeza}>
            <span className={s.etiqueta}>Red de pluviómetros</span>
            <h2>Lluvia medida en el campo, en tiempo real</h2>
            <p>Toca una estación del mapa y mira cuánto llovió en las últimas 24 horas, el mes o toda la campaña.</p>
            {red.ejemplo && <span className={s.ejemplo}>Datos de ejemplo · pronto con las lecturas reales de la red</span>}
          </header>
          <Pluviometros red={red} />
        </div>
      </section>

      {/* ---------- Pronóstico real de Santa Cruz ---------- */}
      <section id="pronostico" className={`${s.seccion} ${s.seccionClara}`}>
        <div className={s.contenedor}>
          <header className={s.cabeza}>
            <span className={s.etiqueta}>Pronóstico</span>
            <h2>Lluvia en Santa Cruz los próximos 7 días</h2>
            <p>Este es el general de la ciudad. El de tu lote te lo da el agente de WhatsApp con tu ubicación.</p>
          </header>
          <Suspense fallback={<div className={s.semana}>{Array.from({ length: 7 }, (_, i) => <div key={i} className={`${s.diaTarjeta} ${s.cargando}`} />)}</div>}>
            <Semana whatsapp={c.whatsapp} />
          </Suspense>
        </div>
      </section>

      {/* ---------- Cultivos ---------- */}
      <section id="cultivos" className={s.seccion}>
        <div className={s.contenedor}>
          <header className={s.cabeza}>
            <span className={s.etiqueta}>Para tu cultivo</span>
            <h2>El clima que importa en cada etapa de tu cultivo</h2>
            <p>Soya, maíz, trigo, girasol, caña o arroz: elige tu cultivo, mueve los días desde la siembra y mira qué vigilar del clima y de qué te avisa IAGRO.</p>
          </header>
          <Cultivos cultivos={CULTIVOS} whatsapp={c.whatsapp} />
        </div>
      </section>

      {/* ---------- Agente de WhatsApp ---------- */}
      <section id="agente" className={`${s.seccion} ${s.seccionOscura}`}>
        <div className={`${s.contenedor} ${s.dosColumnas}`}>
          <div>
            <span className={s.etiqueta}>Agente de WhatsApp</span>
            <h2>Pregunta como hablas. Te responde en segundos.</h2>
            <p className={s.suave}>«¿Llueve mañana?», «lluvia para Montero», «¿a qué hora llueve?». El agente de IAGRO entiende tu forma de escribir y te responde con el pronóstico de tu lote, con imagen, radar y botones.</p>
            <ul className={s.lista}>
              <li>📍 Pronóstico del punto exacto de tu lote</li>
              <li>📡 Radar de lluvia en vivo, centrado en tu campo</li>
              <li>🔔 Alertas antes de la lluvia, el calor y la helada</li>
              <li>💳 Pagas tu plan con QR, en el mismo chat</li>
            </ul>
            <a className={`${s.btn} ${s.btnWa}`} href={enlaceWa(c.whatsapp, 'Hola')} target="_blank" rel="noopener">{wa()} Escribir al agente</a>
          </div>
          <AgenteDemo whatsapp={c.whatsapp} />
        </div>
      </section>

      {/* ---------- App ---------- */}
      <section id="app" className={s.seccion}>
        <div className={`${s.contenedor} ${s.dosColumnas}`}>
          <div className={s.celular} aria-hidden="true">
            <div className={s.celularPantalla}>
              <p className={s.celularTitulo}>IAGRO <span>EN VIVO</span></p>
              <div className={s.celularDato}><span>Lluvia hoy · {masLluvia?.nombre}</span><b>{(masLluvia?.hoyMm ?? 0).toLocaleString('es-BO')} mm</b></div>
              <div className={s.celularBarras}>{(masLluvia?.dias ?? []).slice(-14).map((d, i) => <i key={i} style={{ height: `${Math.max(4, Math.min(100, d.mm * 2.2))}%` }} />)}</div>
              <div className={s.celularDato}><span>Campaña</span><b>{masLluvia?.campana.reduce((a, b) => a + b.mm, 0)} mm</b></div>
              <div className={s.celularAlerta}>🔔 Lluvia en tu lote el jueves 16:00</div>
            </div>
          </div>
          <div>
            <span className={s.etiqueta}>App IAGRO</span>
            <h2>Tus pluviómetros, el radar y tu historial en el bolsillo</h2>
            <p className={s.suave}>Mira la lluvia de tus estaciones en tiempo real, compara campañas, recibe las alertas y consulta el radar desde la app IAGRO para Android.</p>
            <ul className={s.lista}>
              <li>📊 Historial de lluvia por día, mes y campaña</li>
              <li>🗺️ Mapa con todas tus estaciones</li>
              <li>🔔 Notificaciones con sonido antes de la lluvia</li>
            </ul>
            <div className={s.acciones}>
              <BotonApp play={c.playStore} paquete={c.appPaquete} />
              {c.appPaquete && <BotonApp play={c.playStore} paquete={c.appPaquete} texto="Abrir la app" clase={`${s.btn} ${s.btnBorde}`} />}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Planes ---------- */}
      {planes.length > 0 && (
        <section id="planes" className={`${s.seccion} ${s.seccionClara}`}>
          <div className={s.contenedor}>
            <header className={s.cabeza}>
              <span className={s.etiqueta}>Planes</span>
              <h2>Empieza gratis.{desdeMes ? ` Después, desde ${bs(desdeMes)} al mes.` : ''}</h2>
              <p>{c.pruebaDias} días de prueba gratis. Después eliges tu plan y pagas con QR desde la app de tu banco.</p>
            </header>
            <div className={s.planes}>
              {[...planes].sort((a, b) => a.dias - b.dias).map((p) => (
                <article key={p.id} className={`${s.plan} ${p.destacado ? s.planDestacado : ''}`}>
                  {p.destacado && <span className={s.planSello}>⭐ El más elegido</span>}
                  <h3>{p.nombre}</h3>
                  <p className={s.precio}>{bs(p.monto)}</p>
                  <p className={s.porMes}>{p.por_mes ? `${bs(p.por_mes)} al mes` : `${p.dias} días`}</p>
                  <ul>
                    <li>✓ Pronóstico de tu lote</li>
                    <li>✓ Radar y alertas</li>
                    <li>✓ Agente de WhatsApp</li>
                  </ul>
                  <a className={`${s.btn} ${p.destacado ? s.btnWa : s.btnBorde}`} href={enlaceWa(c.whatsapp, `Quiero el plan ${p.nombre}`)} target="_blank" rel="noopener">Elegir {p.nombre}</a>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Cómo funciona ---------- */}
      <section id="como-funciona" className={s.seccion}>
        <div className={s.contenedor}>
          <header className={s.cabeza}>
            <span className={s.etiqueta}>Cómo funciona</span>
            <h2>En 3 pasos tienes el clima de tu lote</h2>
          </header>
          <ol className={s.pasos}>
            <li><b>1</b><h3>Escribe al agente</h3><p>Un «hola» al WhatsApp de IAGRO. Sin descargar nada.</p></li>
            <li><b>2</b><h3>Envía tu ubicación</h3><p>Con 📎 → Ubicación, el punto de tu lote. Queda guardado.</p></li>
            <li><b>3</b><h3>Pregunta cuando quieras</h3><p>Pronóstico, radar y alertas de tu lote, todos los días.</p></li>
          </ol>
        </div>
      </section>

      {/* ---------- Preguntas frecuentes ---------- */}
      <section id="preguntas" className={`${s.seccion} ${s.seccionClara}`}>
        <div className={`${s.contenedor} ${s.angosto}`}>
          <header className={s.cabeza}>
            <span className={s.etiqueta}>Preguntas frecuentes</span>
            <h2>Lo que más nos preguntan los productores</h2>
          </header>
          <div className={s.faq}>
            {PREGUNTAS.map((x) => (
              <details key={x.p}>
                <summary>{x.p}</summary>
                <p>{x.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Llamado final ---------- */}
      <section className={s.final}>
        <div className={s.contenedor}>
          <h2>¿Llueve mañana en tu lote?</h2>
          <p>Pregúntale ahora al agente de IAGRO. Es gratis para empezar.</p>
          <div className={s.acciones}>
            <a className={`${s.btn} ${s.btnWa}`} href={enlaceWa(c.whatsapp, '¿Llueve mañana?')} target="_blank" rel="noopener">{wa()} ¿Llueve mañana?</a>
            <BotonApp play={c.playStore} paquete={c.appPaquete} />
          </div>
        </div>
      </section>

      <a className={s.flotante} href={enlaceWa(c.whatsapp, 'Hola')} target="_blank" rel="noopener" aria-label="Escribir a IAGRO por WhatsApp">{wa(30)}</a>
    </div>
  );
}

/** Pronóstico real de Santa Cruz (llega aparte; si la API no responde, se invita a preguntar por WhatsApp) */
async function Semana({ whatsapp }: { whatsapp: string }) {
  const dias = await pronosticoSantaCruz();
  if (!dias) {
    return (
      <p className={s.sinDatos}>
        El pronóstico se está actualizando. <a href={enlaceWa(whatsapp, 'Ver pronóstico')} target="_blank" rel="noopener">Pídeselo al agente de WhatsApp →</a>
      </p>
    );
  }
  const max = Math.max(5, ...dias.map((d) => d.mm));
  return (
    <div className={s.semana}>
      {dias.map((d, i) => (
        <article key={d.fecha} className={`${s.diaTarjeta} ${d.mm >= 1 ? s.diaLluvia : ''}`} style={{ animationDelay: `${i * 60}ms` }}>
          <h3>{i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : d.nombre}</h3>
          <span className={s.fecha}>{d.ddmm}</span>
          <span className={s.diaIcono}>{d.mm >= 1 ? '🌧️' : d.mm > 0 ? '🌦️' : (d.max ?? 0) >= 35 ? '🔥' : '☀️'}</span>
          <p className={s.temps}><b>{d.max == null ? '–' : Math.round(d.max)}°</b> {d.min == null ? '–' : Math.round(d.min)}°</p>
          <div className={s.mmBarra}><i style={{ height: `${d.mm > 0 ? Math.max(8, (d.mm / max) * 100) : 0}%` }} /></div>
          <p className={s.mmTexto}>{d.mm > 0 ? `${d.mm.toLocaleString('es-BO')} mm` : 'seco'}{d.prob ? ` · ${d.prob}%` : ''}</p>
        </article>
      ))}
    </div>
  );
}

/** Partes del negocio donde se usa la IA (sección "IA en todo IAGRO") */
function nodosIa(whatsapp: string): NodoIa[] {
  return [
    { id: 'pronostico', icono: '🌦️', corto: 'Pronóstico', titulo: 'Pronóstico con IA', texto: 'Combina varios modelos del tiempo y los lleva al punto exacto de tu lote: lluvia, hora y probabilidad para los próximos 7 días.', enlace: '#pronostico', accion: 'Ver el pronóstico' },
    { id: 'agente', icono: '💬', corto: 'Agente', titulo: 'Agente de WhatsApp', texto: 'Entiende cómo escribes, aunque tenga errores: «¿llueve mañana?», «lluvia para Montero». Te responde al instante con imagen, radar y botones.', enlace: enlaceWa(whatsapp, 'Hola, quiero el pronóstico de mi lote'), accion: 'Escribir al agente' },
    { id: 'alertas', icono: '🔔', corto: 'Alertas', titulo: 'Alertas inteligentes', texto: 'Vigila el pronóstico de tu lote día y noche y te avisa antes de la lluvia, el calor, la helada o el viento fuerte.', enlace: enlaceWa(whatsapp, 'Quiero recibir alertas de lluvia'), accion: 'Activar alertas' },
    { id: 'pluviometros', icono: '💧', corto: 'Pluviómetros', titulo: 'Pluviómetros digitales', texto: 'Cada milímetro medido en el campo llega en tiempo real y se compara con lo normal de la campaña en tu zona.', enlace: '#pluviometros', accion: 'Ver la red' },
    { id: 'app', icono: '📱', corto: 'App', titulo: 'App IAGRO', texto: 'Tus estaciones, el historial de lluvia, el radar y las alertas con sonido, todo en tu celular Android.', enlace: '#app', accion: 'Conocer la app' },
    { id: 'cultivos', icono: '🌱', corto: 'Cultivos', titulo: 'Consejos por cultivo', texto: 'Según tu cultivo y su etapa, te dice qué mirar del clima: ventanas para aplicar, riesgo en floración, días secos para cosechar.', enlace: '#cultivos', accion: 'Ver mi cultivo' },
  ];
}
