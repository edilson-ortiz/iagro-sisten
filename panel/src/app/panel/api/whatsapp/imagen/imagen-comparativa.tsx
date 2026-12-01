import type { DiaPronostico, Modelo } from '@/lib/pronostico-wa';
import type { Mosaico } from '@/lib/mapa-satelital';
import { AZUL, Flecha, Icono, Mapa, VERDE } from './imagen-pronostico';

/**
 * Imagen comparativa: el PROMEDIO (nuestra estimación, resaltado) y los 3 modelos de /todas lado a lado.
 * Al cliente no se le muestran los nombres comerciales de las fuentes.
 */

export const ANCHO_COMP = 1080;
export const ALTO_COMP = 920;

export const NOMBRE_MODELO: Record<Modelo, { nombre: string; detalle: string }> = {
  ventusky: { nombre: 'IAGRO', detalle: 'modelo propio' },
  windy: { nombre: 'ECMWF', detalle: 'modelo europeo' },
  foreca: { nombre: 'LIBRE', detalle: 'modelo global' },
};
const ORDEN: Modelo[] = ['ventusky', 'windy', 'foreca'];

const GRIS = '#6b7771';
const CLARO = '#b5bfba';

// Anchos (suman el ancho útil: 1080 − 2 × 28)
const W = { dia: 140, clima: 54, temp: 124, lluvia: 120, prob: 70, viento: 110, modelo: 135 };
const ANCHO_PROMEDIO = W.clima + W.temp + W.lluvia + W.prob + W.viento;

const mm = (v: number) => (v >= 1 ? `${Math.round(v)} mm` : `${v.toFixed(1)} mm`);

function Caja({ ancho, children, alinear = 'center', columna = false }: {
  ancho: number; children: React.ReactNode; alinear?: 'center' | 'flex-start'; columna?: boolean;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: columna ? 'column' : 'row', alignItems: columna ? alinear : 'center', justifyContent: columna ? 'center' : alinear, width: ancho, paddingLeft: alinear === 'flex-start' ? 16 : 0 }}>
      {children}
    </div>
  );
}

/** Celda de un modelo: lluvia del día y la máxima */
function CeldaModelo({ d }: { d: DiaPronostico | undefined }) {
  if (!d) return <Caja ancho={W.modelo}><span style={{ fontSize: 14, color: CLARO }}>sin dato</span></Caja>;
  return (
    <Caja ancho={W.modelo} columna>
      <span style={{ fontSize: 21, color: d.mm >= 1 ? AZUL : d.mm > 0 ? '#5b8fd1' : CLARO }}>{d.mm > 0 ? mm(d.mm) : '–'}</span>
      <span style={{ fontSize: 14, color: GRIS, marginTop: 2 }}>máx {d.max ?? '–'}°</span>
    </Caja>
  );
}

export function ImagenComparativa({ dias, modelos, lugar, general, lat, lon, mosaico = null }: {
  dias: DiaPronostico[]; modelos: Partial<Record<Modelo, DiaPronostico[]>>; lugar: string; general: boolean;
  lat: number; lon: number; mosaico?: Mosaico[] | null;
}) {
  const semana = dias.slice(0, 7);
  const columnas = ORDEN.filter((m) => modelos[m]?.length);
  const proxima = dias.find((d) => d.mm >= 1);
  const lluvia = proxima
    ? `Lluvia estimada: ${proxima.nombre.toLowerCase()} ${proxima.ddmm}${proxima.inicio ? ` desde las ${proxima.inicio}` : ''} · ~${Math.round(proxima.mm)} mm${proxima.prob ? ` (${proxima.prob}%)` : ''}`
    : 'Sin lluvias importantes en los próximos días';
  const actualizado = new Date().toLocaleString('es-BO', {
    timeZone: 'America/La_Paz', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const anchoModelos = W.modelo * columnas.length;

  return (
    <div style={{ width: ANCHO_COMP, height: ALTO_COMP, display: 'flex', flexDirection: 'column', background: '#f4f8f5', padding: 28, color: '#1d2622' }}>
      {/* Encabezado: dónde es el pronóstico */}
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <Mapa general={general} mosaico={mosaico} />
        <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 26, flex: 1 }}>
          <div style={{ display: 'flex', fontSize: 40 }}>{lugar}</div>
          <div style={{ display: 'flex', fontSize: 20, color: '#5e6b65', marginTop: 2 }}>
            {general ? 'Santa Cruz (general)' : `${lat.toFixed(4)}, ${lon.toFixed(4)}`}
          </div>
          <div style={{ display: 'flex', fontSize: 22, color: proxima ? AZUL : '#2e7d32', marginTop: 10 }}>{lluvia}</div>
          <div style={{ display: 'flex', marginTop: 12 }}>
            <div style={{ display: 'flex', fontSize: 17, padding: '5px 14px', borderRadius: 20, background: general ? '#fff3e0' : '#e7f4ec', color: general ? '#b54708' : VERDE }}>
              {general ? 'Ubicación general · envía la tuya' : 'Según tu ubicación'}
            </div>
            <div style={{ display: 'flex', fontSize: 17, padding: '5px 14px', borderRadius: 20, background: '#eceff1', color: '#455a64', marginLeft: 10 }}>
              {columnas.length} modelos comparados
            </div>
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div style={{ display: 'flex', flexDirection: 'column', marginTop: 20, borderRadius: 16, overflow: 'hidden', border: '2px solid #dfe7e2', background: '#ffffff' }}>
        {/* Grupos */}
        <div style={{ display: 'flex', height: 40 }}>
          <div style={{ display: 'flex', width: W.dia, background: '#f1f5f2' }} />
          <div style={{ display: 'flex', width: ANCHO_PROMEDIO, alignItems: 'center', justifyContent: 'center', background: VERDE, color: '#ffffff', fontSize: 19 }}>
            PROMEDIO IAGRO 360 · nuestra estimación
          </div>
          <div style={{ display: 'flex', width: anchoModelos, alignItems: 'center', justifyContent: 'center', background: '#455a64', color: '#ffffff', fontSize: 17 }}>
            COMPARACIÓN DE MODELOS
          </div>
        </div>
        {/* Columnas */}
        <div style={{ display: 'flex', height: 50, fontSize: 16 }}>
          <div style={{ display: 'flex', width: W.dia, alignItems: 'center', paddingLeft: 16, background: '#f1f5f2', color: '#455a64' }}>Día</div>
          <div style={{ display: 'flex', width: ANCHO_PROMEDIO, background: '#2e8b57', color: '#ffffff' }}>
            <Caja ancho={W.clima}>Clima</Caja>
            <Caja ancho={W.temp}>Mín / Máx</Caja>
            <Caja ancho={W.lluvia}>Lluvia</Caja>
            <Caja ancho={W.prob}>Prob.</Caja>
            <Caja ancho={W.viento}>Viento</Caja>
          </div>
          <div style={{ display: 'flex', width: anchoModelos, background: '#607d8b', color: '#ffffff' }}>
            {columnas.map((m) => (
              <Caja key={m} ancho={W.modelo} columna>
                <span style={{ fontSize: 17 }}>{NOMBRE_MODELO[m].nombre}</span>
                <span style={{ fontSize: 12, opacity: 0.85 }}>{NOMBRE_MODELO[m].detalle}</span>
              </Caja>
            ))}
          </div>
        </div>

        {/* Días */}
        {semana.map((d, i) => {
          const llueve = d.mm >= 1;
          const fondo = i % 2 ? '#f7faf8' : '#ffffff';
          const fondoPromedio = llueve ? '#dcecff' : '#ecf7f0';
          const ac = d.acuerdo;
          return (
            <div key={d.fecha} style={{ display: 'flex', height: 76, background: fondo, borderTop: '1px solid #e6ece8' }}>
              <Caja ancho={W.dia} alinear="flex-start" columna>
                <span style={{ fontSize: d.parcial ? 19 : 22 }}>{d.parcial ?? (i === 0 ? 'Hoy' : d.nombre)}</span>
                <span style={{ fontSize: 15, color: GRIS }}>{i === 0 ? d.ddmm : `${d.corto} ${d.ddmm}`}</span>
              </Caja>

              {/* Promedio, resaltado */}
              <div style={{ display: 'flex', width: ANCHO_PROMEDIO, background: fondoPromedio, borderLeft: `3px solid ${VERDE}`, borderRight: `3px solid ${VERDE}` }}>
                <Caja ancho={W.clima - 3}><Icono d={d} tamano={42} /></Caja>
                <Caja ancho={W.temp}>
                  <span style={{ fontSize: 22, color: GRIS }}>{d.min ?? '–'}°</span>
                  <span style={{ fontSize: 22, color: '#9aa5a0', margin: '0 6px' }}>/</span>
                  <span style={{ fontSize: 24, color: (d.max ?? 0) >= 38 ? '#c0392b' : '#1d2622' }}>{d.max ?? '–'}°</span>
                </Caja>
                <Caja ancho={W.lluvia} columna>
                  <span style={{ fontSize: 24, color: d.mm > 0 ? AZUL : CLARO }}>{d.mm > 0 ? mm(d.mm) : '–'}</span>
                  {ac && d.mm > 0 && (
                    <span style={{ fontSize: 13, marginTop: 1, color: ac.llueve === ac.total ? VERDE : ac.llueve === 0 ? GRIS : '#b54708' }}>
                      {ac.llueve} de {ac.total} modelos
                    </span>
                  )}
                </Caja>
                <Caja ancho={W.prob}>
                  <span style={{ fontSize: 21, color: d.mm > 0 && d.prob ? AZUL : CLARO }}>{d.mm > 0 && d.prob ? `${d.prob}%` : '–'}</span>
                </Caja>
                <Caja ancho={W.viento - 3} columna>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <Flecha grados={d.dir45} />
                    <span style={{ fontSize: 21 }}>{d.viento}</span>
                    <span style={{ fontSize: 13, color: GRIS, marginLeft: 4 }}>{d.dir}</span>
                  </div>
                  <span style={{ fontSize: 13, color: (d.rafaga ?? 0) >= 60 ? '#e65100' : GRIS }}>{d.rafaga ? `ráf. ${d.rafaga}` : ''}</span>
                </Caja>
              </div>

              {/* Modelos */}
              {columnas.map((m) => <CeldaModelo key={m} d={modelos[m]!.find((x) => x.fecha === d.fecha)} />)}
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: 16, color: '#8a958f' }}>
        <div style={{ display: 'flex', color: VERDE }}>IAGRO 360 · Pronóstico de 7 días · {columnas.length} modelos</div>
        <div style={{ display: 'flex' }}>Lluvia en mm · viento y ráfaga en km/h · Actualizado {actualizado}</div>
      </div>
    </div>
  );
}
