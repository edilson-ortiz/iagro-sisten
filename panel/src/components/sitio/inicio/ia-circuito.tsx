'use client';

import { useEffect, useRef, useState } from 'react';
import s from './inicio.module.css';

/**
 * "IA en todo IAGRO": un chip de IA al centro con circuitos que llevan pulsos de datos a cada parte del
 * negocio. Se recorre solo; al tocar un nodo se queda en ese y muestra cómo se usa la IA ahí.
 */

export type NodoIa = { id: string; icono: string; corto: string; titulo: string; texto: string; enlace: string; accion: string };

const W = 1000;
const H = 560;
const CX = W / 2;
const CY = H / 2;
const CHIP = 150;

// Posición de cada nodo (3 a la izquierda, 3 a la derecha)
const POS = [
  { x: 120, y: 90 },
  { x: 120, y: 280 },
  { x: 120, y: 470 },
  { x: 880, y: 90 },
  { x: 880, y: 280 },
  { x: 880, y: 470 },
];

/** Pista en ángulo recto desde un pin del chip hasta el nodo */
function pista(i: number) {
  const izq = i < 3;
  const fila = i % 3;
  const py = CY - 40 + fila * 40;
  const bx = izq ? CX - CHIP / 2 : CX + CHIP / 2;
  const codo = izq ? 300 - fila * 30 : 700 + fila * 30;
  const p = POS[i];
  const fin = izq ? p.x + 34 : p.x - 34;
  return `M${bx} ${py} H${codo} V${p.y} H${fin}`;
}

/** Pistas de adorno arriba y abajo del chip */
const ADORNOS = Array.from({ length: 10 }, (_, i) => {
  const x = CX - 60 + (i % 5) * 30;
  const arriba = i < 5;
  const y0 = arriba ? CY - CHIP / 2 : CY + CHIP / 2;
  const largo = 40 + ((i * 37) % 60);
  const dx = ((i % 5) - 2) * 18;
  const y1 = arriba ? y0 - largo : y0 + largo;
  return { d: `M${x} ${y0} V${(y0 + y1) / 2} L${x + dx} ${y1}`, fx: x + dx, fy: y1 };
});

export function IaCircuito({ nodos }: { nodos: NodoIa[] }) {
  const [activo, setActivo] = useState(0);
  const [fijo, setFijo] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const [visto, setVisto] = useState(false);

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisto(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Recorrido automático mientras se ve y nadie tocó un nodo
  useEffect(() => {
    if (fijo || !visto) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setActivo((a) => (a + 1) % nodos.length), 3200);
    return () => clearInterval(t);
  }, [fijo, visto, nodos.length]);

  const n = nodos[activo];
  const elegir = (i: number) => {
    setActivo(i);
    setFijo(true);
  };

  return (
    <div className={s.iaCaja} ref={caja}>
      <div className={`${s.iaLienzo} ${visto ? s.iaVisto : ''}`}>
        <svg viewBox={`0 0 ${W} ${H}`} className={s.iaSvg} aria-hidden="true">
          <defs>
            <linearGradient id="iaChip" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#1f3560" />
              <stop offset="1" stopColor="#0f1c36" />
            </linearGradient>
            <linearGradient id="iaTexto" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#94cc52" />
              <stop offset="1" stopColor="#7ec8e3" />
            </linearGradient>
            <filter id="iaBrillo" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Adornos */}
          {ADORNOS.map((a, i) => (
            <g key={i}>
              <path d={a.d} className={s.iaPistaTenue} />
              <circle cx={a.fx} cy={a.fy} r="4" className={s.iaVia} />
              <path d={a.d} className={s.iaPulsoTenue} style={{ animationDelay: `${-i * 0.4}s` }} />
            </g>
          ))}

          {/* Pistas principales */}
          {nodos.map((_, i) => (
            <g key={i} className={i === activo ? s.iaPistaActiva : ''}>
              <path d={pista(i)} className={s.iaPista} />
              <path d={pista(i)} className={s.iaPulso} pathLength={100} style={{ animationDelay: `${-i * 0.5}s` }} />
            </g>
          ))}

          {/* Chip */}
          <g>
            {Array.from({ length: 6 }, (_, i) => (
              <g key={i} className={s.iaPin}>
                <rect x={CX - CHIP / 2 - 12} y={CY - 52 + i * 20} width="12" height="6" rx="2" />
                <rect x={CX + CHIP / 2} y={CY - 52 + i * 20} width="12" height="6" rx="2" />
                <rect x={CX - 52 + i * 20} y={CY - CHIP / 2 - 12} width="6" height="12" rx="2" />
                <rect x={CX - 52 + i * 20} y={CY + CHIP / 2} width="6" height="12" rx="2" />
              </g>
            ))}
            <rect x={CX - CHIP / 2 - 18} y={CY - CHIP / 2 - 18} width={CHIP + 36} height={CHIP + 36} rx="34" className={s.iaHalo} />
            <rect x={CX - CHIP / 2} y={CY - CHIP / 2} width={CHIP} height={CHIP} rx="24" fill="url(#iaChip)" stroke="url(#iaTexto)" strokeWidth="2.5" />
            <rect x={CX - CHIP / 2 + 14} y={CY - CHIP / 2 + 14} width={CHIP - 28} height={CHIP - 28} rx="16" fill="none" stroke="rgba(126,200,227,0.25)" strokeDasharray="4 6" className={s.iaGiro} />
            <text x={CX} y={CY + 6} textAnchor="middle" className={s.iaLetras} fill="url(#iaTexto)" filter="url(#iaBrillo)">IA</text>
            <text x={CX} y={CY + 40} textAnchor="middle" className={s.iaMarca}>IAGRO</text>
          </g>
        </svg>

        {/* Nodos (botones reales, accesibles con teclado) */}
        {nodos.map((x, i) => (
          <button
            key={x.id}
            type="button"
            className={`${s.iaNodo} ${i === activo ? s.activo : ''}`}
            style={{ left: `${(POS[i].x / W) * 100}%`, top: `${(POS[i].y / H) * 100}%` }}
            onClick={() => elegir(i)}
            onMouseEnter={() => elegir(i)}
            aria-pressed={i === activo}
          >
            <span className={s.iaIcono} aria-hidden="true">{x.icono}</span>
            <span className={s.iaNombre}>{x.corto}</span>
          </button>
        ))}
      </div>

      <div className={s.iaPanel} aria-live="polite">
        <span className={s.iaPanelIcono} aria-hidden="true">{n.icono}</span>
        <div key={n.id} className={s.iaPanelTexto}>
          <b>{n.titulo}</b>
          <p>{n.texto}</p>
        </div>
        <a className={`${s.btn} ${s.btnWa}`} href={n.enlace} target={n.enlace.startsWith('#') ? undefined : '_blank'} rel="noopener">
          {n.accion}
        </a>
      </div>
    </div>
  );
}

/** Número que cuenta hacia arriba cuando aparece en pantalla */
export function Contador({ valor, prefijo = '', sufijo = '' }: { valor: number; prefijo?: string; sufijo?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(valor);

  useEffect(() => {
    const nodo = el.current;
    if (!nodo || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setV(0);
    let cuadro = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const paso = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400);
        setV(Math.round(valor * (1 - Math.pow(1 - k, 3))));
        if (k < 1) cuadro = requestAnimationFrame(paso);
      };
      cuadro = requestAnimationFrame(paso);
    }, { threshold: 0.6 });
    io.observe(nodo);
    return () => {
      io.disconnect();
      cancelAnimationFrame(cuadro);
    };
  }, [valor]);

  return <span ref={el}>{prefijo}{v}{sufijo}</span>;
}
