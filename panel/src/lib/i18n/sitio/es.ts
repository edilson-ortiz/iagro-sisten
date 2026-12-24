/**
 * Textos del sitio público en español (el idioma de referencia: inglés y portugués tienen la misma forma).
 * {n}, {nombre}… se reemplazan con fmt(). Los *asteriscos* marcan negrita en el chat de ejemplo.
 */
const es = {
  meta: {
    titulo: 'IAGRO · Inteligencia artificial para el agro: pronóstico de lluvia y pluviómetros en Santa Cruz',
    descripcion: 'Inteligencia artificial para la agricultura: pronóstico de lluvia para tu lote, pluviómetros digitales en tiempo real, radar y alertas por WhatsApp para productores de Santa Cruz, Bolivia. App IAGRO en Google Play. Prueba gratis.',
    claves: ['pronóstico de lluvia Santa Cruz', 'pluviómetro digital Bolivia', 'clima agrícola Santa Cruz', 'radar de lluvia Bolivia',
      'alertas de lluvia WhatsApp', 'estación meteorológica agrícola', 'pronóstico del tiempo para el agro', 'lluvia Cuatro Cañadas', 'lluvia San Julián',
      'inteligencia artificial agricultura Bolivia', 'IA para el agro', 'agente de IA WhatsApp', 'IAGRO'],
  },

  cabecera: {
    sub: 'Clima & Agro Data',
    secciones: 'Secciones',
    nav: { ia: 'IA', pluviometros: 'Pluviómetros', pronostico: 'Pronóstico', cultivos: 'Cultivos', app: 'App', planes: 'Planes', radar: 'Radar', agente: 'Agente de WhatsApp' },
    ingresar: 'Ingresar',
    idioma: 'Idioma',
  },

  pie: {
    descripcion: 'Pronóstico de lluvia para tu lote, pluviómetros digitales en tiempo real, radar y alertas por WhatsApp para productores de Santa Cruz, Bolivia.',
    enlaces: {
      pluviometros: 'Pluviómetros en tiempo real', pronostico: 'Pronóstico de lluvia Santa Cruz', cultivos: 'Clima para soya, maíz, trigo y más',
      agente: 'Agente de WhatsApp', app: 'App IAGRO en Google Play', planes: 'Planes', radar: 'Radar de lluvia', contacto: 'Contacto',
    },
    legal: 'Legal',
    privacidad: 'Política de privacidad',
    terminos: 'Términos de servicio',
    derechos: '© {anio} Iagro 360 - Emprendimiento de Edilson Ortiz Serrano - NIT 9674845011 - Santa Cruz, Bolivia. Todos los derechos reservados.',
  },

  inicio: {
    chip: 'Inteligencia artificial para la agricultura · Santa Cruz, Bolivia',
    tituloIa: 'Inteligencia artificial',
    tituloResto: 'para tu campo:',
    frases: ['el pronóstico de lluvia de tu lote', 'alertas antes de que llueva', 'un agente en tu WhatsApp', 'pluviómetros en tiempo real', 'consejos para tu cultivo'],
    bajada: 'IAGRO usa IA en todo: en el pronóstico para el punto exacto de tu lote, en el agente que te responde por WhatsApp, en las alertas y en la app. Con datos reales de nuestros pluviómetros en Santa Cruz.',
    hablarAgente: 'Hablar con el agente',
    msgLote: 'Hola, quiero el pronóstico de mi lote',
    diasGratis: '{n} días gratis',
    sinInstalar: 'Sin instalar nada',
    pagoQr: 'Pago con QR',
    vivo: 'EN VIVO',
    vivoAria: 'Pluviómetro en vivo: {nombre}, {mm} milímetros hoy',
    hoy: 'hoy',
    estacionesAria: '{n} de {total} estaciones en línea',
    estacionesEnLinea: 'estaciones en línea',
    cifras: ['el agente de IA responde', 'días de pronóstico para tu lote', 'y el pronóstico se actualiza', 'cultivos con consejos por etapa'],

    pluvioEtiqueta: 'Red de pluviómetros',
    pluvioTitulo: 'Lluvia medida en el campo, en tiempo real',
    pluvioTexto: 'Toca una estación del mapa y mira cuánto llovió en las últimas 24 horas, el mes o toda la campaña.',
    pluvioEjemplo: 'Datos de ejemplo · pronto con las lecturas reales de la red',

    pronoEtiqueta: 'Pronóstico',
    pronoTitulo: 'Lluvia en Santa Cruz los próximos 7 días',
    pronoTexto: 'Este es el general de la ciudad. El de tu lote te lo da el agente de WhatsApp con tu ubicación.',

    cultivosEtiqueta: 'Para tu cultivo',
    cultivosTitulo: 'El clima que importa en cada etapa de tu cultivo',
    cultivosTexto: 'Soya, maíz, trigo, girasol, caña o arroz: elige tu cultivo, mueve los días desde la siembra y mira qué vigilar del clima y de qué te avisa IAGRO.',

    agenteEtiqueta: 'Agente de WhatsApp',
    agenteTitulo: 'Pregunta como hablas. Te responde en segundos.',
    agenteTexto: '«¿Llueve mañana?», «lluvia para Montero», «¿a qué hora llueve?». El agente de IAGRO entiende tu forma de escribir y te responde con el pronóstico de tu lote, con imagen, radar y botones.',
    agenteLista: ['📍 Pronóstico del punto exacto de tu lote', '📡 Radar de lluvia en vivo, centrado en tu campo', '🔔 Alertas antes de la lluvia, el calor y la helada', '💳 Pagas tu plan con QR, en el mismo chat'],
    escribirAgente: 'Escribir al agente',
    msgHola: 'Hola',

    appCelLluvia: 'Lluvia hoy · {nombre}',
    appCelCampana: 'Campaña',
    appCelAlerta: '🔔 Lluvia en tu lote el jueves 16:00',
    appEtiqueta: 'App IAGRO',
    appTitulo: 'Tus pluviómetros, el radar y tu historial en el bolsillo',
    appTexto: 'Mira la lluvia de tus estaciones en tiempo real, compara campañas, recibe las alertas y consulta el radar desde la app IAGRO para Android.',
    appLista: ['📊 Historial de lluvia por día, mes y campaña', '🗺️ Mapa con todas tus estaciones', '🔔 Notificaciones con sonido antes de la lluvia'],

    planesEtiqueta: 'Planes',
    planesTitulo: 'Empieza gratis.',
    planesDesde: 'Después, desde {monto} al mes.',
    planesTexto: '{n} días de prueba gratis. Después eliges tu plan y pagas con QR desde la app de tu banco.',
    planSello: '⭐ El más elegido',
    planAlMes: '{monto} al mes',
    planDias: '{n} días',
    planIncluye: ['Pronóstico de tu lote', 'Radar y alertas', 'Agente de WhatsApp'],
    planElegir: 'Elegir {plan}',
    planMsg: 'Quiero el plan {plan}',
    /** Nombres de los planes (vienen de la base en español) */
    planesNombres: {} as Record<string, string>,

    pasosEtiqueta: 'Cómo funciona',
    pasosTitulo: 'En 3 pasos tienes el clima de tu lote',
    pasos: [
      { t: 'Escribe al agente', d: 'Un «hola» al WhatsApp de IAGRO. Sin descargar nada.' },
      { t: 'Envía tu ubicación', d: 'Con 📎 → Ubicación, el punto de tu lote. Queda guardado.' },
      { t: 'Pregunta cuando quieras', d: 'Pronóstico, radar y alertas de tu lote, todos los días.' },
    ],

    faqEtiqueta: 'Preguntas frecuentes',
    faqTitulo: 'Lo que más nos preguntan los productores',
    preguntas: [
      { p: '¿Cómo recibo el pronóstico de lluvia de mi lote?', r: 'Escríbele al agente de IAGRO por WhatsApp y envíale la ubicación de tu lote con 📎. Desde ahí te responde con el pronóstico de ese punto: hoy, mañana, la semana y a qué hora llueve.' },
      { p: '¿Qué es un pluviómetro digital y para qué me sirve?', r: 'Es un equipo que mide cada milímetro de lluvia en tu campo y lo envía solo, en tiempo real. Ves cuánto llovió hoy, en el mes y en la campaña, sin ir a revisar el pluviómetro.' },
      { p: '¿Tiene costo?', r: 'Tienes una prueba gratis. Después eliges un plan mensual, trimestral, semestral o anual, y pagas con QR desde la app de tu banco.' },
      { p: '¿Funciona en mi zona?', r: 'Sí, en todo Santa Cruz y en el resto de Bolivia: el pronóstico se calcula para el punto exacto de tu lote. Los pluviómetros se instalan en las zonas productivas.' },
      { p: '¿Necesito instalar algo?', r: 'No. El agente funciona en el WhatsApp que ya tienes. Si quieres ver tus pluviómetros, históricos y el radar, descarga la app IAGRO de Google Play.' },
      { p: '¿Qué tan confiable es el pronóstico?', r: 'Promediamos varios modelos meteorológicos y lo cruzamos con la lluvia que miden nuestros pluviómetros, para darte el dato más probable de tu lote.' },
    ],

    finalTitulo: '¿Llueve mañana en tu lote?',
    finalTexto: 'Pregúntale ahora al agente de IAGRO. Es gratis para empezar.',
    finalBoton: '¿Llueve mañana?',
    flotanteAria: 'Escribir a IAGRO por WhatsApp',

    semana: { hoy: 'Hoy', manana: 'Mañana', seco: 'seco', actualizando: 'El pronóstico se está actualizando.', pedir: 'Pídeselo al agente de WhatsApp →', msgPedir: 'Ver pronóstico' },

    nodos: [
      { id: 'pronostico', corto: 'Pronóstico', titulo: 'Pronóstico con IA', texto: 'Combina varios modelos del tiempo y los lleva al punto exacto de tu lote: lluvia, hora y probabilidad para los próximos 7 días.', accion: 'Ver el pronóstico' },
      { id: 'agente', corto: 'Agente', titulo: 'Agente de WhatsApp', texto: 'Entiende cómo escribes, aunque tenga errores: «¿llueve mañana?», «lluvia para Montero». Te responde al instante con imagen, radar y botones.', accion: 'Escribir al agente' },
      { id: 'alertas', corto: 'Alertas', titulo: 'Alertas inteligentes', texto: 'Vigila el pronóstico de tu lote día y noche y te avisa antes de la lluvia, el calor, la helada o el viento fuerte.', accion: 'Activar alertas' },
      { id: 'pluviometros', corto: 'Pluviómetros', titulo: 'Pluviómetros digitales', texto: 'Cada milímetro medido en el campo llega en tiempo real y se compara con lo normal de la campaña en tu zona.', accion: 'Ver la red' },
      { id: 'app', corto: 'App', titulo: 'App IAGRO', texto: 'Tus estaciones, el historial de lluvia, el radar y las alertas con sonido, todo en tu celular Android.', accion: 'Conocer la app' },
      { id: 'cultivos', corto: 'Cultivos', titulo: 'Consejos por cultivo', texto: 'Según tu cultivo y su etapa, te dice qué mirar del clima: ventanas para aplicar, riesgo en floración, días secos para cosechar.', accion: 'Ver mi cultivo' },
    ],
    msgAlertas: 'Quiero recibir alertas de lluvia',
  },

  /** Componentes interactivos (van al navegador: solo textos, sin funciones) */
  agenteDemo: {
    escribiendo: 'escribiendo…',
    enLinea: 'en línea',
    hoy: 'HOY',
    probar: 'Probar «{texto}» en mi WhatsApp',
    preguntas: [
      { boton: '🌦️ Ver pronóstico', texto: 'Ver pronóstico', respuesta: ['🌧️ Lluvia en tu lote: *jueves desde las 16:00, unos 18 mm* (80%), sobre todo en la tarde.', 'Antes, 2 días secos: buen momento para aplicar, temprano.'] },
      { boton: '⏰ ¿A qué hora llueve?', texto: '¿A qué hora llueve?', respuesta: ['🌧️ Próxima lluvia en tu lote:', '*Jueves desde las 16:00*, unos 18 mm (80%).', 'Después: vie 3 mm, dom 0,4 mm.'] },
      { boton: '📡 Ver radar', texto: 'Ver radar', respuesta: ['📡 Radar de lluvia en vivo, centrado en *tu ubicación*.', 'Toca *Ver radar* para mover el mapa y ver por dónde viene la lluvia.'] },
      { boton: '📍 Lluvia para Montero', texto: 'Lluvia para Montero', respuesta: ['📍 *Montero*', '☀️ Sin lluvias importantes en los próximos días. Con calor: hasta 35°.', '¿Es tu zona? Toca *Guardar este lugar*.'] },
    ],
  },

  botonApp: { disponible: 'Disponible en', buscala: 'Búscala en', abrir: 'Abrir la app' },

  cultivosUi: {
    tabs: 'Cultivo',
    planta: '{cultivo} a los {n} días',
    diasDesde: 'días desde la siembra',
    ciclo: '{epoca} · ciclo de unos {n} días',
    teAvisa: 'IAGRO te avisa',
    deslizador: 'Días desde la siembra',
    verCrecer: '▶ Ver crecer',
    creciendo: 'Creciendo…',
    preguntar: 'Preguntar por mi {cultivo}',
    mensaje: 'Hola, tengo {cultivo} en {etapa}. ¿Cómo viene el clima para mi lote?',
  },

  /** Cultivos: nombre, época y etapas (nombre, clima, aviso) en el mismo orden que lib/sitio-cultivos.ts */
  cultivos: {} as Record<string, { nombre: string; epoca: string; etapas: [string, string, string][] }>,

  pluvio: {
    periodos: { '24h': 'Últimas 24 h', '30d': '30 días', campana: 'Campaña' },
    enPeriodo: { '24h': 'las últimas 24 horas', '30d': 'los últimos 30 días', campana: 'la campaña' },
    mapa: 'Mapa de los pluviómetros',
    mapaNota: 'Santa Cruz · el tamaño es la lluvia de hoy',
    puntoAria: '{nombre}: {mm} mm hoy',
    zona: 'Zona {zona}',
    enLinea: 'En línea · hace {n} min',
    sinConexion: 'Sin conexión',
    kpis: { hoy: 'Lluvia hoy', hora: 'Última hora', humedad: 'Humedad', temperatura: 'Temperatura' },
    periodo: 'Periodo',
    normal: 'normal {n} mm',
    total: 'en {periodo} · toca una barra',
    lluviaNormal: 'lluvia normal',
    /** Los datos de ejemplo vienen en español: días, meses y zonas traducidos (vacío = igual) */
    dias: {} as Record<string, string>,
    meses: {} as Record<string, string>,
    zonas: {} as Record<string, string>,
  },

  contacto: {
    titulo: 'Contacto — Iagro',
    descripcion: 'Contactá a Iagro por WhatsApp o email. Estamos en Santa Cruz de la Sierra, Bolivia. Consultanos por estaciones meteorológicas y pluviómetros digitales.',
    etiqueta: 'Contacto',
    h1: 'Hablemos del clima de tu finca',
    bajada: 'Contanos dónde está tu parcela y qué necesitás monitorear. Te respondemos por WhatsApp o email en menos de 24 horas hábiles.',
    formTitulo: 'Envianos un mensaje',
    email: 'Email',
    whatsapp: 'WhatsApp',
    legales: 'Datos legales',
    razon: 'Razón social',
    nit: 'NIT',
    emprendimiento: 'Emprendimiento',
    direccion: 'Dirección',
    direccionValor: 'Santa Cruz de la Sierra, Bolivia',
    waTitulo: 'Escribinos directo por WhatsApp',
    waTexto: 'Respuesta rápida para consultas sobre instalación y precios.',
    mapa: 'Ubicación Iagro Santa Cruz',
  },

  form: {
    nombre: 'Nombre completo', nombrePh: 'Tu nombre y apellido',
    telefono: 'WhatsApp / Teléfono',
    email: 'Email', emailPh: 'tu@email.com',
    ubicacion: 'Ubicación de la parcela', ubicacionPh: 'Departamento, municipio o zona',
    mensaje: 'Contanos qué necesitás', mensajePh: 'Tipo de cultivo, tamaño de la parcela, qué te gustaría monitorear...',
    enviar: 'Enviar mensaje',
    notaAntes: 'Al enviar este formulario aceptás nuestra',
    notaEnlace: 'Política de Privacidad',
    notaDespues: '. Te contactaremos solo para responder tu consulta.',
    wa: { hola: 'Hola Iagro, soy {nombre}.', contacto: 'Mi contacto: {v}', email: 'Email: {v}', ubicacion: 'Ubicación de mi parcela: {v}', detalle: 'Detalle: {v}' },
  },

  radar: {
    titulo: 'Radar de lluvia — Iagro',
    descripcion: 'Cada productor registrado tiene su radar de lluvia personal, centrado en su campo. Te llega por WhatsApp.',
    etiqueta: 'Radar de lluvia',
    h1: 'Tu radar, centrado en tu campo',
    texto: 'Cada productor registrado tiene su propio radar de lluvia con el pronóstico de precipitación sobre su parcela. El enlace te llega por WhatsApp cuando te registrás en el asistente de Iagro.',
    boton: 'Registrar mi campo',
  },

  noEncontrada: {
    titulo: 'Página no encontrada — Iagro',
    etiqueta: 'Error 404',
    h1: 'Esta página no existe',
    texto: 'El enlace que seguiste no corresponde a ninguna página de Iagro. Volvé al inicio o contactanos si crees que esto es un error.',
    boton: 'Volver al inicio',
  },

  legal: { etiqueta: 'Documento legal', contenido: 'Contenido', actualizado: 'Última actualización: {fecha}' },
};

export default es;
export type Diccionario = typeof es;
