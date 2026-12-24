import type { Ahora, DiaPronostico } from '@/lib/pronostico-wa';
import type { Mosaico } from '@/lib/mapa-satelital';

/**
 * Imagen del pronóstico para el encabezado del mensaje de WhatsApp (next/og → PNG, 1200 × 630).
 * Encabezado verde con el lugar, mapa satelital de fondo con el pin, recuadro "ahora", tabla de 7 días
 * (promedio de los modelos) y franja inferior. Satori solo entiende flexbox; los íconos van en SVG.
 */

export const ANCHO = 1200;
export const ALTO = 630;
const ALTO_CABECERA = 96;
const ALTO_PIE = 74;
export const CUERPO_ANCHO = ANCHO;
export const CUERPO_ALTO = ALTO - ALTO_CABECERA - ALTO_PIE;
/** Dónde va el pin dentro del cuerpo (a la izquierda, sobre el mapa) */
export const PIN_X = 245;
export const PIN_Y = 190;

const VERDE = 'linear-gradient(90deg, #0f4d2a 0%, #166534 45%, #1f7a3a 100%)';
const TEXTO = '#1f2a24';

type Tipo = 'sol' | 'luna' | 'parcial' | 'lluvia' | 'nube';

function Icono({ tipo, t }: { tipo: Tipo; t: number }) {
  const nube = (x: number, y: number, e: number, color: string) => (
    <path transform={`translate(${x} ${y}) scale(${e})`} d="M14 34h30a10 10 0 0 0 0-20 14 14 0 0 0-26-3A11 11 0 0 0 14 34z" fill={color} />
  );
  if (tipo === 'luna') {
    return <svg width={t} height={t} viewBox="0 0 64 64"><path d="M40 8a24 24 0 1 0 16 38A19 19 0 0 1 40 8z" fill="#3949ab" /></svg>;
  }
  if (tipo === 'lluvia') {
    return (
      <svg width={t} height={t} viewBox="0 0 64 64">
        {nube(4, 4, 1.05, '#7b8b97')}
        <path d="M20 46l-4 9M32 46l-4 9M44 46l-4 9" stroke="#1e6fe0" strokeWidth="4.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (tipo === 'nube') return <svg width={t} height={t} viewBox="0 0 64 64">{nube(4, 10, 1.05, '#9aa8b2')}</svg>;
  if (tipo === 'parcial') {
    return (
      <svg width={t} height={t} viewBox="0 0 64 64">
        <circle cx="24" cy="22" r="12" fill="#f9b417" />
        {[200, 245, 290, 335, 20].map((g) => {
          const r = (g * Math.PI) / 180;
          return <line key={g} x1={24 + Math.cos(r) * 16} y1={22 + Math.sin(r) * 16} x2={24 + Math.cos(r) * 21} y2={22 + Math.sin(r) * 21} stroke="#f9b417" strokeWidth="3.5" strokeLinecap="round" />;
        })}
        {nube(10, 14, 0.95, '#b8c4cc')}
      </svg>
    );
  }
  return (
    <svg width={t} height={t} viewBox="0 0 64 64">
      <circle cx="32" cy="32" r="12" fill="#f9b417" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((g) => {
        const r = (g * Math.PI) / 180;
        return <line key={g} x1={32 + Math.cos(r) * 18} y1={32 + Math.sin(r) * 18} x2={32 + Math.cos(r) * 25} y2={32 + Math.sin(r) * 25} stroke="#f9b417" strokeWidth="4" strokeLinecap="round" />;
      })}
    </svg>
  );
}

const tipoDia = (d: DiaPronostico): Tipo =>
  d.mm >= 1 ? 'lluvia' : d.mm > 0 || d.prob >= 30 ? 'parcial' : d.parcial === 'Esta noche' ? 'luna' : 'sol';

function tipoAhora(a: Ahora): Tipo {
  const c = (a.condicion ?? '').toLowerCase();
  const noche = (() => { const h = Number(String(a.hora ?? '').slice(0, 2)); return Number.isFinite(h) && (h >= 19 || h < 6); })();
  if (/lluv|llovizn|tormenta|chubasc/.test(c) || a.lluvia > 0.2) return 'lluvia';
  if (/cubierto|nublado(?! parcial)/.test(c)) return 'nube';
  if (/nub|parcial/.test(c)) return noche ? 'nube' : 'parcial';
  return noche ? 'luna' : 'sol';
}

/** Triángulo hacia donde sopla el viento (la API da de dónde viene: N = 0°) */
function Flecha({ grados, t = 16, color = TEXTO }: { grados: number | null; t?: number; color?: string }) {
  if (grados == null) return null;
  return (
    <svg width={t} height={t} viewBox="0 0 20 20" style={{ marginRight: 8 }}>
      <g transform={`rotate(${(grados + 180) % 360} 10 10)`}><path d="M10 2 L17 17 L3 17 Z" fill={color} /></g>
    </svg>
  );
}

function Mapa({ mosaico }: { mosaico: Mosaico[] | null }) {
  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: CUERPO_ANCHO, height: CUERPO_ALTO, overflow: 'hidden', background: '#3d5a3a' }}>
      {mosaico?.map((t) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={`${t.left},${t.top}`} src={t.src} width={256} height={256} style={{ position: 'absolute', left: t.left, top: t.top }} alt="" />
      ))}
      {/* Pin azul con el óvalo del lote */}
      <div style={{ display: 'flex', position: 'absolute', left: PIN_X - 95, top: PIN_Y - 40, width: 190, height: 80, borderRadius: '50%', border: '3px solid rgba(255,255,255,0.9)', background: 'rgba(255,255,255,0.18)' }} />
      <svg width="64" height="84" viewBox="0 0 44 58" style={{ position: 'absolute', left: PIN_X - 32, top: PIN_Y - 82 }}>
        <path d="M22 56 C9 38 3 29 3 20 A19 19 0 0 1 41 20 C41 29 35 38 22 56Z" fill="#1565d8" stroke="#ffffff" strokeWidth="2.5" />
        <circle cx="22" cy="20" r="7.5" fill="#ffffff" />
      </svg>
    </div>
  );
}

const ANCHOS = { dia: 150, temp: 214, lluvia: 118, prob: 98, viento: 126 };   // suman el ancho de la tabla (706)

function Th({ ancho, children, izquierda = false }: { ancho: number; children: React.ReactNode; izquierda?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: izquierda ? 'flex-start' : 'center', width: ancho, paddingLeft: izquierda ? 16 : 0, color: '#ffffff', fontSize: 19, fontWeight: 700 }}>
      {children}
    </div>
  );
}
function Td({ ancho, children, izquierda = false }: { ancho: number; children: React.ReactNode; izquierda?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: izquierda ? 'flex-start' : 'center', width: ancho, paddingLeft: izquierda ? 18 : 0, color: TEXTO, fontSize: 20 }}>
      {children}
    </div>
  );
}

// Portugués (Brasil): días, partes del día y rótulos
const CORTO_PT: Record<string, string> = { Dom: 'Dom', Lun: 'Seg', Mar: 'Ter', Mié: 'Qua', Jue: 'Qui', Vie: 'Sex', Sáb: 'Sáb' };
const parcialPt = (x: string) => x.replace('Esta noche', 'Esta noite').replace('Hoy', 'Hoje').replace(' y ', ' e ')
  .replace('mañana', 'manhã').replace('noche', 'noite');
const TXT = {
  es: { general: 'Santa Cruz (general) · envía tu ubicación', actualizado: 'Actualizado', ahora: 'Ahora', viento: 'Viento', prob: 'Prob. lluvia', hoyLluvia: 'Lluvia hoy',
    dia: 'Día', temp: 'Temp. Mín / Máx', lluvia: 'Lluvia', probCorta: 'Prob.', vientoCol: 'Viento', hoy: 'Hoy', lema: 'Tecnología IAgro, al servicio del agricultor', confiable: 'Pronóstico confiable para tu campo' },
  pt: { general: 'Envie sua localização', actualizado: 'Atualizado', ahora: 'Agora', viento: 'Vento', prob: 'Prob. chuva', hoyLluvia: 'Chuva hoje',
    dia: 'Dia', temp: 'Temp. Mín / Máx', lluvia: 'Chuva', probCorta: 'Prob.', vientoCol: 'Vento', hoy: 'Hoje', lema: 'Tecnologia IAgro, a serviço do produtor', confiable: 'Previsão confiável para sua lavoura' },
};

const mmTxt = (v: number) => (v <= 0 ? '-' : v >= 1 ? `${Math.round(v)} mm` : `${v.toFixed(1)} mm`);

export function ImagenTarjeta({ dias, ahora, lugar, general, lat, lon, mosaico = null, idioma = 'es' }: {
  dias: DiaPronostico[]; ahora: Ahora | null; lugar: string; general: boolean; lat: number; lon: number; mosaico?: Mosaico[] | null; idioma?: 'es' | 'pt';
}) {
  const tx = TXT[idioma];
  const pt = idioma === 'pt';
  const semana = dias.slice(0, 7);
  const alto = Math.floor((CUERPO_ALTO - 36 - 50) / 7);
  const actualizado = new Date().toLocaleString('es-BO', {
    timeZone: 'America/La_Paz', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  // La condición del cielo viene en español de la API: en portugués va "Agora"
  const condicion = ahora?.condicion && !pt ? ahora.condicion.charAt(0).toUpperCase() + ahora.condicion.slice(1) : '';
  const hoy = dias[0];

  return (
    <div style={{ width: ANCHO, height: ALTO, display: 'flex', flexDirection: 'column', fontFamily: 'Inter', background: '#0f4d2a' }}>
      {/* Encabezado */}
      <div style={{ display: 'flex', alignItems: 'center', height: ALTO_CABECERA, padding: '0 28px', background: VERDE, borderBottom: '2px solid rgba(255,255,255,0.18)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, borderRadius: 14, background: 'linear-gradient(135deg, #8fdc5a, #2f9e44)' }}>
          <svg width="36" height="36" viewBox="0 0 40 40">
            <path d="M33 5C18 5 7 13 7 26c0 3 1 6 2 8 2-9 9-16 18-19-7 5-12 11-14 20 13 2 22-8 22-22 0-3-1-6-2-8z" fill="#ffffff" />
          </svg>
        </div>
        <div style={{ display: 'flex', fontSize: 46, fontWeight: 700, color: '#ffffff', marginLeft: 14, letterSpacing: -1 }}>Iagro</div>
        <div style={{ display: 'flex', width: 2, height: 54, background: 'rgba(255,255,255,0.35)', margin: '0 26px' }} />
        <svg width="30" height="38" viewBox="0 0 24 30">
          <path d="M12 29C5 20 2 15 2 10a10 10 0 0 1 20 0c0 5-3 10-10 19z" fill="#ffffff" />
          <circle cx="12" cy="10" r="4" fill="#166534" />
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 12, flex: 1 }}>
          <div style={{ display: 'flex', fontSize: 28, fontWeight: 700, color: '#ffffff' }}>{lugar}</div>
          <div style={{ display: 'flex', fontSize: 18, color: 'rgba(255,255,255,0.82)' }}>
            {general ? tx.general : `${lat.toFixed(4)}, ${lon.toFixed(4)}`}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', padding: '10px 20px', borderRadius: 30, border: '2px solid rgba(255,255,255,0.55)', background: 'rgba(0,0,0,0.12)' }}>
          <svg width="26" height="26" viewBox="0 0 24 24" style={{ marginRight: 10 }}>
            <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3" stroke="#ffffff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M18 2v5h-5M6 22v-5h5" stroke="#ffffff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ display: 'flex', fontSize: 20, fontWeight: 600, color: '#ffffff' }}>{tx.actualizado}: {actualizado}</div>
        </div>
      </div>

      {/* Cuerpo: mapa de fondo, recuadro "ahora" y tabla */}
      <div style={{ display: 'flex', position: 'relative', width: CUERPO_ANCHO, height: CUERPO_ALTO }}>
        <Mapa mosaico={mosaico} />

        {ahora && (
          <div style={{
            display: 'flex', alignItems: 'center', position: 'absolute', left: 22, bottom: 20, width: 418, height: 132,
            borderRadius: 16, background: 'rgba(14, 24, 18, 0.78)', border: '1px solid rgba(255,255,255,0.18)', padding: '0 18px',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', width: 196 }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Icono tipo={tipoAhora(ahora)} t={58} />
                <div style={{ display: 'flex', fontSize: 52, fontWeight: 700, color: '#ffffff', marginLeft: 8 }}>{ahora.temp ?? '–'}°C</div>
              </div>
              <div style={{ display: 'flex', fontSize: 17, color: 'rgba(255,255,255,0.9)', marginTop: 4 }}>{condicion || tx.ahora}</div>
            </div>
            <div style={{ display: 'flex', width: 2, height: 92, background: 'rgba(255,255,255,0.3)', margin: '0 16px' }} />
            <div style={{ display: 'flex', flexDirection: 'column', fontSize: 18, color: '#ffffff' }}>
              <div style={{ display: 'flex', marginBottom: 6 }}>{tx.viento}: {ahora.viento ?? '–'} km/h</div>
              <div style={{ display: 'flex', marginBottom: 6 }}>{tx.prob}: {ahora.prob ?? '–'}%</div>
              <div style={{ display: 'flex' }}>{tx.hoyLluvia}: {mmTxt(hoy?.mm ?? 0) === '-' ? '0 mm' : mmTxt(hoy.mm)}</div>
            </div>
          </div>
        )}

        <div style={{
          display: 'flex', flexDirection: 'column', position: 'absolute', left: 470, top: 18, width: 706, height: CUERPO_ALTO - 36,
          borderRadius: 16, overflow: 'hidden', background: '#ffffff', boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
        }}>
          <div style={{ display: 'flex', height: 50, background: VERDE }}>
            <Th ancho={ANCHOS.dia} izquierda>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 7, background: 'rgba(255,255,255,0.22)', marginRight: 10 }}>
                <svg width="16" height="16" viewBox="0 0 40 40"><path d="M33 5C18 5 7 13 7 26c0 3 1 6 2 8 2-9 9-16 18-19-7 5-12 11-14 20 13 2 22-8 22-22 0-3-1-6-2-8z" fill="#ffffff" /></svg>
              </div>
              {tx.dia}
            </Th>
            <Th ancho={ANCHOS.temp}>{tx.temp}</Th>
            <Th ancho={ANCHOS.lluvia}>{tx.lluvia}</Th>
            <Th ancho={ANCHOS.prob}>{tx.probCorta}</Th>
            <Th ancho={ANCHOS.viento}>{tx.vientoCol}</Th>
          </div>
          {semana.map((d, i) => (
            <div key={d.fecha} style={{ display: 'flex', height: alto, background: i % 2 ? '#f2f6f3' : '#ffffff', borderTop: i ? '1px solid #e3e9e5' : 'none' }}>
              <Td ancho={ANCHOS.dia} izquierda>{d.parcial ? (pt ? parcialPt(d.parcial) : d.parcial) : i === 0 ? `${tx.hoy} ${d.ddmm}` : `${pt ? CORTO_PT[d.corto] ?? d.corto : d.corto} ${d.ddmm}`}</Td>
              <Td ancho={ANCHOS.temp}>
                <Icono tipo={tipoDia(d)} t={34} />
                <span style={{ marginLeft: 10, color: (d.max ?? 0) >= 38 ? '#c0392b' : TEXTO }}>{d.min ?? '–'}° / {d.max ?? '–'}°</span>
              </Td>
              <Td ancho={ANCHOS.lluvia}>{mmTxt(d.mm)}</Td>
              <Td ancho={ANCHOS.prob}>{d.mm > 0 && d.prob ? `${d.prob}%` : '-'}</Td>
              <Td ancho={ANCHOS.viento}><Flecha grados={d.dir45} />{d.viento} km/h</Td>
            </div>
          ))}
        </div>
      </div>

      {/* Franja inferior */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: ALTO_PIE, padding: '0 30px', background: VERDE, borderTop: '2px solid rgba(255,255,255,0.18)' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <svg width="40" height="44" viewBox="0 0 40 44">
            <path d="M20 44V12" stroke="#f2c94c" strokeWidth="3" strokeLinecap="round" />
            {[14, 21, 28].map((y) => (
              <g key={y}>
                <path d={`M20 ${y} C12 ${y - 2} 9 ${y - 8} 10 ${y - 12} C16 ${y - 10} 19 ${y - 6} 20 ${y}Z`} fill="#f2c94c" />
                <path d={`M20 ${y} C28 ${y - 2} 31 ${y - 8} 30 ${y - 12} C24 ${y - 10} 21 ${y - 6} 20 ${y}Z`} fill="#e0b13a" />
              </g>
            ))}
            <path d="M20 12 C17 8 18 3 20 0 C22 3 23 8 20 12Z" fill="#f2c94c" />
          </svg>
          <div style={{ display: 'flex', fontSize: 24, fontStyle: 'italic', fontWeight: 500, color: '#ffffff', marginLeft: 14 }}>{tx.lema}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <svg width="34" height="30" viewBox="0 0 34 30" style={{ marginRight: 12 }}>
            <rect x="2" y="18" width="7" height="12" rx="1.5" fill="#ffffff" />
            <rect x="13" y="10" width="7" height="20" rx="1.5" fill="#ffffff" />
            <rect x="24" y="2" width="7" height="28" rx="1.5" fill="#ffffff" />
          </svg>
          <div style={{ display: 'flex', fontSize: 21, fontWeight: 600, color: '#ffffff' }}>{tx.confiable}</div>
        </div>
      </div>
    </div>
  );
}
