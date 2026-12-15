/**
 * Imagen de la invitación a activar las alertas (next/og). Vertical 1080 × 1350 (4:5): es lo más alto que
 * WhatsApp muestra entero en el chat, así se lee sin abrirla. Arriba el mensaje, al medio la alerta tal como
 * llega al celular y abajo la llamada a tocar el enlace.
 */

export const ANCHO = 1080;
export const ALTO = 1350;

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
  return <svg width="44" height="44" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill={CLARO} /><path d="M10 15.6 6.9 12.5l-1.2 1.2L10 18l8.3-8.3-1.2-1.2z" fill="#0f2416" /></svg>;
}

function Gota({ x, y, t }: { x: number; y: number; t: number }) {
  return (
    <svg width={t} height={t * 1.4} viewBox="0 0 20 28" style={{ position: 'absolute', left: x, top: y }}>
      <path d="M10 0C10 0 0 12 0 18a10 10 0 0 0 20 0C20 12 10 0 10 0z" fill="rgba(95,203,118,0.2)" />
    </svg>
  );
}

function Flecha() {
  return <svg width="56" height="56" viewBox="0 0 24 24"><path d="M11 4h2v12l5.5-5.5 1.4 1.4L12 19.8l-7.9-7.9 1.4-1.4L11 16z" fill="#0f2416" /></svg>;
}

export function ImagenInvitacion({ boton = false }: { boton?: boolean }) {
  return (
    <div style={{
      width: ANCHO, height: ALTO, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative',
      fontFamily: 'Inter', color: '#eef5ef', padding: '70px 70px 0',
      background: 'linear-gradient(180deg, #24432f 0%, #16231c 50%, #0f1813 100%)',
    }}>
      <Gota x={90} y={300} t={30} /><Gota x={950} y={250} t={26} /><Gota x={60} y={880} t={22} /><Gota x={980} y={830} t={30} /><Gota x={880} y={90} t={18} />

      <div style={{ display: 'flex', alignItems: 'center', fontSize: 40, fontWeight: 600 }}>
        <div style={{ display: 'flex', width: 72, height: 72, borderRadius: 18, background: VERDE, alignItems: 'center', justifyContent: 'center', marginRight: 20 }}>
          <Campana t={44} />
        </div>
        IAGRO <span style={{ color: CLARO, marginLeft: 12, fontWeight: 700 }}>Alertas</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 92, fontWeight: 700, lineHeight: 1.04, marginTop: 50, letterSpacing: -2 }}>
        <span>Te avisamos antes</span>
        <span>de que <span style={{ color: CLARO, marginLeft: 22 }}>llueva</span></span>
        <span style={{ color: CLARO }}>en tu lote</span>
      </div>

      {/* La alerta tal como llega */}
      <div style={{
        display: 'flex', flexDirection: 'column', width: 900, marginTop: 56, borderRadius: 36, background: 'rgba(255,255,255,0.97)',
        color: '#1b241f', padding: '28px 34px 24px', boxShadow: '0 24px 50px rgba(0,0,0,0.45)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 28, color: '#66706a' }}>
          <div style={{ display: 'flex', width: 40, height: 40, borderRadius: 20, background: VERDE, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
            <Campana t={24} />
          </div>
          IAGRO Clima · ahora
        </div>
        <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, marginTop: 14 }}>Mañana se viene lluvia fuerte</div>
        <div style={{ display: 'flex', fontSize: 34, color: '#38423c', marginTop: 8, lineHeight: 1.35 }}>Tu lote: 32 mm (85 %) desde las 15:00 · máx 31° · mín 21°</div>
        <div style={{ display: 'flex', marginTop: 20, paddingTop: 18, borderTop: '2px solid #e6ebe7', fontSize: 32, fontWeight: 700, color: VERDE }}>
          <span style={{ marginRight: 60 }}>Pronóstico</span><span>Radar</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', width: 900, marginTop: 50, fontSize: 40 }}>
        {['Aviso con sonido en tu celular', 'Gratis y sin descargar nada', 'Lo activas en 5 segundos'].map((t) => (
          <div key={t} style={{ display: 'flex', alignItems: 'center', marginBottom: 22 }}>
            <Check /><span style={{ marginLeft: 22 }}>{t}</span>
          </div>
        ))}
      </div>

      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'absolute', left: 70, right: 70, bottom: 56, height: 116,
        borderRadius: 32, background: CLARO, color: '#0f2416', fontSize: 46, fontWeight: 700,
      }}>
        {boton ? 'Toca el botón de abajo' : 'Toca el enlace de abajo'} <span style={{ display: 'flex', marginLeft: 14 }}><Flecha /></span>
      </div>
    </div>
  );
}
