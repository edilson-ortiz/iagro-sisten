import type { Diccionario } from './es';

/** Site texts in English */
const en: Diccionario = {
  meta: {
    titulo: 'IAGRO · Artificial intelligence for agriculture: rain forecast and rain gauges in Santa Cruz, Bolivia',
    descripcion: 'Artificial intelligence for farming: rain forecast for your field, real-time digital rain gauges, radar and WhatsApp alerts for growers in Santa Cruz, Bolivia. IAGRO app on Google Play. Free trial.',
    claves: ['rain forecast Santa Cruz Bolivia', 'digital rain gauge Bolivia', 'agricultural weather Bolivia', 'rain radar Bolivia',
      'WhatsApp rain alerts', 'agricultural weather station', 'weather forecast for farming', 'AI for agriculture', 'AI WhatsApp agent', 'IAGRO'],
  },

  cabecera: {
    sub: 'Weather & Agro Data',
    secciones: 'Sections',
    nav: { ia: 'AI', pluviometros: 'Rain gauges', pronostico: 'Forecast', cultivos: 'Crops', app: 'App', planes: 'Plans', radar: 'Radar', agente: 'WhatsApp agent' },
    ingresar: 'Log in',
    idioma: 'Language',
  },

  pie: {
    descripcion: 'Rain forecast for your field, real-time digital rain gauges, radar and WhatsApp alerts for growers in Santa Cruz, Bolivia.',
    enlaces: {
      pluviometros: 'Real-time rain gauges', pronostico: 'Rain forecast for Santa Cruz', cultivos: 'Weather for soybean, corn, wheat and more',
      agente: 'WhatsApp agent', app: 'IAGRO app on Google Play', planes: 'Plans', radar: 'Rain radar', contacto: 'Contact',
    },
    legal: 'Legal',
    privacidad: 'Privacy policy',
    terminos: 'Terms of service',
    derechos: '© {anio} Iagro 360 - A business of Edilson Ortiz Serrano - Tax ID (NIT) 9674845011 - Santa Cruz, Bolivia. All rights reserved.',
  },

  inicio: {
    chip: 'Artificial intelligence for agriculture · Santa Cruz, Bolivia',
    tituloIa: 'Artificial intelligence',
    tituloResto: 'for your farm:',
    frases: ['the rain forecast for your field', 'alerts before it rains', 'an agent on your WhatsApp', 'real-time rain gauges', 'advice for your crop'],
    bajada: 'IAGRO uses AI everywhere: in the forecast for the exact spot of your field, in the agent that answers you on WhatsApp, in the alerts and in the app. With real data from our rain gauges in Santa Cruz.',
    hablarAgente: 'Talk to the agent',
    msgLote: 'Hi, I want the forecast for my field',
    diasGratis: '{n} days free',
    sinInstalar: 'Nothing to install',
    pagoQr: 'Pay by QR',
    vivo: 'LIVE',
    vivoAria: 'Live rain gauge: {nombre}, {mm} millimeters today',
    hoy: 'today',
    estacionesAria: '{n} of {total} stations online',
    estacionesEnLinea: 'stations online',
    cifras: ['the AI agent answers', 'days of forecast for your field', 'and the forecast updates', 'crops with stage-by-stage advice'],

    pluvioEtiqueta: 'Rain gauge network',
    pluvioTitulo: 'Rain measured in the field, in real time',
    pluvioTexto: 'Tap a station on the map and see how much it rained in the last 24 hours, the month or the whole season.',
    pluvioEjemplo: 'Sample data · real network readings coming soon',

    pronoEtiqueta: 'Forecast',
    pronoTitulo: 'Rain in Santa Cruz over the next 7 days',
    pronoTexto: 'This is the general forecast for the city. The WhatsApp agent gives you the one for your field with your location.',

    cultivosEtiqueta: 'For your crop',
    cultivosTitulo: 'The weather that matters at each stage of your crop',
    cultivosTexto: 'Soybean, corn, wheat, sunflower, sugarcane or rice: choose your crop, move the days since sowing and see what weather to watch and what IAGRO alerts you about.',

    agenteEtiqueta: 'WhatsApp agent',
    agenteTitulo: 'Ask the way you talk. It answers in seconds.',
    agenteTexto: '“Will it rain tomorrow?”, “rain in Montero”, “what time will it rain?”. The IAGRO agent understands the way you write and answers with the forecast for your field, with images, radar and buttons.',
    agenteLista: ['📍 Forecast for the exact spot of your field', '📡 Live rain radar, centered on your farm', '🔔 Alerts before rain, heat and frost', '💳 Pay for your plan by QR, in the same chat'],
    escribirAgente: 'Message the agent',
    msgHola: 'Hi',

    appCelLluvia: 'Rain today · {nombre}',
    appCelCampana: 'Season',
    appCelAlerta: '🔔 Rain on your field Thursday 4:00 PM',
    appEtiqueta: 'IAGRO app',
    appTitulo: 'Your rain gauges, the radar and your history in your pocket',
    appTexto: 'See the rain at your stations in real time, compare seasons, get alerts and check the radar from the IAGRO app for Android.',
    appLista: ['📊 Rain history by day, month and season', '🗺️ Map with all your stations', '🔔 Notifications with sound before it rains'],

    planesEtiqueta: 'Plans',
    planesTitulo: 'Start for free.',
    planesDesde: 'Then from {monto} a month.',
    planesTexto: '{n}-day free trial. Then choose your plan and pay by QR from your banking app.',
    planSello: '⭐ Most popular',
    planAlMes: '{monto} a month',
    planDias: '{n} days',
    planIncluye: ['Forecast for your field', 'Radar and alerts', 'WhatsApp agent'],
    planElegir: 'Choose {plan}',
    planMsg: 'I want the {plan} plan',
    planesNombres: { Mensual: 'Monthly', Trimestral: 'Quarterly', Semestral: 'Semiannual', Anual: 'Annual', Prueba: 'Trial' },

    pasosEtiqueta: 'How it works',
    pasosTitulo: 'The weather for your field in 3 steps',
    pasos: [
      { t: 'Message the agent', d: 'Say “hi” to the IAGRO WhatsApp. Nothing to download.' },
      { t: 'Send your location', d: 'With 📎 → Location, the spot of your field. It stays saved.' },
      { t: 'Ask whenever you want', d: 'Forecast, radar and alerts for your field, every day.' },
    ],

    faqEtiqueta: 'Frequently asked questions',
    faqTitulo: 'What growers ask us most',
    preguntas: [
      { p: 'How do I get the rain forecast for my field?', r: 'Message the IAGRO agent on WhatsApp and send the location of your field with 📎. From then on it answers with the forecast for that spot: today, tomorrow, the week and what time it will rain.' },
      { p: 'What is a digital rain gauge and how does it help me?', r: 'It is a device that measures every millimeter of rain on your farm and sends it automatically, in real time. You see how much it rained today, this month and this season without going out to check the gauge.' },
      { p: 'How much does it cost?', r: 'You get a free trial. Then you choose a monthly, quarterly, semiannual or annual plan and pay by QR from your banking app.' },
      { p: 'Does it work in my area?', r: 'Yes, all over Santa Cruz and the rest of Bolivia: the forecast is calculated for the exact spot of your field. Rain gauges are installed in the farming areas.' },
      { p: 'Do I need to install anything?', r: 'No. The agent works on the WhatsApp you already have. If you want to see your rain gauges, history and the radar, download the IAGRO app from Google Play.' },
      { p: 'How reliable is the forecast?', r: 'We average several weather models and cross-check them with the rain our gauges measure, to give you the most likely figure for your field.' },
    ],

    finalTitulo: 'Will it rain on your field tomorrow?',
    finalTexto: 'Ask the IAGRO agent now. It is free to start.',
    finalBoton: 'Will it rain tomorrow?',
    flotanteAria: 'Message IAGRO on WhatsApp',

    semana: { hoy: 'Today', manana: 'Tomorrow', seco: 'dry', actualizando: 'The forecast is updating.', pedir: 'Ask the WhatsApp agent for it →', msgPedir: 'Show forecast' },

    nodos: [
      { id: 'pronostico', corto: 'Forecast', titulo: 'AI forecast', texto: 'It combines several weather models and brings them to the exact spot of your field: rain, time and probability for the next 7 days.', accion: 'See the forecast' },
      { id: 'agente', corto: 'Agent', titulo: 'WhatsApp agent', texto: 'It understands how you write, even with typos: “will it rain tomorrow?”, “rain in Montero”. It answers instantly with images, radar and buttons.', accion: 'Message the agent' },
      { id: 'alertas', corto: 'Alerts', titulo: 'Smart alerts', texto: 'It watches the forecast for your field day and night and warns you before rain, heat, frost or strong wind.', accion: 'Turn on alerts' },
      { id: 'pluviometros', corto: 'Rain gauges', titulo: 'Digital rain gauges', texto: 'Every millimeter measured in the field arrives in real time and is compared with the normal for the season in your area.', accion: 'See the network' },
      { id: 'app', corto: 'App', titulo: 'IAGRO app', texto: 'Your stations, rain history, radar and alerts with sound, all on your Android phone.', accion: 'Discover the app' },
      { id: 'cultivos', corto: 'Crops', titulo: 'Crop advice', texto: 'Based on your crop and its stage, it tells you what weather to watch: spraying windows, risk at flowering, dry days to harvest.', accion: 'See my crop' },
    ],
    msgAlertas: 'I want to receive rain alerts',
  },

  agenteDemo: {
    escribiendo: 'typing…',
    enLinea: 'online',
    hoy: 'TODAY',
    probar: 'Try “{texto}” on my WhatsApp',
    preguntas: [
      { boton: '🌦️ See forecast', texto: 'See forecast', respuesta: ['🌧️ Rain on your field: *Thursday from 4:00 PM, about 18 mm* (80%), mostly in the afternoon.', 'Before that, 2 dry days: a good time to spray, early in the morning.'] },
      { boton: '⏰ What time will it rain?', texto: 'What time will it rain?', respuesta: ['🌧️ Next rain on your field:', '*Thursday from 4:00 PM*, about 18 mm (80%).', 'Then: Fri 3 mm, Sun 0.4 mm.'] },
      { boton: '📡 See radar', texto: 'See radar', respuesta: ['📡 Live rain radar, centered on *your location*.', 'Tap *See radar* to move the map and see where the rain is coming from.'] },
      { boton: '📍 Rain in Montero', texto: 'Rain in Montero', respuesta: ['📍 *Montero*', '☀️ No significant rain in the coming days. Hot: up to 35°.', 'Is this your area? Tap *Save this place*.'] },
    ],
  },

  botonApp: { disponible: 'Get it on', buscala: 'Find it on', abrir: 'Open the app' },

  cultivosUi: {
    tabs: 'Crop',
    planta: '{cultivo} at {n} days',
    diasDesde: 'days since sowing',
    ciclo: '{epoca} · cycle of about {n} days',
    teAvisa: 'IAGRO alerts you about',
    deslizador: 'Days since sowing',
    verCrecer: '▶ Watch it grow',
    creciendo: 'Growing…',
    preguntar: 'Ask about my {cultivo}',
    mensaje: 'Hi, I have {cultivo} at the {etapa} stage. What is the weather looking like for my field?',
  },

  cultivos: {
    soya: { nombre: 'Soybean', epoca: 'Summer and winter', etapas: [
      ['Sowing and emergence', 'Soil moisture so it emerges evenly. A very heavy rain right after sowing can crust the soil.', 'How much it rained on your field and whether heavy rain is coming'],
      ['Growth', 'Windows without rain or wind to spray herbicides and insecticides.', 'The best hours to spray'],
      ['Flowering', 'Lack of water and strong heat make flowers and pods drop.', 'Hot days and weeks without rain'],
      ['Grain filling', 'Water at this stage defines grain weight and yield.', 'Season rainfall compared with normal'],
      ['Maturity and harvest', 'Dry days to harvest. Rain delays threshing and damages the grain.', 'When dry days are coming to start harvesting'],
    ] },
    maiz: { nombre: 'Corn', epoca: 'Summer and winter', etapas: [
      ['Sowing and emergence', 'Moist soil without waterlogging for good establishment.', 'Rain on your field over the last few days'],
      ['Growth', 'Fertilize with moist soil and spray without wind.', 'Expected rain to make the most of the fertilizer'],
      ['Flowering', 'The most sensitive stage: drought and strong heat affect pollination.', 'Heat waves and days without rain'],
      ['Grain filling', 'Water is still key to fill the ear.', 'Accumulated rain and the week’s forecast'],
      ['Maturity and harvest', 'Dry days so the grain dries down for harvest.', 'Dry windows to harvest'],
    ] },
    trigo: { nombre: 'Wheat', epoca: 'Winter', etapas: [
      ['Sowing and emergence', 'It is sown with the moisture left from summer: every millimeter counts.', 'Accumulated rain before sowing'],
      ['Tillering', 'Frosts and cold southern winds (surazos) slow growth.', 'Frosts and cold fronts in advance'],
      ['Heading and flowering', 'A frost or strong heat at flowering damages the head.', 'Frost alert the night before'],
      ['Grain filling', 'Lack of water makes the grain smaller.', 'Expected rain in the coming days'],
      ['Maturity and harvest', 'Rain at harvest can make the grain sprout in the head.', 'Dry days to harvest'],
    ] },
    girasol: { nombre: 'Sunflower', epoca: 'Winter', etapas: [
      ['Sowing and emergence', 'Moisture to emerge and soil without crusting.', 'Recent rain and what is coming'],
      ['Growth', 'Spraying with little wind and no rain nearby.', 'The best hours to spray'],
      ['Bud and flowering', 'It needs water. Strong wind can knock plants over.', 'Strong wind and days without rain'],
      ['Grain filling', 'Water defines filling and oil content.', 'Season rainfall'],
      ['Maturity and harvest', 'Dry days to harvest on time.', 'Dry windows to harvest'],
    ] },
    cana: { nombre: 'Sugarcane', epoca: 'All year round', etapas: [
      ['Sprouting', 'Soil moisture so the stalks sprout well.', 'Rain over the last few weeks'],
      ['Tillering', 'Steady rain and heat favor more stalks.', 'The week’s rain forecast'],
      ['Grand growth', 'This is when it needs the most water: the rainy season defines tonnage.', 'Accumulated rain compared with normal'],
      ['Ripening and harvest', 'Dry days and cool nights raise sugar content. Frosts damage the cane.', 'Frosts and dry days for the harvest'],
    ] },
    arroz: { nombre: 'Rice', epoca: 'Summer', etapas: [
      ['Sowing and emergence', 'Even soil moisture to emerge.', 'Rain on your field day by day'],
      ['Tillering', 'Keep the water and spray with no rain nearby.', 'Expected rain before spraying'],
      ['Flowering', 'Cold and strong wind at flowering leave empty grains.', 'Cold fronts and strong wind'],
      ['Grain filling', 'Water is still key for filling.', 'Season rainfall'],
      ['Maturity and harvest', 'Dry days to harvest without losses.', 'Dry windows to harvest'],
    ] },
  },

  pluvio: {
    periodos: { '24h': 'Last 24 h', '30d': '30 days', campana: 'Season' },
    enPeriodo: { '24h': 'the last 24 hours', '30d': 'the last 30 days', campana: 'the season' },
    mapa: 'Rain gauge map',
    mapaNota: 'Santa Cruz · size shows today’s rain',
    puntoAria: '{nombre}: {mm} mm today',
    zona: '{zona} area',
    enLinea: 'Online · {n} min ago',
    sinConexion: 'Offline',
    kpis: { hoy: 'Rain today', hora: 'Last hour', humedad: 'Humidity', temperatura: 'Temperature' },
    periodo: 'Period',
    normal: 'normal {n} mm',
    total: 'in {periodo} · tap a bar',
    lluviaNormal: 'normal rain',
    dias: { Dom: 'Sun', Lun: 'Mon', Mar: 'Tue', Mié: 'Wed', Jue: 'Thu', Vie: 'Fri', Sáb: 'Sat' },
    meses: { Oct: 'Oct', Nov: 'Nov', Dic: 'Dec', Ene: 'Jan', Feb: 'Feb', Mar: 'Mar' },
    zonas: { Este: 'East', Norte: 'North', 'Norte integrado': 'Integrated North' },
  },

  contacto: {
    titulo: 'Contact — Iagro',
    descripcion: 'Contact Iagro by WhatsApp or email. We are in Santa Cruz de la Sierra, Bolivia. Ask us about weather stations and digital rain gauges.',
    etiqueta: 'Contact',
    h1: 'Let’s talk about the weather on your farm',
    bajada: 'Tell us where your field is and what you need to monitor. We answer by WhatsApp or email within 24 business hours.',
    formTitulo: 'Send us a message',
    email: 'Email',
    whatsapp: 'WhatsApp',
    legales: 'Legal details',
    razon: 'Legal name',
    nit: 'Tax ID (NIT)',
    emprendimiento: 'Business',
    direccion: 'Address',
    direccionValor: 'Santa Cruz de la Sierra, Bolivia',
    waTitulo: 'Message us directly on WhatsApp',
    waTexto: 'Quick answers about installation and prices.',
    mapa: 'Iagro location, Santa Cruz',
  },

  form: {
    nombre: 'Full name', nombrePh: 'Your first and last name',
    telefono: 'WhatsApp / Phone',
    email: 'Email', emailPh: 'you@email.com',
    ubicacion: 'Field location', ubicacionPh: 'State, municipality or area',
    mensaje: 'Tell us what you need', mensajePh: 'Type of crop, field size, what you would like to monitor...',
    enviar: 'Send message',
    notaAntes: 'By sending this form you accept our',
    notaEnlace: 'Privacy Policy',
    notaDespues: '. We will only contact you to answer your inquiry.',
    wa: { hola: 'Hi Iagro, I am {nombre}.', contacto: 'My contact: {v}', email: 'Email: {v}', ubicacion: 'My field location: {v}', detalle: 'Details: {v}' },
  },

  radar: {
    titulo: 'Rain radar — Iagro',
    descripcion: 'Every registered grower has a personal rain radar centered on their farm. You get it on WhatsApp.',
    etiqueta: 'Rain radar',
    h1: 'Your radar, centered on your farm',
    texto: 'Every registered grower has their own rain radar with the precipitation forecast over their field. You get the link on WhatsApp when you register with the Iagro assistant.',
    boton: 'Register my farm',
  },

  noEncontrada: {
    titulo: 'Page not found — Iagro',
    etiqueta: 'Error 404',
    h1: 'This page does not exist',
    texto: 'The link you followed does not match any Iagro page. Go back home or contact us if you think this is a mistake.',
    boton: 'Back to home',
  },

  legal: { etiqueta: 'Legal document', contenido: 'Contents', actualizado: 'Last updated: {fecha}' },
};

export default en;
