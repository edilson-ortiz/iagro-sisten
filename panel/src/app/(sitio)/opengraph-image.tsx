import { ImageResponse } from 'next/og';
import { cargarFuentes } from '@/lib/imagen-wa';

/** Imagen que aparece al compartir el sitio en WhatsApp, Facebook o Google (1200×630) */
export const alt = 'IAGRO · Pronóstico de lluvia y pluviómetros en tiempo real en Santa Cruz';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Imagen() {
  const fonts = await cargarFuentes().catch(() => []);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 70,
        background: 'linear-gradient(160deg, #13213d 0%, #0e1a31 100%)', color: '#fff', fontFamily: 'Inter' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 30, fontWeight: 700 }}>
          <div style={{ width: 16, height: 16, borderRadius: 8, background: '#94cc52' }} />
          IAGRO · Santa Cruz, Bolivia
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>El pronóstico de lluvia de tu lote, en tu WhatsApp</div>
          <div style={{ fontSize: 32, color: 'rgba(255,255,255,0.8)' }}>Pluviómetros en tiempo real · Radar · Alertas · App en Google Play</div>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ display: 'flex', padding: '14px 26px', borderRadius: 16, background: '#25d366', color: '#06301c', fontSize: 28, fontWeight: 700 }}>Pregúntale al agente</div>
          <div style={{ display: 'flex', padding: '14px 26px', borderRadius: 16, border: '2px solid rgba(255,255,255,0.4)', fontSize: 28, fontWeight: 600 }}>iagro-360.com</div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
