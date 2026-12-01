import type { DiaPronostico } from '@/lib/pronostico-wa';
import type { Mosaico } from '@/lib/mapa-satelital';

/**
 * Imagen del pronóstico de 7 días para el encabezado del mensaje de WhatsApp (next/og → PNG), en forma de tabla.
 * Satori solo entiende flexbox; la fuente incluida no tiene emojis: los íconos van en SVG.
 */

export const ANCHO = 900;
export const ALTO = 840;

export const VERDE = '#1f7a4d';
export const AZUL = '#1565c0';

export function Icono({ d, tamano = 56 }: { d: DiaPronostico; tamano?: number }) {
  const t = tamano;
  if (d.mm >= 1) {
    return (
      <svg width={t} height={t} viewBox="0 0 64 64">
        <path d="M18 40h30a11 11 0 0 0 0-22 15 15 0 0 0-28-3 12 12 0 0 0-2 25z" fill="#90a4ae" />
        <path d="M22 46l-4 9M34 46l-4 9M46 46l-4 9" stroke="#1e88e5" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  if (d.mm > 0) {
    return (
      <svg width={t} height={t} viewBox="0 0 64 64">
        <circle cx="22" cy="22" r="11" fill="#fbc02d" />
        <path d="M24 44h24a10 10 0 0 0 0-20 13 13 0 0 0-24-2 11 11 0 0 0 0 22z" fill="#b0bec5" />
        <path d="M36 49l-3 7" stroke="#1e88e5" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }
  if (d.parcial === 'Esta noche') {
    return (
      <svg width={t} height={t} viewBox="0 0 64 64">
        <path d="M40 10a22 22 0 1 0 14 34A18 18 0 0 1 40 10z" fill="#5c6bc0" />
      </svg>
    );
  }
  const calor = (d.max ?? 0) >= 38;
  const color = calor ? '#ef6c00' : '#fbc02d';
  return (
    <svg width={t} height={t} viewBox="0 0 64 64">
      <circle cx="32" cy="32" r="13" fill={color} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((g) => {
        const r = (g * Math.PI) / 180;
        return <line key={g} x1={32 + Math.cos(r) * 19} y1={32 + Math.sin(r) * 19} x2={32 + Math.cos(r) * 27} y2={32 + Math.sin(r) * 27} stroke={color} strokeWidth="4" strokeLinecap="round" />;
      })}
    </svg>
  );
}

export const MAPA_ANCHO = 260;
export const MAPA_ALTO = 180;

/** Pin rojo con borde blanco y sombra; la punta queda justo en (x, y) */
function Pin({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <svg width="44" height="58" viewBox="0 0 44 58" style={{ position: 'absolute', left: x - 22, top: y - 56 }}>
      <ellipse cx="22" cy="55" rx="9" ry="3" fill="rgba(0,0,0,0.35)" />
      <path d="M22 54 C9 38 3 29 3 20 A19 19 0 0 1 41 20 C41 29 35 38 22 54Z" fill={color} stroke="#ffffff" strokeWidth="3.5" />
      <circle cx="22" cy="20" r="7" fill="#ffffff" />
    </svg>
  );
}

/**
 * Arriba a la izquierda: el lugar del pronóstico. Con mosaicos, mapa satelital real centrado en la ubicación
 * con su pin; sin mosaicos (no se pudieron bajar), un mapa dibujado.
 */
export function Mapa({ general, mosaico }: { general: boolean; mosaico: Mosaico[] | null }) {
  const color = general ? '#7a8580' : '#e53935';
  if (mosaico) {
    return (
      <div style={{
        display: 'flex', position: 'relative', width: MAPA_ANCHO, height: MAPA_ALTO, overflow: 'hidden',
        borderRadius: 16, border: '3px solid #ffffff', boxShadow: '0 2px 8px rgba(0,0,0,0.25)', flexShrink: 0,
      }}>
        {mosaico.map((t) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={`${t.left},${t.top}`} src={t.src} width={256} height={256} style={{ position: 'absolute', left: t.left, top: t.top }} alt="" />
        ))}
        {!general && <div style={{ display: 'flex', position: 'absolute', left: MAPA_ANCHO / 2 - 34, top: MAPA_ALTO / 2 - 34, width: 68, height: 68, borderRadius: 34, border: '3px solid rgba(255,255,255,0.85)', background: 'rgba(229,57,53,0.18)' }} />}
        <Pin x={MAPA_ANCHO / 2} y={MAPA_ALTO / 2} color={color} />
        <div style={{
          display: 'flex', position: 'absolute', left: 8, bottom: 8, padding: '3px 10px', borderRadius: 12,
          background: 'rgba(255,255,255,0.92)', color: general ? '#5e6b65' : '#c62828', fontSize: 16,
        }}>
          {general ? 'Santa Cruz' : 'Tu ubicación'}
        </div>
        <div style={{ display: 'flex', position: 'absolute', right: 6, bottom: 4, fontSize: 10, color: 'rgba(255,255,255,0.85)' }}>Esri</div>
      </div>
    );
  }
  const pin = color;
  return (
    <svg width="150" height="130" viewBox="0 0 150 130">
      <rect width="150" height="130" rx="14" fill="#cfe3c4" />
      <path d="M0 82 C45 68 90 104 150 80" stroke="#9cc3e6" strokeWidth="7" fill="none" />
      <path d="M32 0 L84 130" stroke="#ffffff" strokeWidth="5" />
      <path d="M0 46 L150 56" stroke="#ffffff" strokeWidth="4" />
      <circle cx="75" cy="65" r="34" fill={general ? 'rgba(120,120,120,0.18)' : 'rgba(229,57,53,0.18)'} />
      <path d="M75 86 C61 68 61 50 75 50 C89 50 89 68 75 86Z" fill={pin} stroke="#ffffff" strokeWidth="3" />
      <circle cx="75" cy="61" r="5" fill="#ffffff" />
    </svg>
  );
}


/** Flecha hacia donde sopla el viento (la API da de dónde viene: N = 0°) */
export function Flecha({ grados }: { grados: number | null }) {
  if (grados == null) return null;
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" style={{ marginRight: 6 }}>
      <g transform={`rotate(${(grados + 180) % 360} 12 12)`}>
        <path d="M12 2 L19 17 L12 13 L5 17 Z" fill="#455a64" />
      </g>
    </svg>
  );
}

// Nombres que ve el cliente (no se publican los nombres comerciales de las fuentes)
export const NOMBRE_FUENTE: Record<string, string> = { ventusky: 'IAGRO', windy: 'ECMWF', foreca: 'LIBRE' };

// Columnas de la tabla: ancho en px (suman el ancho útil de 844)
const COLUMNAS = [
  { titulo: 'Día', ancho: 150, alinear: 'flex-start' },
  { titulo: 'Clima', ancho: 60, alinear: 'center' },
  { titulo: 'Mín / Máx', ancho: 130, alinear: 'center' },
  { titulo: 'Lluvia', ancho: 105, alinear: 'center' },
  { titulo: 'Prob.', ancho: 75, alinear: 'center' },
  { titulo: 'Cuándo', ancho: 105, alinear: 'center' },
  { titulo: 'Viento km/h', ancho: 125, alinear: 'center' },
  { titulo: 'Ráfaga', ancho: 94, alinear: 'center' },
] as const;

function Celda({ i, children, color, tamano = 21 }: { i: number; children: React.ReactNode; color?: string; tamano?: number }) {
  const c = COLUMNAS[i];
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: c.alinear, width: c.ancho, fontSize: tamano, color: color ?? '#1d2622', paddingLeft: i === 0 ? 16 : 0 }}>
      {children}
    </div>
  );
}

export function ImagenPronostico({ dias, fuentes = [], lugar, general, lat, lon, mosaico = null }: {
  dias: DiaPronostico[]; fuentes?: string[]; lugar: string; general: boolean; lat: number; lon: number; mosaico?: Mosaico[] | null;
}) {
  const semana = dias.slice(0, 7);
  const proxima = dias.find((d) => d.mm >= 1);
  const lluvia = proxima
    ? `Lluvia estimada: ${proxima.nombre.toLowerCase()} ${proxima.ddmm}${proxima.inicio ? ` desde las ${proxima.inicio}` : ''} · ~${Math.round(proxima.mm)} mm${proxima.prob ? ` (${proxima.prob}%)` : ''}`
    : 'Sin lluvias importantes en los próximos días';
  const actualizado = new Date().toLocaleString('es-BO', {
    timeZone: 'America/La_Paz', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const nombres = fuentes.map((f) => NOMBRE_FUENTE[f] ?? f);
  const origen = nombres.length > 1
    ? `Promedio de ${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`
    : nombres.length ? `Fuente: ${nombres[0]}` : 'Pronóstico IAGRO';
  const mm = (v: number) => (v >= 1 ? `${Math.round(v)} mm` : `${v.toFixed(1)} mm`);

  return (
    <div style={{ width: ANCHO, height: ALTO, display: 'flex', flexDirection: 'column', background: '#f4f8f5', padding: 28, color: '#1d2622' }}>
      {/* Encabezado: dónde es el pronóstico */}
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <Mapa general={general} mosaico={mosaico} />
        <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 24, flex: 1 }}>
          <div style={{ display: 'flex', fontSize: 38, color: '#1d2622' }}>{lugar}</div>
          <div style={{ display: 'flex', fontSize: 20, color: '#5e6b65', marginTop: 2 }}>
            {general ? 'Santa Cruz (general)' : `${lat.toFixed(4)}, ${lon.toFixed(4)}`}
          </div>
          <div style={{ display: 'flex', fontSize: 21, color: proxima ? AZUL : '#2e7d32', marginTop: 10 }}>{lluvia}</div>
          <div style={{ display: 'flex', marginTop: 12 }}>
            <div style={{
              display: 'flex', fontSize: 18, padding: '5px 16px', borderRadius: 20,
              background: general ? '#fff3e0' : '#e7f4ec', color: general ? '#b54708' : VERDE,
            }}>
              {general ? 'Ubicación general · envía la tuya' : 'Según tu ubicación'}
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de 7 días */}
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 22, borderRadius: 14, overflow: 'hidden', border: '2px solid #dfe7e2', background: '#ffffff' }}>
        <div style={{ display: 'flex', height: 46, background: VERDE }}>
          {COLUMNAS.map((c, i) => <Celda key={c.titulo} i={i} color="#ffffff" tamano={17}>{c.titulo}</Celda>)}
        </div>
        {semana.map((d, i) => {
          const llueve = d.mm >= 1;
          const fondo = llueve ? '#e3f0ff' : i % 2 ? '#f7faf8' : '#ffffff';
          return (
            <div key={d.fecha} style={{ display: 'flex', height: 70, background: fondo, borderTop: i ? '1px solid #e6ece8' : 'none' }}>
              <Celda i={0}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', fontSize: d.parcial ? 19 : 22 }}>{d.parcial ?? (i === 0 ? 'Hoy' : d.nombre)}</div>
                  <div style={{ display: 'flex', fontSize: 15, color: '#6b7771' }}>{i === 0 ? d.ddmm : `${d.corto} ${d.ddmm}`}</div>
                </div>
              </Celda>
              <Celda i={1}><Icono d={d} tamano={44} /></Celda>
              <Celda i={2}>
                <span style={{ color: '#6b7771' }}>{d.min ?? '–'}°</span>
                <span style={{ color: '#9aa5a0', margin: '0 6px' }}>/</span>
                <span style={{ color: (d.max ?? 0) >= 38 ? '#c0392b' : '#1d2622' }}>{d.max ?? '–'}°</span>
              </Celda>
              <Celda i={3} color={d.mm > 0 ? AZUL : '#b5bfba'}>{d.mm > 0 ? mm(d.mm) : '–'}</Celda>
              <Celda i={4} color={d.mm > 0 && d.prob ? AZUL : '#b5bfba'}>{d.mm > 0 && d.prob ? `${d.prob}%` : '–'}</Celda>
              <Celda i={5} color={d.mm > 0 ? '#37474f' : '#b5bfba'} tamano={18}>{d.mm > 0 && d.tramo ? d.tramo : '–'}</Celda>
              <Celda i={6}>
                <Flecha grados={d.dir45} />
                <span>{d.viento}</span>
                <span style={{ fontSize: 15, color: '#6b7771', marginLeft: 6 }}>{d.dir}</span>
              </Celda>
              <Celda i={7} color={(d.rafaga ?? 0) >= 60 ? '#e65100' : '#37474f'}>{d.rafaga ?? '–'}</Celda>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: 16, color: '#8a958f' }}>
        <div style={{ display: 'flex', color: VERDE }}>IAGRO 360 · Pronóstico de 7 días</div>
        <div style={{ display: 'flex' }}>{origen} · Actualizado {actualizado}</div>
      </div>
    </div>
  );
}
