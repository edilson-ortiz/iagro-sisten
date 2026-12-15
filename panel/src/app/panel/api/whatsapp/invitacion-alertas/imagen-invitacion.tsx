/**
 * Imagen de la invitación a activar las alertas (next/og, 1200 × 630, mismo estilo que la tarjeta del pronóstico).
 * Izquierda: el mensaje. Derecha: un celular con la alerta tal como llega.
 */

export const ANCHO = 1200;
export const ALTO = 630;

const VERDE = '#2e9d45';
const CLARO = '#5fcb76';

function Campana({ t = 44, color = '#ffffff' }: { t?: number; color?: string }) {
  return (
    <svg width={t} height={t} viewBox="0 0 24 24">
      <path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1z" fill={color} />
    </svg>
  );
}

function Check() {
  return <svg width="26" height="26" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill={CLARO} /><path d="M10 15.6 6.9 12.5l-1.2 1.2L10 18l8.3-8.3-1.2-1.2z" fill="#0f2416" /></svg>;
}

function Gota({ x, y, t }: { x: number; y: number; t: number }) {
  return (
    <svg width={t} height={t * 1.4} viewBox="0 0 20 28" style={{ position: 'absolute', left: x, top: y }}>
      <path d="M10 0C10 0 0 12 0 18a10 10 0 0 0 20 0C20 12 10 0 10 0z" fill="rgba(95,203,118,0.22)" />
    </svg>
  );
}

export function ImagenInvitacion() {
  return (
    <div style={{
      width: ANCHO, height: ALTO, display: 'flex', position: 'relative', fontFamily: 'Inter',
      background: 'linear-gradient(135deg, #1d3326 0%, #16231c 55%, #0f1813 100%)', color: '#eef5ef',
    }}>
      <Gota x={560} y={40} t={26} /><Gota x={640} y={470} t={18} /><Gota x={90} y={520} t={22} /><Gota x={1110} y={60} t={20} /><Gota x={520} y={300} t={14} />

      {/* Mensaje */}
      <div style={{ display: 'flex', flexDirection: 'column', width: 640, padding: '56px 0 0 70px' }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 26, fontWeight: 600 }}>
          <div style={{ display: 'flex', width: 46, height: 46, borderRadius: 12, background: VERDE, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
            <Campana t={28} />
          </div>
          IAGRO <span style={{ color: CLARO, marginLeft: 8, fontWeight: 700 }}>Alertas</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 64, fontWeight: 700, lineHeight: 1.05, marginTop: 44, letterSpacing: -1 }}>
          <span>Te avisamos</span>
          <span>antes de que</span>
          <span style={{ color: CLARO }}>llueva en tu lote</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 34, fontSize: 27 }}>
          {['Aviso con sonido en tu celular', 'Gratis y sin descargar nada', 'Lo activas en 5 segundos'].map((t) => (
            <div key={t} style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
              <Check /><span style={{ marginLeft: 14 }}>{t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Celular con la alerta */}
      <div style={{
        display: 'flex', flexDirection: 'column', position: 'absolute', right: 80, top: 52, width: 400, height: 640,
        borderRadius: 54, background: '#0b120e', border: '10px solid #2b3a31', padding: '64px 18px 0',
        boxShadow: '0 30px 60px rgba(0,0,0,0.5)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', fontSize: 72, fontWeight: 300, color: '#dfe9e2' }}>18:00</div>
        <div style={{ display: 'flex', justifyContent: 'center', fontSize: 20, color: '#9fb2a6', marginBottom: 30 }}>martes, 15 de diciembre</div>

        <div style={{ display: 'flex', flexDirection: 'column', borderRadius: 24, background: 'rgba(255,255,255,0.96)', color: '#1b241f', padding: '16px 18px 14px', boxShadow: '0 12px 26px rgba(0,0,0,0.4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 16, color: '#66706a' }}>
            <div style={{ display: 'flex', width: 22, height: 22, borderRadius: 11, background: VERDE, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
              <Campana t={14} />
            </div>
            IAGRO Clima · ahora
          </div>
          <div style={{ display: 'flex', fontSize: 22, fontWeight: 700, marginTop: 8 }}>Mañana se viene lluvia fuerte</div>
          <div style={{ display: 'flex', fontSize: 19, color: '#38423c', marginTop: 4, lineHeight: 1.35 }}>Tu lote: 32 mm (85 %) desde las 15:00 · máx 31° · mín 21°</div>
          <div style={{ display: 'flex', marginTop: 12, paddingTop: 10, borderTop: '1px solid #e6ebe7', fontSize: 18, fontWeight: 700, color: VERDE }}>
            <span style={{ marginRight: 30 }}>Pronóstico</span><span>Radar</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', borderRadius: 20, background: 'rgba(255,255,255,0.12)', padding: '12px 16px', marginTop: 12, fontSize: 17, color: '#c9d6cd' }}>
          <span style={{ fontWeight: 600, color: '#eef5ef' }}>Viene calor fuerte el jueves</span>
          <span>Máxima de 37° en tu zona</span>
        </div>
      </div>
    </div>
  );
}
