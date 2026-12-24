import type { Diccionario } from './es';

/** Textos do site em português (Brasil) */
const pt: Diccionario = {
  meta: {
    titulo: 'IAGRO · Inteligência artificial para o agro: previsão de chuva e pluviômetros em Santa Cruz, Bolívia',
    descripcion: 'Inteligência artificial para a agricultura: previsão de chuva para o seu talhão, pluviômetros digitais em tempo real, radar e alertas pelo WhatsApp para produtores de Santa Cruz, Bolívia. App IAGRO no Google Play. Teste grátis.',
    claves: ['previsão de chuva Santa Cruz Bolívia', 'pluviômetro digital', 'clima agrícola Bolívia', 'radar de chuva',
      'alertas de chuva WhatsApp', 'estação meteorológica agrícola', 'previsão do tempo para o agro', 'inteligência artificial agricultura', 'IA para o agro', 'agente de IA WhatsApp', 'IAGRO'],
  },

  cabecera: {
    sub: 'Clima & Agro Data',
    secciones: 'Seções',
    nav: { ia: 'IA', pluviometros: 'Pluviômetros', pronostico: 'Previsão', cultivos: 'Culturas', app: 'App', planes: 'Planos', radar: 'Radar', agente: 'Agente de WhatsApp' },
    ingresar: 'Entrar',
    idioma: 'Idioma',
  },

  pie: {
    descripcion: 'Previsão de chuva para o seu talhão, pluviômetros digitais em tempo real, radar e alertas pelo WhatsApp para produtores de Santa Cruz, Bolívia.',
    enlaces: {
      pluviometros: 'Pluviômetros em tempo real', pronostico: 'Previsão de chuva em Santa Cruz', cultivos: 'Clima para soja, milho, trigo e mais',
      agente: 'Agente de WhatsApp', app: 'App IAGRO no Google Play', planes: 'Planos', radar: 'Radar de chuva', contacto: 'Contato',
    },
    legal: 'Legal',
    privacidad: 'Política de privacidade',
    terminos: 'Termos de serviço',
    derechos: '© {anio} Iagro 360 - Empreendimento de Edilson Ortiz Serrano - NIT 9674845011 - Santa Cruz, Bolívia. Todos os direitos reservados.',
  },

  inicio: {
    chip: 'Inteligência artificial para a agricultura · Santa Cruz, Bolívia',
    tituloIa: 'Inteligência artificial',
    tituloResto: 'para o seu campo:',
    frases: ['a previsão de chuva do seu talhão', 'alertas antes de chover', 'um agente no seu WhatsApp', 'pluviômetros em tempo real', 'dicas para a sua lavoura'],
    bajada: 'A IAGRO usa IA em tudo: na previsão para o ponto exato do seu talhão, no agente que responde pelo WhatsApp, nos alertas e no app. Com dados reais dos nossos pluviômetros em Santa Cruz.',
    hablarAgente: 'Falar com o agente',
    msgLote: 'Olá, quero a previsão do meu talhão',
    diasGratis: '{n} dias grátis',
    sinInstalar: 'Sem instalar nada',
    pagoQr: 'Pagamento por QR',
    vivo: 'AO VIVO',
    vivoAria: 'Pluviômetro ao vivo: {nombre}, {mm} milímetros hoje',
    hoy: 'hoje',
    estacionesAria: '{n} de {total} estações online',
    estacionesEnLinea: 'estações online',
    cifras: ['o agente de IA responde', 'dias de previsão para o seu talhão', 'e a previsão se atualiza', 'culturas com dicas por fase'],

    pluvioEtiqueta: 'Rede de pluviômetros',
    pluvioTitulo: 'Chuva medida no campo, em tempo real',
    pluvioTexto: 'Toque em uma estação do mapa e veja quanto choveu nas últimas 24 horas, no mês ou em toda a safra.',
    pluvioEjemplo: 'Dados de exemplo · em breve com as leituras reais da rede',

    pronoEtiqueta: 'Previsão',
    pronoTitulo: 'Chuva em Santa Cruz nos próximos 7 dias',
    pronoTexto: 'Esta é a previsão geral da cidade. A do seu talhão o agente de WhatsApp envia com a sua localização.',

    cultivosEtiqueta: 'Para a sua lavoura',
    cultivosTitulo: 'O clima que importa em cada fase da sua lavoura',
    cultivosTexto: 'Soja, milho, trigo, girassol, cana ou arroz: escolha a sua cultura, mova os dias desde o plantio e veja o que vigiar no clima e sobre o que a IAGRO te avisa.',

    agenteEtiqueta: 'Agente de WhatsApp',
    agenteTitulo: 'Pergunte do seu jeito. Ele responde em segundos.',
    agenteTexto: '“Vai chover amanhã?”, “chuva em Montero”, “que horas vai chover?”. O agente da IAGRO entende o seu jeito de escrever e responde com a previsão do seu talhão, com imagem, radar e botões.',
    agenteLista: ['📍 Previsão do ponto exato do seu talhão', '📡 Radar de chuva ao vivo, centrado no seu campo', '🔔 Alertas antes da chuva, do calor e da geada', '💳 Você paga o seu plano por QR, no mesmo chat'],
    escribirAgente: 'Escrever ao agente',
    msgHola: 'Olá',

    appCelLluvia: 'Chuva hoje · {nombre}',
    appCelCampana: 'Safra',
    appCelAlerta: '🔔 Chuva no seu talhão quinta às 16:00',
    appEtiqueta: 'App IAGRO',
    appTitulo: 'Seus pluviômetros, o radar e o seu histórico no bolso',
    appTexto: 'Veja a chuva das suas estações em tempo real, compare safras, receba os alertas e consulte o radar no app IAGRO para Android.',
    appLista: ['📊 Histórico de chuva por dia, mês e safra', '🗺️ Mapa com todas as suas estações', '🔔 Notificações com som antes da chuva'],

    planesEtiqueta: 'Planos',
    planesTitulo: 'Comece grátis.',
    planesDesde: 'Depois, a partir de {monto} por mês.',
    planesTexto: '{n} dias de teste grátis. Depois você escolhe o seu plano e paga por QR no app do seu banco.',
    planSello: '⭐ O mais escolhido',
    planAlMes: '{monto} por mês',
    planDias: '{n} dias',
    planIncluye: ['Previsão do seu talhão', 'Radar e alertas', 'Agente de WhatsApp'],
    planElegir: 'Escolher {plan}',
    planMsg: 'Quero o plano {plan}',
    planesNombres: { Mensual: 'Mensal', Trimestral: 'Trimestral', Semestral: 'Semestral', Anual: 'Anual', Prueba: 'Teste' },

    pasosEtiqueta: 'Como funciona',
    pasosTitulo: 'Em 3 passos você tem o clima do seu talhão',
    pasos: [
      { t: 'Escreva ao agente', d: 'Um “olá” no WhatsApp da IAGRO. Sem baixar nada.' },
      { t: 'Envie a sua localização', d: 'Com 📎 → Localização, o ponto do seu talhão. Fica salvo.' },
      { t: 'Pergunte quando quiser', d: 'Previsão, radar e alertas do seu talhão, todos os dias.' },
    ],

    faqEtiqueta: 'Perguntas frequentes',
    faqTitulo: 'O que os produtores mais nos perguntam',
    preguntas: [
      { p: 'Como recebo a previsão de chuva do meu talhão?', r: 'Escreva ao agente da IAGRO pelo WhatsApp e envie a localização do seu talhão com 📎. A partir daí ele responde com a previsão desse ponto: hoje, amanhã, a semana e a que horas vai chover.' },
      { p: 'O que é um pluviômetro digital e para que serve?', r: 'É um equipamento que mede cada milímetro de chuva no seu campo e envia sozinho, em tempo real. Você vê quanto choveu hoje, no mês e na safra, sem ir conferir o pluviômetro.' },
      { p: 'Tem custo?', r: 'Você tem um teste grátis. Depois escolhe um plano mensal, trimestral, semestral ou anual e paga por QR no app do seu banco.' },
      { p: 'Funciona na minha região?', r: 'Sim, em todo Santa Cruz e no resto da Bolívia: a previsão é calculada para o ponto exato do seu talhão. Os pluviômetros são instalados nas regiões produtoras.' },
      { p: 'Preciso instalar alguma coisa?', r: 'Não. O agente funciona no WhatsApp que você já tem. Se quiser ver seus pluviômetros, históricos e o radar, baixe o app IAGRO no Google Play.' },
      { p: 'Quão confiável é a previsão?', r: 'Fazemos a média de vários modelos meteorológicos e cruzamos com a chuva que os nossos pluviômetros medem, para te dar o dado mais provável do seu talhão.' },
    ],

    finalTitulo: 'Vai chover amanhã no seu talhão?',
    finalTexto: 'Pergunte agora ao agente da IAGRO. É grátis para começar.',
    finalBoton: 'Vai chover amanhã?',
    flotanteAria: 'Escrever à IAGRO pelo WhatsApp',

    semana: { hoy: 'Hoje', manana: 'Amanhã', seco: 'seco', actualizando: 'A previsão está sendo atualizada.', pedir: 'Peça ao agente de WhatsApp →', msgPedir: 'Ver previsão' },

    nodos: [
      { id: 'pronostico', corto: 'Previsão', titulo: 'Previsão com IA', texto: 'Combina vários modelos do tempo e os leva ao ponto exato do seu talhão: chuva, hora e probabilidade para os próximos 7 dias.', accion: 'Ver a previsão' },
      { id: 'agente', corto: 'Agente', titulo: 'Agente de WhatsApp', texto: 'Entende como você escreve, mesmo com erros: “vai chover amanhã?”, “chuva em Montero”. Responde na hora com imagem, radar e botões.', accion: 'Escrever ao agente' },
      { id: 'alertas', corto: 'Alertas', titulo: 'Alertas inteligentes', texto: 'Vigia a previsão do seu talhão dia e noite e te avisa antes da chuva, do calor, da geada ou do vento forte.', accion: 'Ativar alertas' },
      { id: 'pluviometros', corto: 'Pluviômetros', titulo: 'Pluviômetros digitais', texto: 'Cada milímetro medido no campo chega em tempo real e é comparado com o normal da safra na sua região.', accion: 'Ver a rede' },
      { id: 'app', corto: 'App', titulo: 'App IAGRO', texto: 'Suas estações, o histórico de chuva, o radar e os alertas com som, tudo no seu celular Android.', accion: 'Conhecer o app' },
      { id: 'cultivos', corto: 'Culturas', titulo: 'Dicas por cultura', texto: 'De acordo com a sua cultura e a fase dela, diz o que olhar no clima: janelas para aplicar, risco na floração, dias secos para colher.', accion: 'Ver a minha cultura' },
    ],
    msgAlertas: 'Quero receber alertas de chuva',
  },

  agenteDemo: {
    escribiendo: 'digitando…',
    enLinea: 'online',
    hoy: 'HOJE',
    probar: 'Testar “{texto}” no meu WhatsApp',
    preguntas: [
      { boton: '🌦️ Ver previsão', texto: 'Ver previsão', respuesta: ['🌧️ Chuva no seu talhão: *quinta a partir das 16:00, uns 18 mm* (80%), principalmente à tarde.', 'Antes, 2 dias secos: bom momento para aplicar, cedo.'] },
      { boton: '⏰ Que horas vai chover?', texto: 'Que horas vai chover?', respuesta: ['🌧️ Próxima chuva no seu talhão:', '*Quinta a partir das 16:00*, uns 18 mm (80%).', 'Depois: sex 3 mm, dom 0,4 mm.'] },
      { boton: '📡 Ver radar', texto: 'Ver radar', respuesta: ['📡 Radar de chuva ao vivo, centrado na *sua localização*.', 'Toque em *Ver radar* para mover o mapa e ver por onde vem a chuva.'] },
      { boton: '📍 Chuva em Montero', texto: 'Chuva em Montero', respuesta: ['📍 *Montero*', '☀️ Sem chuvas importantes nos próximos dias. Com calor: até 35°.', 'É a sua região? Toque em *Salvar este lugar*.'] },
    ],
  },

  botonApp: { disponible: 'Disponível no', buscala: 'Procure no', abrir: 'Abrir o app' },

  cultivosUi: {
    tabs: 'Cultura',
    planta: '{cultivo} aos {n} dias',
    diasDesde: 'dias desde o plantio',
    ciclo: '{epoca} · ciclo de cerca de {n} dias',
    teAvisa: 'A IAGRO te avisa',
    deslizador: 'Dias desde o plantio',
    verCrecer: '▶ Ver crescer',
    creciendo: 'Crescendo…',
    preguntar: 'Perguntar sobre {cultivo}',
    mensaje: 'Olá, tenho {cultivo} na fase de {etapa}. Como está o clima para o meu talhão?',
  },

  cultivos: {
    soya: { nombre: 'Soja', epoca: 'Verão e inverno', etapas: [
      ['Plantio e emergência', 'Umidade no solo para nascer por igual. Uma chuva muito forte depois do plantio pode encrostar o solo.', 'Quanto choveu no seu talhão e se vem chuva forte'],
      ['Crescimento', 'Janelas sem chuva nem vento para aplicar herbicidas e inseticidas.', 'Os melhores horários para aplicar'],
      ['Floração', 'A falta de água e o calor forte fazem cair flores e vagens.', 'Dias de calor e semanas sem chuva'],
      ['Enchimento de grãos', 'A água nesta fase define o peso do grão e a produtividade.', 'Chuva acumulada da safra frente ao normal'],
      ['Maturação e colheita', 'Dias secos para colher. A chuva atrasa a colheita e estraga o grão.', 'Quando vêm dias secos para entrar na colheita'],
    ] },
    maiz: { nombre: 'Milho', epoca: 'Verão e inverno', etapas: [
      ['Plantio e emergência', 'Solo úmido e sem encharcar para uma boa implantação.', 'Chuva dos últimos dias no seu talhão'],
      ['Crescimento', 'Adubar com o solo úmido e aplicar sem vento.', 'Chuva esperada para aproveitar o adubo'],
      ['Floração', 'É a fase mais sensível: a seca e o calor forte afetam a polinização.', 'Ondas de calor e dias sem chuva'],
      ['Enchimento de grãos', 'A água continua sendo chave para encher a espiga.', 'Chuva acumulada e previsão da semana'],
      ['Maturação e colheita', 'Dias secos para o grão perder umidade e colher.', 'Janelas secas para colher'],
    ] },
    trigo: { nombre: 'Trigo', epoca: 'Inverno', etapas: [
      ['Plantio e emergência', 'É plantado com a umidade que ficou do verão: cada milímetro conta.', 'Chuva acumulada antes do plantio'],
      ['Perfilhamento', 'As geadas e as frentes frias (surazos) freiam o crescimento.', 'Geadas e frentes frias com antecedência'],
      ['Espigamento e floração', 'Uma geada ou um calor forte na floração danifica a espiga.', 'Alerta de geada na noite anterior'],
      ['Enchimento de grãos', 'A falta de água diminui o grão.', 'Chuva esperada nos próximos dias'],
      ['Maturação e colheita', 'Chuva na colheita pode fazer o grão germinar na espiga.', 'Dias secos para colher'],
    ] },
    girasol: { nombre: 'Girassol', epoca: 'Inverno', etapas: [
      ['Plantio e emergência', 'Umidade para nascer e solo sem encrostar.', 'Chuva recente e a que vem'],
      ['Crescimento', 'Aplicações com pouco vento e sem chuva próxima.', 'Os melhores horários para aplicar'],
      ['Botão floral e floração', 'Precisa de água. O vento forte pode derrubar as plantas.', 'Vento forte e dias sem chuva'],
      ['Enchimento de grãos', 'A água define o enchimento e o teor de óleo.', 'Chuva acumulada da safra'],
      ['Maturação e colheita', 'Dias secos para colher a tempo.', 'Janelas secas para colher'],
    ] },
    cana: { nombre: 'Cana-de-açúcar', epoca: 'O ano todo', etapas: [
      ['Brotação', 'Umidade no solo para os colmos brotarem bem.', 'Chuva das últimas semanas'],
      ['Perfilhamento', 'Chuvas regulares e calor favorecem mais colmos.', 'Previsão de chuva da semana'],
      ['Grande crescimento', 'É quando mais precisa de água: a época de chuvas define a tonelagem.', 'Chuva acumulada frente ao normal'],
      ['Maturação e safra', 'Dias secos e noites frescas aumentam o açúcar. As geadas danificam a cana.', 'Geadas e dias secos para a safra'],
    ] },
    arroz: { nombre: 'Arroz', epoca: 'Verão', etapas: [
      ['Plantio e emergência', 'Umidade uniforme no solo para nascer.', 'Chuva do seu talhão dia a dia'],
      ['Perfilhamento', 'Manter a água e aplicar sem chuva próxima.', 'Chuva esperada antes de aplicar'],
      ['Floração', 'O frio e o vento forte na floração deixam grãos chochos.', 'Frentes frias e vento forte'],
      ['Enchimento de grãos', 'A água continua sendo chave para o enchimento.', 'Chuva acumulada da safra'],
      ['Maturação e colheita', 'Dias secos para colher sem perdas.', 'Janelas secas para colher'],
    ] },
  },

  pluvio: {
    periodos: { '24h': 'Últimas 24 h', '30d': '30 dias', campana: 'Safra' },
    enPeriodo: { '24h': 'as últimas 24 horas', '30d': 'os últimos 30 dias', campana: 'a safra' },
    mapa: 'Mapa dos pluviômetros',
    mapaNota: 'Santa Cruz · o tamanho é a chuva de hoje',
    puntoAria: '{nombre}: {mm} mm hoje',
    zona: 'Região {zona}',
    enLinea: 'Online · há {n} min',
    sinConexion: 'Sem conexão',
    kpis: { hoy: 'Chuva hoje', hora: 'Última hora', humedad: 'Umidade', temperatura: 'Temperatura' },
    periodo: 'Período',
    normal: 'normal {n} mm',
    total: 'em {periodo} · toque em uma barra',
    lluviaNormal: 'chuva normal',
    dias: { Dom: 'Dom', Lun: 'Seg', Mar: 'Ter', Mié: 'Qua', Jue: 'Qui', Vie: 'Sex', Sáb: 'Sáb' },
    meses: { Oct: 'Out', Nov: 'Nov', Dic: 'Dez', Ene: 'Jan', Feb: 'Fev', Mar: 'Mar' },
    zonas: { Este: 'Leste', Norte: 'Norte', 'Norte integrado': 'Norte Integrado' },
  },

  contacto: {
    titulo: 'Contato — Iagro',
    descripcion: 'Fale com a Iagro pelo WhatsApp ou e-mail. Estamos em Santa Cruz de la Sierra, Bolívia. Consulte-nos sobre estações meteorológicas e pluviômetros digitais.',
    etiqueta: 'Contato',
    h1: 'Vamos falar do clima da sua fazenda',
    bajada: 'Conte onde fica o seu talhão e o que você precisa monitorar. Respondemos pelo WhatsApp ou e-mail em até 24 horas úteis.',
    formTitulo: 'Envie uma mensagem',
    email: 'E-mail',
    whatsapp: 'WhatsApp',
    legales: 'Dados legais',
    razon: 'Razão social',
    nit: 'NIT',
    emprendimiento: 'Empreendimento',
    direccion: 'Endereço',
    direccionValor: 'Santa Cruz de la Sierra, Bolívia',
    waTitulo: 'Fale direto pelo WhatsApp',
    waTexto: 'Resposta rápida para dúvidas sobre instalação e preços.',
    mapa: 'Localização da Iagro em Santa Cruz',
  },

  form: {
    nombre: 'Nome completo', nombrePh: 'Seu nome e sobrenome',
    telefono: 'WhatsApp / Telefone',
    email: 'E-mail', emailPh: 'voce@email.com',
    ubicacion: 'Localização do talhão', ubicacionPh: 'Estado, município ou região',
    mensaje: 'Conte o que você precisa', mensajePh: 'Tipo de cultura, tamanho da área, o que você gostaria de monitorar...',
    enviar: 'Enviar mensagem',
    notaAntes: 'Ao enviar este formulário você aceita a nossa',
    notaEnlace: 'Política de Privacidade',
    notaDespues: '. Entraremos em contato apenas para responder à sua consulta.',
    wa: { hola: 'Olá Iagro, sou {nombre}.', contacto: 'Meu contato: {v}', email: 'E-mail: {v}', ubicacion: 'Localização do meu talhão: {v}', detalle: 'Detalhe: {v}' },
  },

  radar: {
    titulo: 'Radar de chuva — Iagro',
    descripcion: 'Cada produtor cadastrado tem o seu radar de chuva pessoal, centrado no seu campo. Ele chega pelo WhatsApp.',
    etiqueta: 'Radar de chuva',
    h1: 'O seu radar, centrado no seu campo',
    texto: 'Cada produtor cadastrado tem o seu próprio radar de chuva com a previsão de precipitação sobre o seu talhão. O link chega pelo WhatsApp quando você se cadastra no assistente da Iagro.',
    boton: 'Cadastrar o meu campo',
  },

  noEncontrada: {
    titulo: 'Página não encontrada — Iagro',
    etiqueta: 'Erro 404',
    h1: 'Esta página não existe',
    texto: 'O link que você seguiu não corresponde a nenhuma página da Iagro. Volte ao início ou fale conosco se achar que é um erro.',
    boton: 'Voltar ao início',
  },

  legal: { etiqueta: 'Documento legal', contenido: 'Conteúdo', actualizado: 'Última atualização: {fecha}' },
};

export default pt;
