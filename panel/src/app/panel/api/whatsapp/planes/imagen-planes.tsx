/**
 * Imagen de los planes para el bot de WhatsApp (next/og, 1200 × 630, mismo estilo que la tarjeta del pronóstico).
 * El recomendado va más grande; cada plan muestra su precio, cuánto sale por mes y cuánto se ahorra.
 */

export const ANCHO = 1200;
export const ALTO = 630;

export type PlanImagen = { id: number; nombre: string; subtitulo: string | null; dias: number; monto: number; destacado: boolean; precio: string };

const VERDE = 'linear-gradient(90deg, #0f4d2a 0%, #166534 45%, #1f7a3a 100%)';
const TEXTO = '#1f2a24';
type Idioma = 'es' | 'pt';
const TXT = {
  es: { incluye: ['Pronóstico de 7 días de tu lote', 'Alertas antes de que llueva', 'Radar de lluvia en vivo', 'Promedio de 3 modelos'],
    recomendado: 'RECOMENDADO', mes: 'mes', meses: 'meses', servicio: 'de servicio', porMes: 'por mes', ahorras: 'Ahorras', sinCompromiso: 'Sin compromiso',
    dias: 'días · pago con QR', elige: 'Elige tu plan', lema: 'El clima de tu lote, cuando más lo necesitas', paga: 'Paga con QR' },
  pt: { incluye: ['Previsão de 7 dias da sua lavoura', 'Alertas antes da chuva', 'Radar de chuva ao vivo', 'Média de 3 modelos'],
    recomendado: 'RECOMENDADO', mes: 'mês', meses: 'meses', servicio: 'de serviço', porMes: 'por mês', ahorras: 'Economize', sinCompromiso: 'Sem compromisso',
    dias: 'dias · pagamento com QR', elige: 'Escolha seu plano', lema: 'O clima da sua lavoura, quando você mais precisa', paga: 'Pague com QR' },
};

const meses = (dias: number) => Math.max(1, Math.round(dias / 30));
/** Símbolo de la moneda y el número (95 Bs · R$ 49,90) */
const simbolo = (moneda: string) => ({ BOB: 'Bs', BRL: 'R$', ARS: '$', USD: 'US$' } as Record<string, string>)[moneda.toUpperCase()] ?? moneda.toUpperCase();
const numero = (v: number, idioma: Idioma) => v.toLocaleString(idioma === 'pt' ? 'pt-BR' : 'es-BO', { maximumFractionDigits: 2, minimumFractionDigits: v % 1 ? 2 : 0 });
const conMoneda = (v: number, moneda: string, idioma: Idioma) => (moneda.toUpperCase() === 'BOB' ? `${numero(v, idioma)} Bs` : `${simbolo(moneda)} ${numero(v, idioma)}`);

function Hoja({ t = 36, color = '#ffffff' }: { t?: number; color?: string }) {
  return <svg width={t} height={t} viewBox="0 0 40 40"><path d="M33 5C18 5 7 13 7 26c0 3 1 6 2 8 2-9 9-16 18-19-7 5-12 11-14 20 13 2 22-8 22-22 0-3-1-6-2-8z" fill={color} /></svg>;
}

function Tarjeta({ p, base, idioma, moneda }: { p: PlanImagen; base: number; idioma: Idioma; moneda: string }) {
  const tx = TXT[idioma];
  const bs = (v: number) => conMoneda(v, moneda, idioma);
  const delante = moneda.toUpperCase() !== 'BOB';
  const m = meses(p.dias);
  const porMes = p.monto / m;
  const ahorro = Math.round(base * m - p.monto);
  const d = p.destacado;
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', width: d ? 360 : 330, height: d ? 400 : 362,
      marginTop: d ? 0 : 19, borderRadius: 22, background: '#ffffff', padding: '30px 24px 22px',
      border: d ? '4px solid #f2c94c' : '2px solid #dfe7e2', boxShadow: d ? '0 10px 30px rgba(0,0,0,0.35)' : '0 6px 18px rgba(0,0,0,0.22)',
    }}>
      {d && (
        <div style={{ display: 'flex', position: 'absolute', top: -20, padding: '6px 20px', borderRadius: 20, background: '#f2c94c', color: '#3d2e00', fontSize: 18, fontWeight: 700 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" style={{ marginRight: 6 }}><path d="M12 2l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8 5.7 21.4l1.5-7.1L1.8 9.4 9 8.6z" fill="#3d2e00" /></svg>
          {tx.recomendado}
        </div>
      )}
      <div style={{ display: 'flex', fontSize: 30, fontWeight: 700, color: TEXTO }}>{p.nombre}</div>
      <div style={{ display: 'flex', fontSize: 17, color: '#5e6b65', marginTop: 2, height: 22 }}>{p.subtitulo || `${m} ${m === 1 ? tx.mes : tx.meses} ${tx.servicio}`}</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', marginTop: 16 }}>
        {delante && <div style={{ display: 'flex', fontSize: 24, fontWeight: 600, color: '#166534', marginRight: 6, marginBottom: 6 }}>{simbolo(moneda)}</div>}
        <div style={{ display: 'flex', fontSize: d ? 64 : 56, fontWeight: 700, color: '#166534', lineHeight: 1 }}>{numero(p.monto, idioma)}</div>
        {!delante && <div style={{ display: 'flex', fontSize: 24, fontWeight: 600, color: '#166534', marginLeft: 6, marginBottom: 6 }}>Bs</div>}
      </div>
      <div style={{ display: 'flex', fontSize: 18, color: '#5e6b65', marginTop: 8 }}>{m === 1 ? tx.porMes : `${bs(Math.round(porMes * 10) / 10)} ${tx.porMes}`}</div>
      <div style={{
        display: 'flex', marginTop: 12, padding: '6px 16px', borderRadius: 16, fontSize: 18, fontWeight: 600,
        background: ahorro > 0 ? '#e7f6ec' : '#f1f4f2', color: ahorro > 0 ? '#166534' : '#7a8580',
      }}>
        {ahorro > 0 ? `${tx.ahorras} ${bs(ahorro)}` : tx.sinCompromiso}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto', width: '100%', borderTop: '1px solid #e3e9e5', paddingTop: 12 }}>
        <div style={{ display: 'flex', fontSize: 16, color: '#5e6b65' }}>{p.dias} {tx.dias}</div>
      </div>
    </div>
  );
}

export function ImagenPlanes({ planes, idioma = 'es', moneda = 'BOB' }: { planes: PlanImagen[]; idioma?: Idioma; moneda?: string }) {
  const tx = TXT[idioma];
  // "Ahorras": contra el precio por mes del plan más corto
  const corto = [...planes].sort((a, b) => a.dias - b.dias)[0];
  const base = corto ? corto.monto / meses(corto.dias) : 0;
  return (
    <div style={{ width: ANCHO, height: ALTO, display: 'flex', flexDirection: 'column', fontFamily: 'Inter', background: '#0f4d2a' }}>
      {/* Encabezado */}
      <div style={{ display: 'flex', alignItems: 'center', height: 96, padding: '0 28px', background: VERDE, borderBottom: '2px solid rgba(255,255,255,0.18)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, borderRadius: 14, background: 'linear-gradient(135deg, #8fdc5a, #2f9e44)' }}>
          <Hoja />
        </div>
        <div style={{ display: 'flex', fontSize: 46, fontWeight: 700, color: '#ffffff', marginLeft: 14, letterSpacing: -1 }}>Iagro</div>
        <div style={{ display: 'flex', width: 2, height: 54, background: 'rgba(255,255,255,0.35)', margin: '0 26px' }} />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ display: 'flex', fontSize: 30, fontWeight: 700, color: '#ffffff' }}>{tx.elige}</div>
          <div style={{ display: 'flex', fontSize: 18, color: 'rgba(255,255,255,0.85)' }}>{tx.lema}</div>
        </div>
      </div>

      {/* Planes + lo que incluye */}
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', padding: '0 28px', background: 'linear-gradient(180deg, #14532d 0%, #0f3d24 100%)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', flex: 1, justifyContent: 'space-around' }}>
          {planes.map((p) => <Tarjeta key={p.id} p={p} base={base} idioma={idioma} moneda={moneda} />)}
        </div>
      </div>

      {/* Franja inferior */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 74, padding: '0 30px', background: VERDE, borderTop: '2px solid rgba(255,255,255,0.18)' }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 17, color: '#ffffff' }}>
          {tx.incluye.map((t, i) => (
            <div key={t} style={{ display: 'flex', alignItems: 'center', marginRight: i < tx.incluye.length - 1 ? 18 : 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 22, height: 22, borderRadius: 11, background: '#8fdc5a', marginRight: 7 }}>
                <svg width="14" height="14" viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" stroke="#0f4d2a" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>
              {t}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexShrink: 0, marginLeft: 16, fontSize: 19, fontWeight: 700, color: '#f2c94c' }}>{tx.paga}</div>
      </div>
    </div>
  );
}
