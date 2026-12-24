/**
 * Cultivos de Santa Cruz para la sección interactiva de la portada: etapas aproximadas del ciclo
 * (días desde la siembra, varían con la variedad y la época) y qué mirar del clima en cada una.
 */

export type Etapa = { nombre: string; desde: number; clima: string; aviso: string };
export type Cultivo = {
  id: string;
  nombre: string;
  icono: string;
  epoca: string;
  ciclo: number;
  hoja: string;
  fruto: string;
  etapas: Etapa[];
};

export const CULTIVOS: Cultivo[] = [
  {
    id: 'soya',
    nombre: 'Soya',
    icono: '🫘',
    epoca: 'Verano e invierno',
    ciclo: 125,
    hoja: '#5a9a35',
    fruto: '#c9a640',
    etapas: [
      { nombre: 'Siembra y emergencia', desde: 0, clima: 'Humedad en el suelo para que nazca parejo. Una lluvia muy fuerte después de sembrar puede encostrar.', aviso: 'Cuánto llovió en tu lote y si viene lluvia fuerte' },
      { nombre: 'Crecimiento', desde: 12, clima: 'Ventanas sin lluvia ni viento para aplicar herbicidas e insecticidas.', aviso: 'Las mejores horas para aplicar' },
      { nombre: 'Floración', desde: 45, clima: 'La falta de agua y el calor fuerte hacen caer flores y vainas.', aviso: 'Días de calor y semanas sin lluvia' },
      { nombre: 'Llenado de grano', desde: 72, clima: 'El agua en esta etapa define el peso del grano y el rinde.', aviso: 'Lluvia acumulada de la campaña frente a lo normal' },
      { nombre: 'Madurez y cosecha', desde: 108, clima: 'Días secos para cosechar. La lluvia retrasa la trilla y daña el grano.', aviso: 'Cuándo vienen días secos para entrar a cosechar' },
    ],
  },
  {
    id: 'maiz',
    nombre: 'Maíz',
    icono: '🌽',
    epoca: 'Verano e invierno',
    ciclo: 135,
    hoja: '#4f8f2f',
    fruto: '#e8b93a',
    etapas: [
      { nombre: 'Siembra y emergencia', desde: 0, clima: 'Suelo con humedad y sin encharcar para una buena implantación.', aviso: 'Lluvia de los últimos días en tu lote' },
      { nombre: 'Crecimiento', desde: 12, clima: 'Fertilizar con el suelo húmedo y aplicar sin viento.', aviso: 'Lluvia esperada para aprovechar el fertilizante' },
      { nombre: 'Floración', desde: 55, clima: 'Es la etapa más sensible: la sequía y el calor fuerte afectan la polinización.', aviso: 'Olas de calor y días sin lluvia' },
      { nombre: 'Llenado de grano', desde: 78, clima: 'El agua sigue siendo clave para llenar la mazorca.', aviso: 'Lluvia acumulada y pronóstico de la semana' },
      { nombre: 'Madurez y cosecha', desde: 118, clima: 'Días secos para que el grano baje de humedad y cosechar.', aviso: 'Ventanas secas para cosechar' },
    ],
  },
  {
    id: 'trigo',
    nombre: 'Trigo',
    icono: '🌾',
    epoca: 'Invierno',
    ciclo: 120,
    hoja: '#6f9f3a',
    fruto: '#d9b35a',
    etapas: [
      { nombre: 'Siembra y emergencia', desde: 0, clima: 'Se siembra con la humedad que quedó del verano: cada milímetro cuenta.', aviso: 'Lluvia acumulada antes de sembrar' },
      { nombre: 'Macollaje', desde: 12, clima: 'Las heladas y los surazos frenan el crecimiento.', aviso: 'Heladas y surazos con anticipación' },
      { nombre: 'Espigado y floración', desde: 45, clima: 'Una helada o un calor fuerte en floración daña la espiga.', aviso: 'Alerta de helada la noche anterior' },
      { nombre: 'Llenado de grano', desde: 70, clima: 'La falta de agua achica el grano.', aviso: 'Lluvia esperada en los próximos días' },
      { nombre: 'Madurez y cosecha', desde: 102, clima: 'Lluvia en cosecha puede hacer brotar el grano en la espiga.', aviso: 'Días secos para cosechar' },
    ],
  },
  {
    id: 'girasol',
    nombre: 'Girasol',
    icono: '🌻',
    epoca: 'Invierno',
    ciclo: 115,
    hoja: '#4e8a32',
    fruto: '#f2c230',
    etapas: [
      { nombre: 'Siembra y emergencia', desde: 0, clima: 'Humedad para nacer y suelo sin encostrar.', aviso: 'Lluvia reciente y la que viene' },
      { nombre: 'Crecimiento', desde: 12, clima: 'Aplicaciones con poco viento y sin lluvia cercana.', aviso: 'Las mejores horas para aplicar' },
      { nombre: 'Botón y floración', desde: 45, clima: 'Necesita agua. El viento fuerte puede tumbar las plantas.', aviso: 'Viento fuerte y días sin lluvia' },
      { nombre: 'Llenado de grano', desde: 72, clima: 'El agua define el llenado y el contenido de aceite.', aviso: 'Lluvia acumulada de la campaña' },
      { nombre: 'Madurez y cosecha', desde: 100, clima: 'Días secos para cosechar a tiempo.', aviso: 'Ventanas secas para cosechar' },
    ],
  },
  {
    id: 'cana',
    nombre: 'Caña de azúcar',
    icono: '🎋',
    epoca: 'Todo el año',
    ciclo: 365,
    hoja: '#3f8a3a',
    fruto: '#a7c95a',
    etapas: [
      { nombre: 'Brotación', desde: 0, clima: 'Humedad en el suelo para que broten bien los tallos.', aviso: 'Lluvia de las últimas semanas' },
      { nombre: 'Macollaje', desde: 40, clima: 'Lluvias parejas y calor favorecen más tallos.', aviso: 'Pronóstico de lluvia de la semana' },
      { nombre: 'Gran crecimiento', desde: 120, clima: 'Es cuando más agua necesita: la época de lluvias define el tonelaje.', aviso: 'Lluvia acumulada frente a lo normal' },
      { nombre: 'Maduración y zafra', desde: 270, clima: 'Días secos y noches frescas suben el azúcar. Las heladas dañan la caña.', aviso: 'Heladas y días secos para la zafra' },
    ],
  },
  {
    id: 'arroz',
    nombre: 'Arroz',
    icono: '🌾',
    epoca: 'Verano',
    ciclo: 125,
    hoja: '#5fa03a',
    fruto: '#d8c27a',
    etapas: [
      { nombre: 'Siembra y emergencia', desde: 0, clima: 'Humedad pareja en el suelo para nacer.', aviso: 'Lluvia de tu lote día por día' },
      { nombre: 'Macollaje', desde: 12, clima: 'Mantener el agua y aplicar sin lluvia cercana.', aviso: 'Lluvia esperada antes de aplicar' },
      { nombre: 'Floración', desde: 60, clima: 'El frío y el viento fuerte en floración dejan granos vanos.', aviso: 'Surazos y viento fuerte' },
      { nombre: 'Llenado de grano', desde: 85, clima: 'El agua sigue siendo clave para el llenado.', aviso: 'Lluvia acumulada de la campaña' },
      { nombre: 'Madurez y cosecha', desde: 108, clima: 'Días secos para cosechar sin pérdidas.', aviso: 'Ventanas secas para cosechar' },
    ],
  },
];
