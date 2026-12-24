/**
 * Datos de EJEMPLO de la red de pluviómetros de IAGRO (sitio público). Tienen la misma forma que tendrá la API
 * de los pluviómetros: cuando lleguen los datos reales, se reemplaza `pluviometrosEjemplo()` por la consulta
 * y el resto del sitio no cambia. Son deterministas (no cambian en cada visita) para que la página se vea igual.
 */

export type Pluviometro = {
  id: string;
  nombre: string;          // "Cuatro Cañadas"
  zona: string;            // "Este de Santa Cruz"
  lat: number;
  lon: number;
  enLinea: boolean;
  actualizadoHace: number; // minutos desde la última lectura
  hoyMm: number;           // lluvia desde las 0:00
  ultimaHoraMm: number;
  humedad: number;         // %
  temperatura: number;     // °C
  horas: { hora: string; mm: number }[];          // últimas 24 h
  dias: { fecha: string; dia: string; mm: number }[];     // últimos 30 días
  campana: { mes: string; mm: number; normal: number }[]; // campaña de verano (oct → mar)
};

export type RedPluviometros = { ejemplo: boolean; actualizado: string; estaciones: Pluviometro[] };

// Generador pseudoaleatorio con semilla: los mismos números en cada visita
function semilla(n: number) {
  let s = n;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

const ESTACIONES = [
  { id: 'cuatro-canadas', nombre: 'Cuatro Cañadas', zona: 'Este', lat: -17.43, lon: -62.33, s: 11 },
  { id: 'san-julian', nombre: 'San Julián', zona: 'Norte integrado', lat: -16.91, lon: -62.62, s: 23 },
  { id: 'montero', nombre: 'Montero', zona: 'Norte integrado', lat: -17.34, lon: -63.25, s: 37 },
  { id: 'pailon', nombre: 'Pailón', zona: 'Este', lat: -17.66, lon: -62.72, s: 41 },
  { id: 'okinawa', nombre: 'Okinawa', zona: 'Norte integrado', lat: -17.22, lon: -62.89, s: 53 },
  { id: 'san-pedro', nombre: 'San Pedro', zona: 'Norte', lat: -16.82, lon: -63.53, s: 67 },
];

const MESES = ['Oct', 'Nov', 'Dic', 'Ene', 'Feb', 'Mar'];
const NORMAL = [70, 115, 160, 185, 160, 130];   // lluvia normal de referencia por mes (mm), ejemplo
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export function pluviometrosEjemplo(ahora = new Date()): RedPluviometros {
  const estaciones = ESTACIONES.map((e) => {
    const r = semilla(e.s);
    // Últimas 24 h: un chubasco por la tarde en algunas estaciones
    const tormenta = r() > 0.35;
    const pico = 13 + Math.floor(r() * 6);
    const horas = Array.from({ length: 24 }, (_, i) => {
      const h = (ahora.getHours() - 23 + i + 24) % 24;
      const cerca = Math.abs(h - pico);
      const mm = tormenta && cerca <= 2 ? Math.round((8 - cerca * 3 + r() * 4) * 10) / 10 : r() > 0.92 ? Math.round(r() * 10) / 10 : 0;
      return { hora: `${String(h).padStart(2, '0')}:00`, mm: Math.max(0, mm) };
    });
    const dias = Array.from({ length: 30 }, (_, i) => {
      const f = new Date(ahora);
      f.setDate(f.getDate() - 29 + i);
      const llueve = r() > 0.62;
      const mm = llueve ? Math.round((r() * 28 + (r() > 0.85 ? 25 : 0)) * 10) / 10 : 0;
      return { fecha: `${String(f.getDate()).padStart(2, '0')}/${String(f.getMonth() + 1).padStart(2, '0')}`, dia: DIAS[f.getDay()], mm };
    });
    const campana = MESES.map((mes, i) => ({ mes, mm: i <= 2 ? Math.round(NORMAL[i] * (0.6 + r() * 0.8)) : 0, normal: NORMAL[i] }));
    const hoyMm = Math.round(horas.slice(24 - ((ahora.getHours() + 1) % 25)).reduce((a, b) => a + b.mm, 0) * 10) / 10;
    return {
      id: e.id, nombre: e.nombre, zona: e.zona, lat: e.lat, lon: e.lon,
      enLinea: r() > 0.08,
      actualizadoHace: 1 + Math.floor(r() * 9),
      hoyMm,
      ultimaHoraMm: horas[23].mm,
      humedad: 55 + Math.floor(r() * 35),
      temperatura: 24 + Math.floor(r() * 9),
      horas, dias, campana,
    };
  });
  return { ejemplo: true, actualizado: ahora.toISOString(), estaciones };
}
