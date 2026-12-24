import s from './inicio.module.css';

/** Planta de soya (silueta): tallo y hojas trifoliadas */
function Planta({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 40 60" aria-hidden="true">
      <path d="M20 60 C20 45 21 30 20 12" stroke={color} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <g fill={color}>
        <ellipse cx="11" cy="36" rx="8" ry="4" transform="rotate(-25 11 36)" />
        <ellipse cx="29" cy="32" rx="8" ry="4" transform="rotate(25 29 32)" />
        <ellipse cx="12" cy="22" rx="7" ry="3.6" transform="rotate(-35 12 22)" />
        <ellipse cx="28" cy="19" rx="7" ry="3.6" transform="rotate(35 28 19)" />
        <ellipse cx="20" cy="9" rx="4" ry="7" />
      </g>
    </svg>
  );
}

const FILAS = [
  { n: 22, color: '#3f6f2a', alto: 34, abajo: 70 },
  { n: 16, color: '#5a9a35', alto: 48, abajo: 34 },
  { n: 11, color: '#7cb342', alto: 66, abajo: -4 },
];

/** Campo sembrado al pie de la portada: surcos en perspectiva y plantas que se mecen con el viento */
export function Campo() {
  return (
    <div className={s.campo} aria-hidden="true">
      <svg className={s.surcos} viewBox="0 0 1440 160" preserveAspectRatio="none">
        <defs>
          <linearGradient id="suelo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2c4a1f" />
            <stop offset="1" stopColor="#1a2c14" />
          </linearGradient>
        </defs>
        <path d="M0 40 Q360 0 720 22 T1440 30 V160 H0 Z" fill="url(#suelo)" />
        {Array.from({ length: 13 }, (_, i) => {
          const x = i * 120;
          return <path key={i} d={`M${720 + (x - 720) * 0.25} 24 L${x} 160`} stroke="rgba(148,204,82,0.16)" strokeWidth="2" />;
        })}
      </svg>
      {FILAS.map((f, fi) => (
        <div key={fi} className={s.filaPlantas} style={{ bottom: f.abajo }}>
          {Array.from({ length: f.n }, (_, i) => (
            <span
              key={i}
              className={s.planta}
              style={{ height: f.alto, animationDelay: `${-((i * 0.53 + fi * 0.3) % 4)}s`, animationDuration: `${3.4 + (i % 4) * 0.4}s` }}
            >
              <Planta color={f.color} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
