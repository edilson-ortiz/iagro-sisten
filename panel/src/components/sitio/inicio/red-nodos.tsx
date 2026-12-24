'use client';

import { useEffect, useRef } from 'react';
import s from './inicio.module.css';

/**
 * Fondo de la portada: la red de estaciones IAGRO como nodos que se mueven, se conectan y mandan
 * "lecturas" (pulsos) entre sí. Los nodos cercanos al mouse o al dedo se acercan y se unen a él.
 * Se pausa fuera de pantalla y respeta "reducir movimiento".
 */

type Nodo = { x: number; y: number; vx: number; vy: number; r: number; estacion: boolean; onda: number };
type Pulso = { a: number; b: number; t: number; v: number };

const VERDE = '148, 204, 82';
const CIELO = '126, 200, 227';

export function RedNodos() {
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = lienzo.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const padre = cv.parentElement as HTMLElement;

    let w = 0;
    let h = 0;
    let nodos: Nodo[] = [];
    let pulsos: Pulso[] = [];
    const mouse = { x: -9999, y: -9999, activo: false };
    let visible = true;
    let cuadro = 0;
    let ultimoPulso = 0;

    const crear = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = padre.clientWidth;
      h = padre.clientHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, Math.max(24, (w * h) / 16000)));
      nodos = Array.from({ length: n }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.82,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: i % 6 === 0 ? 3.6 : 1.8 + Math.random() * 1.2,
        estacion: i % 6 === 0,
        onda: Math.random() * 3,
      }));
      pulsos = [];
    };

    const distMax = () => (w < 700 ? 110 : 150);

    const dibujar = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const dm = distMax();

      // Mover
      for (const p of nodos) {
        if (mouse.activo) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d < 200 && d > 1) {
            p.vx += (dx / d) * 0.012;
            p.vy += (dy / d) * 0.012;
          }
        }
        p.vx = Math.max(-0.6, Math.min(0.6, p.vx * 0.995));
        p.vy = Math.max(-0.6, Math.min(0.6, p.vy * 0.995));
        if (Math.abs(p.vx) < 0.05) p.vx += (Math.random() - 0.5) * 0.02;
        if (Math.abs(p.vy) < 0.05) p.vy += (Math.random() - 0.5) * 0.02;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h * 0.85) p.vy *= -1;
        p.x = Math.max(0, Math.min(w, p.x));
        p.y = Math.max(0, Math.min(h * 0.85, p.y));
      }

      // Enlaces
      const enlaces: [number, number][] = [];
      for (let i = 0; i < nodos.length; i++) {
        for (let j = i + 1; j < nodos.length; j++) {
          const a = nodos[i];
          const b = nodos[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < dm) {
            enlaces.push([i, j]);
            ctx.strokeStyle = `rgba(${CIELO}, ${(1 - d / dm) * 0.35})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Enlaces con el mouse
      if (mouse.activo) {
        for (const p of nodos) {
          const d = Math.hypot(mouse.x - p.x, mouse.y - p.y);
          if (d < 180) {
            ctx.strokeStyle = `rgba(${VERDE}, ${(1 - d / 180) * 0.7})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(mouse.x, mouse.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = `rgba(${VERDE}, 0.9)`;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pulsos de datos que viajan por los enlaces
      if (!quieto && enlaces.length && t - ultimoPulso > 180) {
        ultimoPulso = t;
        const [a, b] = enlaces[Math.floor(Math.random() * enlaces.length)];
        pulsos.push({ a, b, t: 0, v: 0.012 + Math.random() * 0.018 });
        if (pulsos.length > 40) pulsos.shift();
      }
      pulsos = pulsos.filter((q) => q.t <= 1);
      for (const q of pulsos) {
        q.t += q.v;
        const a = nodos[q.a];
        const b = nodos[q.b];
        if (!a || !b) continue;
        const x = a.x + (b.x - a.x) * q.t;
        const y = a.y + (b.y - a.y) * q.t;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 6);
        g.addColorStop(0, `rgba(${VERDE}, 1)`);
        g.addColorStop(1, `rgba(${VERDE}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
        if (q.t >= 1) b.onda = 0;
      }

      // Nodos (las estaciones con anillo y onda al recibir una lectura)
      for (const p of nodos) {
        if (p.estacion) {
          p.onda += 0.02;
          if (p.onda < 1) {
            ctx.strokeStyle = `rgba(${VERDE}, ${1 - p.onda})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r + p.onda * 18, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = `rgba(${VERDE}, 0.95)`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.6)';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${CIELO}, 0.75)`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const ciclo = (t: number) => {
      if (visible && !document.hidden) dibujar(t);
      cuadro = requestAnimationFrame(ciclo);
    };

    const mover = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      mouse.activo = mouse.y >= 0 && mouse.y <= r.height;
    };
    const salir = () => {
      mouse.activo = false;
    };

    crear();
    const ro = new ResizeObserver(() => {
      if (Math.abs(padre.clientWidth - w) > 4 || Math.abs(padre.clientHeight - h) > 40) crear();
    });
    ro.observe(padre);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(cv);

    if (quieto) {
      dibujar(0);
    } else {
      padre.addEventListener('pointermove', mover);
      padre.addEventListener('pointerdown', mover);
      padre.addEventListener('pointerleave', salir);
      cuadro = requestAnimationFrame(ciclo);
    }

    return () => {
      cancelAnimationFrame(cuadro);
      ro.disconnect();
      io.disconnect();
      padre.removeEventListener('pointermove', mover);
      padre.removeEventListener('pointerdown', mover);
      padre.removeEventListener('pointerleave', salir);
    };
  }, []);

  return <canvas ref={lienzo} className={s.redNodos} aria-hidden="true" />;
}
