'use client';

import { useEffect, useRef, useState } from 'react';
import s from './inicio.module.css';

/**
 * Demo del agente de WhatsApp (portada): se toca una pregunta y el chat muestra la respuesta típica del bot.
 * El botón de abajo abre WhatsApp de verdad con esa misma pregunta escrita.
 */

type Pregunta = { boton: string; texto: string; respuesta: string[] };

const PREGUNTAS: Pregunta[] = [
  {
    boton: '🌦️ Ver pronóstico', texto: 'Ver pronóstico',
    respuesta: ['🌧️ Lluvia en tu lote: *jueves desde las 16:00, unos 18 mm* (80%), sobre todo en la tarde.', 'Antes, 2 días secos: buen momento para aplicar, temprano.'],
  },
  {
    boton: '⏰ ¿A qué hora llueve?', texto: '¿A qué hora llueve?',
    respuesta: ['🌧️ Próxima lluvia en tu lote:', '*Jueves desde las 16:00*, unos 18 mm (80%).', 'Después: vie 3 mm, dom 0,4 mm.'],
  },
  {
    boton: '📡 Ver radar', texto: 'Ver radar',
    respuesta: ['📡 Radar de lluvia en vivo, centrado en *tu ubicación*.', 'Toca *Ver radar* para mover el mapa y ver por dónde viene la lluvia.'],
  },
  {
    boton: '📍 Lluvia para Montero', texto: 'Lluvia para Montero',
    respuesta: ['📍 *Montero*', '☀️ Sin lluvias importantes en los próximos días. Con calor: hasta 35°.', '¿Es tu zona? Toca *Guardar este lugar*.'],
  },
];

const negrita = (t: string) => t.split(/(\*[^*]+\*)/g).map((p, i) => (p.startsWith('*') ? <b key={i}>{p.slice(1, -1)}</b> : p));

export function AgenteDemo({ whatsapp }: { whatsapp: string }) {
  const [i, setI] = useState(0);
  const [paso, setPaso] = useState<'pregunta' | 'escribiendo' | 'respuesta'>('respuesta');
  const chat = useRef<HTMLDivElement>(null);
  const p = PREGUNTAS[i];

  const elegir = (n: number) => {
    setI(n);
    setPaso('pregunta');
  };

  useEffect(() => {
    if (paso === 'pregunta') { const t = setTimeout(() => setPaso('escribiendo'), 450); return () => clearTimeout(t); }
    if (paso === 'escribiendo') { const t = setTimeout(() => setPaso('respuesta'), 1100); return () => clearTimeout(t); }
  }, [paso]);

  useEffect(() => { chat.current?.scrollTo({ top: chat.current.scrollHeight, behavior: 'smooth' }); }, [paso, i]);

  return (
    <div className={s.agente}>
      <div className={s.telefono}>
        <div className={s.waBarra}>
          <img src="/img/logo.png" alt="" width={34} height={34} />
          <div><b>IAGRO</b><span>{paso === 'escribiendo' ? 'escribiendo…' : 'en línea'}</span></div>
        </div>
        <div className={s.waChat} ref={chat}>
          <span className={s.waFecha}>HOY</span>
          <div className={`${s.waYo} ${s.waEntra}`} key={`p${i}`}>{p.texto}<time>07:42 ✓✓</time></div>
          {paso === 'escribiendo' && <div className={`${s.waBot} ${s.waTipeo}`}><i /><i /><i /></div>}
          {paso === 'respuesta' && (
            <div className={`${s.waBot} ${s.waEntra}`} key={`r${i}`}>
              {p.respuesta.map((l, n) => <p key={n}>{negrita(l)}</p>)}
              <time>07:42</time>
            </div>
          )}
        </div>
        <div className={s.waOpciones}>
          {PREGUNTAS.map((x, n) => (
            <button key={x.texto} type="button" onClick={() => elegir(n)} className={n === i ? s.waOpcionSel : ''}>{x.boton}</button>
          ))}
        </div>
      </div>
      <a className={`${s.btn} ${s.btnWa}`} href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(p.texto)}`} target="_blank" rel="noopener">
        Probar «{p.texto}» en mi WhatsApp
      </a>
    </div>
  );
}
