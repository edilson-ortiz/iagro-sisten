import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AgenteDemo } from '@/components/sitio/inicio/agente-demo';
import { BotonApp } from '@/components/sitio/inicio/boton-app';
import { Pluviometros } from '@/components/sitio/inicio/pluviometros';
import { RedNodos } from '@/components/sitio/inicio/red-nodos';
import { Campo } from '@/components/sitio/inicio/campo';
import { Cultivos } from '@/components/sitio/inicio/cultivos';
import { Contador, IaCircuito, type NodoIa } from '@/components/sitio/inicio/ia-circuito';
import { TextoRotativo } from '@/components/sitio/inicio/texto-rotativo';
import s from '@/components/sitio/inicio/inicio.module.css';
import { confSitio, enlaceWa, planesSitio, pronosticoSantaCruz, redPluviometros, SITIO_POR_DEFECTO } from '@/lib/sitio-inicio';
import { fmt, LOCALE, type Idioma } from '@/lib/i18n/idiomas';
import { idiomaDe, metaPagina } from '@/lib/i18n/meta';
import { cultivosEn, textos, type Diccionario } from '@/lib/i18n/sitio';

/**
 * Portada del sitio público (iagro-360.com): pluviómetros en tiempo real (por ahora de ejemplo), pronóstico real
 * de Santa Cruz, demo del agente de WhatsApp, la app en Play Store, planes y preguntas frecuentes.
 * Pensada para Google: textos con lo que busca el productor, datos estructurados (JSON-LD) y sitemap.
 */
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ idioma: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const idioma = await idiomaDe(params);
  const m = textos(idioma).meta;
  const base = metaPagina(idioma, '/', m.titulo, m.descripcion);
  return {
    ...base,
    metadataBase: new URL(SITIO_POR_DEFECTO),
    keywords: m.claves,
    openGraph: { ...base.openGraph, type: 'website', siteName: 'IAGRO' },
    twitter: { card: 'summary_large_image', title: m.titulo, description: m.descripcion },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
    icons: { icon: '/img/logo.png', apple: '/img/app-apple-180.png' },
  };
}

const wa = (svg = 20) => (
  <svg viewBox="0 0 24 24" width={svg} height={svg} aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z" /></svg>
);

const bs = (n: number, locale: string) => `Bs ${n.toLocaleString(locale, { maximumFractionDigits: 2 })}`;

export default async function Pagina({ params }: Props) {
  const idioma = await idiomaDe(params);
  const d = textos(idioma);
  const t = d.inicio;
  const loc = LOCALE[idioma];
  const nombrePlan = (n: string) => t.planesNombres[n] ?? n;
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
        contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: `+${c.whatsapp}`, availableLanguage: ['es', 'pt', 'en'] },
      },
      {
        '@type': 'LocalBusiness', '@id': `${c.sitio}/#negocio`, name: 'IAGRO', image: `${c.sitio}/img/logo.png`, url: c.sitio,
        telephone: `+${c.whatsapp}`, priceRange: 'Bs',
        address: { '@type': 'PostalAddress', addressLocality: 'Santa Cruz de la Sierra', addressRegion: 'Santa Cruz', addressCountry: 'BO' },
        geo: { '@type': 'GeoCoordinates', latitude: -17.7833, longitude: -63.1821 },
        description: d.meta.descripcion,
      },
      {
        '@type': 'MobileApplication', name: 'IAGRO', operatingSystem: 'Android', applicationCategory: 'WeatherApplication',
        downloadUrl: c.playStore, offers: { '@type': 'Offer', price: '0', priceCurrency: 'BOB' }, publisher: { '@id': `${c.sitio}/#empresa` },
      },
      { '@type': 'WebSite', '@id': `${c.sitio}/#sitio`, url: c.sitio, name: 'IAGRO', inLanguage: loc, publisher: { '@id': `${c.sitio}/#empresa` } },
      {
        '@type': 'FAQPage',
        mainEntity: t.preguntas.map((x) => ({ '@type': 'Question', name: x.p, acceptedAnswer: { '@type': 'Answer', text: x.r } })),
      },
    ],
  };

  return (
    <div className={s.inicio}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      {/* ---------- Portada: la IA de IAGRO ---------- */}
      <section id="ia" className={s.hero}>
        <RedNodos />
        <Campo />
        <div className={s.contenedor}>
          <div className={s.heroTexto}>
            <span className={s.chip}><i /> {t.chip}</span>
            <h1>
              <span className={s.textoIa}>{t.tituloIa}</span> {t.tituloResto}{' '}
              <TextoRotativo frases={t.frases} />
            </h1>
            <p>{t.bajada}</p>
            <div className={s.acciones}>
              <a className={`${s.btn} ${s.btnWa}`} href={enlaceWa(c.whatsapp, t.msgLote)} target="_blank" rel="noopener">{wa()} {t.hablarAgente}</a>
              <BotonApp play={c.playStore} paquete={c.appPaquete} t={d.botonApp} />
            </div>
            <ul className={s.confianza}>
              <li>✓ {fmt(t.diasGratis, { n: c.pruebaDias })}</li>
              <li>✓ {t.sinInstalar}</li>
              <li>✓ {t.pagoQr}</li>
            </ul>
          </div>

          <div className={s.heroIa}>
            <div className={s.vivoFila}>
            <a href="#pluviometros" className={s.vivoFlotante} aria-label={fmt(t.vivoAria, { nombre: masLluvia?.nombre ?? '', mm: masLluvia?.hoyMm ?? 0 })}>
              <span className={s.vivo}><i /> {t.vivo}</span>
              <b>💧 {(masLluvia?.hoyMm ?? 0).toLocaleString(loc)} mm</b>
              <span>{masLluvia?.nombre} · {t.hoy}</span>
            </a>
            <a href="#pluviometros" className={`${s.vivoFlotante} ${s.vivoFlotante2}`} aria-label={fmt(t.estacionesAria, { n: enLinea, total: red.estaciones.length })}>
              <b>📡 {enLinea}/{red.estaciones.length}</b>
              <span>{t.estacionesEnLinea}</span>
            </a>
            </div>
            <IaCircuito nodos={nodosIa(c.whatsapp, t)} />
          </div>
        </div>
      </section>

      {/* ---------- Cifras ---------- */}
      <section className={s.franjaCifras}>
        <div className={`${s.contenedor} ${s.iaCifras}`}>
          <div><b>24/7</b><span>{t.cifras[0]}</span></div>
          <div><b><Contador valor={7} /></b><span>{t.cifras[1]}</span></div>
          <div><b><Contador valor={30} /> min</b><span>{t.cifras[2]}</span></div>
          <div><b><Contador valor={6} /></b><span>{t.cifras[3]}</span></div>
        </div>
      </section>

      {/* ---------- Pluviómetros ---------- */}
      <section id="pluviometros" className={s.seccion}>
        <div className={s.contenedor}>
          <header className={s.cabeza}>
            <span className={s.etiqueta}>{t.pluvioEtiqueta}</span>
            <h2>{t.pluvioTitulo}</h2>
            <p>{t.pluvioTexto}</p>
            {red.ejemplo && <span className={s.ejemplo}>{t.pluvioEjemplo}</span>}
          </header>
          <Pluviometros red={red} t={d.pluvio} locale={loc} />
        </div>
      </section>

      {/* ---------- Pronóstico real de Santa Cruz ---------- */}
      <section id="pronostico" className={`${s.seccion} ${s.seccionClara}`}>
        <div className={s.contenedor}>
          <header className={s.cabeza}>
            <span className={s.etiqueta}>{t.pronoEtiqueta}</span>
            <h2>{t.pronoTitulo}</h2>
            <p>{t.pronoTexto}</p>
          </header>
          <Suspense fallback={<div className={s.semana}>{Array.from({ length: 7 }, (_, i) => <div key={i} className={`${s.diaTarjeta} ${s.cargando}`} />)}</div>}>
            <Semana whatsapp={c.whatsapp} t={t.semana} idioma={idioma} />
          </Suspense>
        </div>
      </section>

      {/* ---------- Cultivos ---------- */}
      <section id="cultivos" className={s.seccion}>
        <div className={s.contenedor}>
          <header className={s.cabeza}>
            <span className={s.etiqueta}>{t.cultivosEtiqueta}</span>
            <h2>{t.cultivosTitulo}</h2>
            <p>{t.cultivosTexto}</p>
          </header>
          <Cultivos cultivos={cultivosEn(idioma)} whatsapp={c.whatsapp} t={d.cultivosUi} />
        </div>
      </section>

      {/* ---------- Agente de WhatsApp ---------- */}
      <section id="agente" className={`${s.seccion} ${s.seccionOscura}`}>
        <div className={`${s.contenedor} ${s.dosColumnas}`}>
          <div>
            <span className={s.etiqueta}>{t.agenteEtiqueta}</span>
            <h2>{t.agenteTitulo}</h2>
            <p className={s.suave}>{t.agenteTexto}</p>
            <ul className={s.lista}>
              {t.agenteLista.map((x) => <li key={x}>{x}</li>)}
            </ul>
            <a className={`${s.btn} ${s.btnWa}`} href={enlaceWa(c.whatsapp, t.msgHola)} target="_blank" rel="noopener">{wa()} {t.escribirAgente}</a>
          </div>
          <AgenteDemo whatsapp={c.whatsapp} t={d.agenteDemo} />
        </div>
      </section>

      {/* ---------- App ---------- */}
      <section id="app" className={s.seccion}>
        <div className={`${s.contenedor} ${s.dosColumnas}`}>
          <div className={s.celular} aria-hidden="true">
            <div className={s.celularPantalla}>
              <p className={s.celularTitulo}>IAGRO <span>EN VIVO</span></p>
              <div className={s.celularDato}><span>{fmt(t.appCelLluvia, { nombre: masLluvia?.nombre ?? '' })}</span><b>{(masLluvia?.hoyMm ?? 0).toLocaleString(loc)} mm</b></div>
              <div className={s.celularBarras}>{(masLluvia?.dias ?? []).slice(-14).map((d, i) => <i key={i} style={{ height: `${Math.max(4, Math.min(100, d.mm * 2.2))}%` }} />)}</div>
              <div className={s.celularDato}><span>{t.appCelCampana}</span><b>{masLluvia?.campana.reduce((a, b) => a + b.mm, 0)} mm</b></div>
              <div className={s.celularAlerta}>{t.appCelAlerta}</div>
            </div>
          </div>
          <div>
            <span className={s.etiqueta}>{t.appEtiqueta}</span>
            <h2>{t.appTitulo}</h2>
            <p className={s.suave}>{t.appTexto}</p>
            <ul className={s.lista}>
              {t.appLista.map((x) => <li key={x}>{x}</li>)}
            </ul>
            <div className={s.acciones}>
              <BotonApp play={c.playStore} paquete={c.appPaquete} t={d.botonApp} />
              {c.appPaquete && <BotonApp play={c.playStore} paquete={c.appPaquete} texto={d.botonApp.abrir} clase={`${s.btn} ${s.btnBorde}`} t={d.botonApp} />}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Planes ---------- */}
      {planes.length > 0 && (
        <section id="planes" className={`${s.seccion} ${s.seccionClara}`}>
          <div className={s.contenedor}>
            <header className={s.cabeza}>
              <span className={s.etiqueta}>{t.planesEtiqueta}</span>
              <h2>{t.planesTitulo}{desdeMes ? ` ${fmt(t.planesDesde, { monto: bs(desdeMes, loc) })}` : ''}</h2>
              <p>{fmt(t.planesTexto, { n: c.pruebaDias })}</p>
            </header>
            <div className={s.planes}>
              {[...planes].sort((a, b) => a.dias - b.dias).map((p) => (
                <article key={p.id} className={`${s.plan} ${p.destacado ? s.planDestacado : ''}`}>
                  {p.destacado && <span className={s.planSello}>{t.planSello}</span>}
                  <h3>{nombrePlan(p.nombre)}</h3>
                  <p className={s.precio}>{bs(p.monto, loc)}</p>
                  <p className={s.porMes}>{p.por_mes ? fmt(t.planAlMes, { monto: bs(p.por_mes, loc) }) : fmt(t.planDias, { n: p.dias })}</p>
                  <ul>
                    {t.planIncluye.map((x) => <li key={x}>✓ {x}</li>)}
                  </ul>
                  <a className={`${s.btn} ${p.destacado ? s.btnWa : s.btnBorde}`} href={enlaceWa(c.whatsapp, fmt(t.planMsg, { plan: nombrePlan(p.nombre) }))} target="_blank" rel="noopener">{fmt(t.planElegir, { plan: nombrePlan(p.nombre) })}</a>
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
            <span className={s.etiqueta}>{t.pasosEtiqueta}</span>
            <h2>{t.pasosTitulo}</h2>
          </header>
          <ol className={s.pasos}>
            {t.pasos.map((x, i) => <li key={x.t}><b>{i + 1}</b><h3>{x.t}</h3><p>{x.d}</p></li>)}
          </ol>
        </div>
      </section>

      {/* ---------- Preguntas frecuentes ---------- */}
      <section id="preguntas" className={`${s.seccion} ${s.seccionClara}`}>
        <div className={`${s.contenedor} ${s.angosto}`}>
          <header className={s.cabeza}>
            <span className={s.etiqueta}>{t.faqEtiqueta}</span>
            <h2>{t.faqTitulo}</h2>
          </header>
          <div className={s.faq}>
            {t.preguntas.map((x) => (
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
          <h2>{t.finalTitulo}</h2>
          <p>{t.finalTexto}</p>
          <div className={s.acciones}>
            <a className={`${s.btn} ${s.btnWa}`} href={enlaceWa(c.whatsapp, t.finalBoton)} target="_blank" rel="noopener">{wa()} {t.finalBoton}</a>
            <BotonApp play={c.playStore} paquete={c.appPaquete} t={d.botonApp} />
          </div>
        </div>
      </section>

      <a className={s.flotante} href={enlaceWa(c.whatsapp, t.msgHola)} target="_blank" rel="noopener" aria-label={t.flotanteAria}>{wa(30)}</a>
    </div>
  );
}

/** Pronóstico real de Santa Cruz (llega aparte; si la API no responde, se invita a preguntar por WhatsApp) */
async function Semana({ whatsapp, t, idioma }: { whatsapp: string; t: Diccionario['inicio']['semana']; idioma: Idioma }) {
  const dias = await pronosticoSantaCruz();
  if (!dias) {
    return (
      <p className={s.sinDatos}>
        {t.actualizando} <a href={enlaceWa(whatsapp, t.msgPedir)} target="_blank" rel="noopener">{t.pedir}</a>
      </p>
    );
  }
  const loc = LOCALE[idioma];
  // El nombre del día viene en español: se arma de nuevo en el idioma de la página
  const nombreDia = (fecha: string, nombre: string) => {
    if (idioma === 'es') return nombre;
    const [dd, mm, aa] = fecha.split('/').map(Number);
    const f = new Intl.DateTimeFormat(loc, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(aa, mm - 1, dd)));
    return f.charAt(0).toUpperCase() + f.slice(1);
  };
  const max = Math.max(5, ...dias.map((d) => d.mm));
  return (
    <div className={s.semana}>
      {dias.map((d, i) => (
        <article key={d.fecha} className={`${s.diaTarjeta} ${d.mm >= 1 ? s.diaLluvia : ''}`} style={{ animationDelay: `${i * 60}ms` }}>
          <h3>{i === 0 ? t.hoy : i === 1 ? t.manana : nombreDia(d.fecha, d.nombre)}</h3>
          <span className={s.fecha}>{d.ddmm}</span>
          <span className={s.diaIcono}>{d.mm >= 1 ? '🌧️' : d.mm > 0 ? '🌦️' : (d.max ?? 0) >= 35 ? '🔥' : '☀️'}</span>
          <p className={s.temps}><b>{d.max == null ? '–' : Math.round(d.max)}°</b> {d.min == null ? '–' : Math.round(d.min)}°</p>
          <div className={s.mmBarra}><i style={{ height: `${d.mm > 0 ? Math.max(8, (d.mm / max) * 100) : 0}%` }} /></div>
          <p className={s.mmTexto}>{d.mm > 0 ? `${d.mm.toLocaleString(loc)} mm` : t.seco}{d.prob ? ` · ${d.prob}%` : ''}</p>
        </article>
      ))}
    </div>
  );
}

/** Partes del negocio donde se usa la IA (sección "IA en todo IAGRO") */
const ICONOS: Record<string, string> = { pronostico: '🌦️', agente: '💬', alertas: '🔔', pluviometros: '💧', app: '📱', cultivos: '🌱' };

function nodosIa(whatsapp: string, t: Diccionario['inicio']): NodoIa[] {
  const enlaces: Record<string, string> = {
    pronostico: '#pronostico', agente: enlaceWa(whatsapp, t.msgLote), alertas: enlaceWa(whatsapp, t.msgAlertas),
    pluviometros: '#pluviometros', app: '#app', cultivos: '#cultivos',
  };
  return t.nodos.map((n) => ({ ...n, icono: ICONOS[n.id] ?? '✨', enlace: enlaces[n.id] ?? '#ia' }));
}
