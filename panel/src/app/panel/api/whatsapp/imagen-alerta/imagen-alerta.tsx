/**
 * Imagen genérica de las notificaciones (next/og, 1024 × 512: la proporción 2:1 que Android muestra entera al
 * desplegar la notificación). No lleva datos del pronóstico: invita a tocar para verlo en WhatsApp.
 */

export const ANCHO = 1024;
export const ALTO = 512;

export const TIPOS = ['lluvia', 'calor', 'helada', 'viento', 'pronostico'] as const;
export type TipoImagen = (typeof TIPOS)[number];

const ESTILO: Record<TipoImagen, { fondo: string; acento: string; titulo: string; sub: string }> = {
  lluvia: { fondo: 'linear-gradient(135deg, #1e3a5f 0%, #16263b 55%, #0d1724 100%)', acento: '#5fb4ff', titulo: 'ALERTA DE LLUVIA', sub: 'en tu zona' },
  calor: { fondo: 'linear-gradient(135deg, #7a2e0e 0%, #4a1c0a 55%, #2a0f06 100%)', acento: '#ffb347', titulo: 'ALERTA DE CALOR', sub: 'en tu zona' },
  helada: { fondo: 'linear-gradient(135deg, #1f4e66 0%, #143547 55%, #0b1f2b 100%)', acento: '#9fe3ff', titulo: 'ALERTA DE FRÍO', sub: 'en tu zona' },
  viento: { fondo: 'linear-gradient(135deg, #2f4a3c 0%, #1f3329 55%, #121e18 100%)', acento: '#a8e6c1', titulo: 'ALERTA DE VIENTO', sub: 'en tu zona' },
  pronostico: { fondo: 'linear-gradient(135deg, #24432f 0%, #16231c 55%, #0f1813 100%)', acento: '#5fcb76', titulo: 'TU PRONÓSTICO', sub: 'ya está listo' },
};

function Icono({ tipo, color }: { tipo: TipoImagen; color: string }) {
  const nube = <path d="M50 70h86a30 30 0 0 0 2-60 42 42 0 0 0-80 10 26 26 0 0 0-8 50z" fill="#ffffff" />;
  if (tipo === 'lluvia') {
    return (
      <svg width="300" height="300" viewBox="0 0 180 180">
        <g transform="translate(0,20)">{nube}</g>
        {[[52, 112], [82, 122], [112, 112], [142, 122], [67, 148], [97, 156], [127, 148]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y}l-8 16`} stroke={color} strokeWidth="9" strokeLinecap="round" />
        ))}
      </svg>
    );
  }
  if (tipo === 'calor') {
    return (
      <svg width="300" height="300" viewBox="0 0 180 180">
        <circle cx="90" cy="90" r="40" fill={color} />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <path key={i} d={`M${90 + Math.cos(a) * 56} ${90 + Math.sin(a) * 56}L${90 + Math.cos(a) * 78} ${90 + Math.sin(a) * 78}`} stroke={color} strokeWidth="10" strokeLinecap="round" />;
        })}
      </svg>
    );
  }
  if (tipo === 'helada') {
    return (
      <svg width="300" height="300" viewBox="0 0 180 180">
        {[0, 60, 120].map((g) => (
          <g key={g} transform={`rotate(${g} 90 90)`}>
            <path d="M90 20v140M90 40l-16-14M90 40l16-14M90 140l-16 14M90 140l16 14" stroke={color} strokeWidth="9" strokeLinecap="round" fill="none" />
          </g>
        ))}
      </svg>
    );
  }
  if (tipo === 'viento') {
    return (
      <svg width="300" height="300" viewBox="0 0 180 180">
        <path d="M20 70h100a20 20 0 1 0-20-20M20 100h130a20 20 0 1 1-20 20M20 130h70" stroke={color} strokeWidth="11" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  return (
    <svg width="300" height="300" viewBox="0 0 180 180">
      <circle cx="120" cy="60" r="30" fill="#ffd166" />
      <g transform="translate(-10,40)">{nube}</g>
      {[[60, 140], [95, 148], [130, 140]].map(([x, y], i) => <path key={i} d={`M${x} ${y}l-7 14`} stroke={color} strokeWidth="9" strokeLinecap="round" />)}
    </svg>
  );
}

export function ImagenAlerta({ tipo }: { tipo: TipoImagen }) {
  const e = ESTILO[tipo];
  return (
    <div style={{ width: ANCHO, height: ALTO, display: 'flex', alignItems: 'center', background: e.fondo, fontFamily: 'Inter', color: '#ffffff', padding: '0 56px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ display: 'flex', fontSize: 26, fontWeight: 600, opacity: 0.85 }}>IAGRO Clima</div>
        <div style={{ display: 'flex', fontSize: 72, fontWeight: 700, lineHeight: 1.02, marginTop: 18, color: e.acento, letterSpacing: -1 }}>{e.titulo}</div>
        <div style={{ display: 'flex', fontSize: 52, fontWeight: 700, lineHeight: 1.1 }}>{e.sub}</div>
        <div style={{
          display: 'flex', alignItems: 'center', alignSelf: 'flex-start', marginTop: 40, padding: '16px 28px', borderRadius: 40,
          background: '#25d366', color: '#08240f', fontSize: 30, fontWeight: 700,
        }}>
          Toca y míralo en WhatsApp
          <svg width="34" height="34" viewBox="0 0 24 24" style={{ marginLeft: 12 }}><path d="M5 11h11.2l-4.6-4.6L13 5l7 7-7 7-1.4-1.4 4.6-4.6H5z" fill="#08240f" /></svg>
        </div>
      </div>
      <div style={{ display: 'flex', width: 360, height: 360, borderRadius: 180, alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.08)' }}>
        <Icono tipo={tipo} color={e.acento} />
      </div>
    </div>
  );
}
