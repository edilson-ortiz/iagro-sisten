'use client';

import { useMemo, useState } from 'react';
import type { Pluviometro, RedPluviometros } from '@/lib/mock/pluviometros';
import s from './inicio.module.css';

/**
 * Red de pluviómetros en vivo (portada): mapa de las estaciones, lectura de la elegida y su lluvia en
 * 24 h, 30 días o la campaña, con un gráfico que se toca para ver cada valor.
 */

type Periodo = '24h' | '30d' | 'campana';
const PERIODOS: { id: Periodo; texto: string }[] = [
  { id: '24h', texto: 'Últimas 24 h' },
  { id: '30d', texto: '30 días' },
  { id: 'campana', texto: 'Campaña' },
];

const mm = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('es-BO');

// Recuadro del mapa (zona agrícola de Santa Cruz)
const CAJA = { lonMin: -63.8, lonMax: -62.1, latMin: -17.9, latMax: -16.6 };
const enMapa = (e: Pluviometro) => ({
  x: ((e.lon - CAJA.lonMin) / (CAJA.lonMax - CAJA.lonMin)) * 100,
  y: ((CAJA.latMax - e.lat) / (CAJA.latMax - CAJA.latMin)) * 100,
});

export function Pluviometros({ red }: { red: RedPluviometros }) {
  // Arranca en la estación que más llovió hoy, para que el gráfico no salga vacío
  const [id, setId] = useState(
    () => [...red.estaciones].sort((a, b) => b.hoyMm - a.hoyMm)[0]?.id,
  );
  const [periodo, setPeriodo] = useState<Periodo>('24h');
  const [marcado, setMarcado] = useState<number | null>(null);
  const e = red.estaciones.find((x) => x.id === id) ?? red.estaciones[0];

  const serie = useMemo(() => {
    if (!e) return [];
    if (periodo === '24h') return e.horas.map((h) => ({ etiqueta: h.hora, mm: h.mm, normal: null as number | null }));
    if (periodo === '30d') return e.dias.map((d) => ({ etiqueta: `${d.dia} ${d.fecha}`, mm: d.mm, normal: null as number | null }));
    return e.campana.map((m) => ({ etiqueta: m.mes, mm: m.mm, normal: m.normal as number | null }));
  }, [e, periodo]);

  if (!e) return null;
  const max = Math.max(1, ...serie.map((x) => Math.max(x.mm, x.normal ?? 0)));
  const total = serie.reduce((a, b) => a + b.mm, 0);
  const sel = marcado != null ? serie[marcado] : null;

  return (
    <div className={s.red}>
      {/* Mapa de estaciones */}
      <div className={s.mapa} aria-label="Mapa de los pluviómetros">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={s.mapaFondo} aria-hidden="true">
          <path d="M8 70 C20 40 35 30 52 26 C70 22 86 30 94 46 C98 60 92 80 76 88 C58 96 30 94 16 86 Z" />
          <path d="M30 20 C40 40 45 60 42 96" className={s.rio} />
          <path d="M70 8 C66 30 72 50 64 96" className={s.rio} />
        </svg>
        {red.estaciones.map((x) => {
          const p = enMapa(x);
          const tam = 14 + Math.min(26, x.hoyMm * 1.2);
          return (
            <button
              key={x.id}
              type="button"
              className={`${s.punto} ${x.id === e.id ? s.puntoActivo : ''} ${x.enLinea ? '' : s.puntoApagado}`}
              style={{ left: `${p.x}%`, top: `${p.y}%`, width: tam, height: tam }}
              onClick={() => { setId(x.id); setMarcado(null); }}
              aria-pressed={x.id === e.id}
              aria-label={`${x.nombre}: ${mm(x.hoyMm)} mm hoy`}
            >
              <span className={s.puntoNombre}>{x.nombre}<b>{mm(x.hoyMm)} mm</b></span>
            </button>
          );
        })}
        <span className={s.mapaNota}>Santa Cruz · el tamaño es la lluvia de hoy</span>
      </div>

      {/* Lectura de la estación */}
      <div className={s.lectura}>
        <div className={s.lecturaCabeza}>
          <div>
            <p className={s.estacion}>{e.nombre}</p>
            <p className={s.zona}>Zona {e.zona} · {e.lat.toFixed(2)}, {e.lon.toFixed(2)}</p>
          </div>
          <span className={`${s.vivo} ${e.enLinea ? '' : s.vivoApagado}`}>
            <i /> {e.enLinea ? `En línea · hace ${e.actualizadoHace} min` : 'Sin conexión'}
          </span>
        </div>

        <div className={s.kpis}>
          <div><b>{mm(e.hoyMm)}<small> mm</small></b><span>Lluvia hoy</span></div>
          <div><b>{mm(e.ultimaHoraMm)}<small> mm</small></b><span>Última hora</span></div>
          <div><b>{e.humedad}<small>%</small></b><span>Humedad</span></div>
          <div><b>{e.temperatura}<small>°C</small></b><span>Temperatura</span></div>
        </div>

        <div className={s.tabs} role="tablist" aria-label="Periodo">
          {PERIODOS.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={periodo === p.id}
              className={periodo === p.id ? s.tabActiva : ''} onClick={() => { setPeriodo(p.id); setMarcado(null); }}>
              {p.texto}
            </button>
          ))}
        </div>

        <div className={s.grafico}>
          <p className={s.graficoDato} aria-live="polite">
            {sel
              ? <><b>{mm(sel.mm)} mm</b> · {sel.etiqueta}{sel.normal != null ? ` · normal ${sel.normal} mm` : ''}</>
              : <><b>{mm(total)} mm</b> en {periodo === '24h' ? 'las últimas 24 horas' : periodo === '30d' ? 'los últimos 30 días' : 'la campaña'} · toca una barra</>}
          </p>
          <div className={s.barras} style={{ gridTemplateColumns: `repeat(${serie.length}, 1fr)` }} onMouseLeave={() => setMarcado(null)}>
            {serie.map((x, i) => (
              <button key={i} type="button" className={`${s.barra} ${marcado === i ? s.barraSel : ''}`}
                onMouseEnter={() => setMarcado(i)} onFocus={() => setMarcado(i)} onClick={() => setMarcado(i)}
                aria-label={`${x.etiqueta}: ${mm(x.mm)} mm`}>
                {x.normal != null && <i className={s.normal} style={{ height: `${(x.normal / max) * 100}%` }} />}
                <span style={{ height: `${x.mm > 0 ? Math.max(3, (x.mm / max) * 100) : 0}%`, animationDelay: `${i * 12}ms` }} />
              </button>
            ))}
          </div>
          <div className={s.ejes}>
            <span>{serie[0]?.etiqueta}</span>
            {periodo === 'campana' && <span className={s.leyenda}><i /> lluvia normal</span>}
            <span>{serie[serie.length - 1]?.etiqueta}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
