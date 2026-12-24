'use client';

import { useEffect, useState } from 'react';
import s from './inicio.module.css';

/**
 * Frase que se escribe y se borra sola (efecto máquina de escribir). El servidor muestra la primera
 * frase completa; los lectores de pantalla leen la lista completa una sola vez.
 */
export function TextoRotativo({ frases }: { frases: string[] }) {
  const [i, setI] = useState(0);
  const [largo, setLargo] = useState(frases[0].length);
  const [borrando, setBorrando] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLargo(999);
      const t = setInterval(() => setI((x) => (x + 1) % frases.length), 3000);
      return () => clearInterval(t);
    }
    const frase = frases[i];
    let espera = borrando ? 28 : 55;
    if (!borrando && largo === frase.length) espera = 2200;
    if (borrando && largo === 0) espera = 250;
    const t = setTimeout(() => {
      if (!borrando && largo === frase.length) setBorrando(true);
      else if (borrando && largo === 0) {
        setBorrando(false);
        setI((x) => (x + 1) % frases.length);
      } else setLargo((l) => l + (borrando ? -1 : 1));
    }, espera);
    return () => clearTimeout(t);
  }, [i, largo, borrando, frases]);

  const frase = frases[i];
  return (
    <>
      <span className={s.ocultoLector}>{frases.join(', ')}</span>
      <span className={s.rotativo} aria-hidden="true">
        {frase.slice(0, Math.min(largo, frase.length))}
        <i className={s.cursor} />
      </span>
    </>
  );
}
