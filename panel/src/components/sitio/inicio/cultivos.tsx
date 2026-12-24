'use client';

import { useEffect, useRef, useState } from 'react';
import type { Cultivo } from '@/lib/sitio-cultivos';
import type { Diccionario } from '@/lib/i18n/sitio';
import s from './inicio.module.css';

const fmt = (x: string, v: Record<string, string | number>) => x.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));

/** Mezcla dos colores #rrggbb (k de 0 a 1) */
function mezcla(a: string, b: string, k: number) {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k).toString(16).padStart(2, '0'));
  return `#${c.join('')}`;
}

/** La planta del cultivo según los días desde la siembra */
function Planta({ c, dias, etiqueta }: { c: Cultivo; dias: number; etiqueta: string }) {
  const g = Math.min(1, dias / (c.ciclo * 0.6));
  const ultima = c.etapas[c.etapas.length - 1].desde;
  const seca = dias >= ultima ? Math.min(1, (dias - ultima) / Math.max(1, c.ciclo - ultima)) : 0;
  const hoja = mezcla(c.hoja, '#c8a24a', seca * 0.85);
  const florece = dias >= (c.etapas[2]?.desde ?? c.ciclo);
  const base = 190;
  const alto = 14 + 150 * g;
  const tope = base - alto;
  const nHojas = Math.max(1, Math.round(1 + g * (c.id === 'cana' ? 7 : 5)));
  const delgada = c.id === 'trigo' || c.id === 'arroz';

  return (
    <svg viewBox="0 0 120 200" className={s.cultivoPlanta} role="img" aria-label={fmt(etiqueta, { cultivo: c.nombre, n: dias })}>
      <ellipse cx="60" cy="192" rx="48" ry="7" fill="#6b4f2a" opacity="0.35" />
      {/* Tallo */}
      <path d={`M60 ${base} L60 ${tope}`} stroke={hoja} strokeWidth={c.id === 'cana' ? 7 : c.id === 'maiz' ? 5 : 3} strokeLinecap="round" />
      {c.id === 'cana' && Array.from({ length: Math.floor(alto / 18) }, (_, i) => (
        <line key={i} x1="56" x2="64" y1={base - 14 - i * 18} y2={base - 14 - i * 18} stroke="#2f5d2a" strokeWidth="1.5" />
      ))}
      {/* Hojas */}
      {Array.from({ length: nHojas }, (_, i) => {
        const y = base - 12 - (i * (alto - 16)) / Math.max(1, nHojas);
        const lado = i % 2 ? 1 : -1;
        const largo = delgada || c.id === 'maiz' || c.id === 'cana' ? 30 + g * 14 : 18 + g * 6;
        const ancho = delgada ? 2.4 : c.id === 'maiz' || c.id === 'cana' ? 4.5 : 8;
        return (
          <ellipse
            key={i}
            cx={60 + lado * (largo / 2 + 2)}
            cy={y}
            rx={largo / 2}
            ry={ancho}
            fill={hoja}
            transform={`rotate(${lado * (delgada || c.id === 'maiz' || c.id === 'cana' ? -28 : -18)} ${60 + lado * (largo / 2 + 2)} ${y})`}
          />
        );
      })}
      {/* Flor, espiga o fruto */}
      {florece && c.id === 'soya' && Array.from({ length: 6 }, (_, i) => (
        <ellipse key={i} cx={60 + (i % 2 ? 7 : -7)} cy={base - 30 - i * ((alto - 40) / 6)} rx="3" ry="8" fill={mezcla('#7da63e', c.fruto, seca)} transform={`rotate(${i % 2 ? 20 : -20} ${60 + (i % 2 ? 7 : -7)} ${base - 30 - i * ((alto - 40) / 6)})`} />
      ))}
      {florece && c.id === 'maiz' && (
        <>
          <ellipse cx="70" cy={base - alto * 0.5} rx="7" ry="17" fill={mezcla('#9bc25a', c.fruto, Math.max(0.3, seca))} transform={`rotate(18 70 ${base - alto * 0.5})`} />
          <path d={`M60 ${tope} l-8 -14 M60 ${tope} l0 -16 M60 ${tope} l8 -14`} stroke="#d7b25a" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {florece && delgada && (
        <ellipse cx="60" cy={tope - 12} rx="5" ry="15" fill={mezcla('#a9c76a', c.fruto, Math.max(0.2, seca))} />
      )}
      {florece && c.id === 'girasol' && (
        <g transform={`translate(60 ${tope - 6})`}>
          {Array.from({ length: 14 }, (_, i) => (
            <ellipse key={i} cx="0" cy="-17" rx="4.5" ry="10" fill={mezcla(c.fruto, '#b8862a', seca)} transform={`rotate(${i * (360 / 14)})`} />
          ))}
          <circle r="12" fill="#5a3b1c" />
        </g>
      )}
      {florece && c.id === 'cana' && dias >= c.etapas[3].desde && (
        <path d={`M60 ${tope} q-6 -20 -2 -34 M60 ${tope} q6 -18 3 -30`} stroke="#d9cfa8" strokeWidth="2" fill="none" />
      )}
    </svg>
  );
}

export function Cultivos({ cultivos, whatsapp, t }: { cultivos: Cultivo[]; whatsapp: string; t: Diccionario['cultivosUi'] }) {
  const [id, setId] = useState(cultivos[0].id);
  const c = cultivos.find((x) => x.id === id) ?? cultivos[0];
  const [dias, setDias] = useState(Math.round(c.etapas[2].desde + 5));
  const [creciendo, setCreciendo] = useState(false);
  const cuadro = useRef(0);

  const etapaI = c.etapas.reduce((acc, e, i) => (dias >= e.desde ? i : acc), 0);
  const etapa = c.etapas[etapaI];

  const elegir = (nuevo: Cultivo) => {
    setCreciendo(false);
    setId(nuevo.id);
    setDias(Math.round(nuevo.etapas[2]?.desde ?? 0) + 5);
  };

  // "Ver crecer": recorre el ciclo completo en unos 6 segundos
  useEffect(() => {
    if (!creciendo) return;
    const inicio = performance.now();
    const paso = (t: number) => {
      const k = Math.min(1, (t - inicio) / 6000);
      setDias(Math.round(k * c.ciclo));
      if (k < 1) cuadro.current = requestAnimationFrame(paso);
      else setCreciendo(false);
    };
    cuadro.current = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro.current);
  }, [creciendo, c.ciclo]);

  const texto = fmt(t.mensaje, { cultivo: c.nombre.toLowerCase(), etapa: etapa.nombre.toLowerCase() });

  return (
    <div className={s.cultivos}>
      <div className={s.cultivoTabs} role="tablist" aria-label={t.tabs}>
        {cultivos.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={x.id === c.id} className={x.id === c.id ? s.activo : ''} onClick={() => elegir(x)}>
            <span aria-hidden="true">{x.icono}</span> {x.nombre}
          </button>
        ))}
      </div>

      <div className={s.cultivoCuerpo}>
        <div className={s.cultivoEscena}>
          <div className={s.cultivoCielo} data-etapa={etapaI} />
          <Planta c={c} dias={dias} etiqueta={t.planta} />
          <div className={s.cultivoDias}>
            <b>{dias}</b> {t.diasDesde}
          </div>
        </div>

        <div className={s.cultivoInfo}>
          <span className={s.etiqueta}>{fmt(t.ciclo, { epoca: c.epoca, n: c.ciclo })}</span>
          <h3 key={`${c.id}-${etapaI}`} className={s.cultivoEtapa}>{etapa.nombre}</h3>
          <p className={s.cultivoClima}>{etapa.clima}</p>
          <div className={s.cultivoAviso}>
            <span aria-hidden="true">🔔</span>
            <div>
              <small>{t.teAvisa}</small>
              <b>{etapa.aviso}</b>
            </div>
          </div>

          <div className={s.lineaEtapas}>
            {c.etapas.map((e, i) => {
              const fin = c.etapas[i + 1]?.desde ?? c.ciclo;
              return (
                <button
                  key={e.nombre}
                  type="button"
                  style={{ flexGrow: fin - e.desde }}
                  className={i === etapaI ? s.activo : i < etapaI ? s.pasada : ''}
                  onClick={() => { setCreciendo(false); setDias(Math.round((e.desde + fin) / 2)); }}
                  title={e.nombre}
                >
                  <span>{e.nombre}</span>
                </button>
              );
            })}
          </div>

          <label className={s.deslizador}>
            <span className={s.ocultoLector}>{t.deslizador}</span>
            <input
              type="range"
              min={0}
              max={c.ciclo}
              value={dias}
              onChange={(e) => { setCreciendo(false); setDias(Number(e.target.value)); }}
              style={{ ['--avance' as string]: `${(dias / c.ciclo) * 100}%` }}
            />
          </label>

          <div className={s.acciones}>
            <button type="button" className={`${s.btn} ${s.btnClaro}`} onClick={() => setCreciendo(true)} disabled={creciendo}>
              {creciendo ? t.creciendo : t.verCrecer}
            </button>
            <a className={`${s.btn} ${s.btnWa}`} href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener">
              {fmt(t.preguntar, { cultivo: c.nombre.toLowerCase() })}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
