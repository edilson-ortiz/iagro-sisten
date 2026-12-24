import type { Idioma } from '@/lib/i18n/idiomas';

/**
 * Política de privacidad y términos de servicio en los tres idiomas. Las URLs /privacidad y /terminos
 * están registradas en Meta (WhatsApp Business): el español es el texto que vale; los otros son traducciones.
 * **texto** = negrita.
 */

export type Bloque =
  | { p: string }
  | { h3: string }
  | { ul: string[] }
  | { nota: string }
  | { tabla: { cab: [string, string]; filas: [string, string][] } };

export type Seccion = { id: string; titulo: string; bloques: Bloque[] };
export type Documento = { titulo: string; descripcion: string; actualizado: string; secciones: Seccion[] };

const EMAIL = 'serranoluizedil@gmail.com';
const WA = '+591 76871405';

// ------------------------------------------------------------------ Privacidad

const privacidadEs: Documento = {
  titulo: 'Política de Privacidad',
  descripcion: 'Política de privacidad de Iagro: cómo recolectamos, usamos y protegemos tus datos, incluyendo el uso de la API de WhatsApp Business para notificaciones.',
  actualizado: '20 de octubre de 2026',
  secciones: [
    { id: 'intro', titulo: 'Introducción', bloques: [
      { p: 'En **Iagro** operamos una red de estaciones meteorológicas y pluviómetros digitales para el sector agrícola, junto con la aplicación móvil **Iagro Clima** y un servicio de notificaciones a través de WhatsApp. Esta Política de Privacidad explica qué datos recolectamos, cómo los usamos, con quién los compartimos y qué derechos tenés sobre tu información.' },
      { p: 'Al usar nuestros equipos, la app Iagro Clima o nuestro canal de WhatsApp, aceptás las prácticas descritas en este documento.' },
    ] },
    { id: 'responsable', titulo: 'Responsable del tratamiento', bloques: [
      { p: 'El responsable del tratamiento de los datos personales descritos en esta política es **Edilson Ortiz Serrano**, NIT **9674845011**, titular del emprendimiento **Iagro 360**, con domicilio en Santa Cruz de la Sierra, Bolivia.' },
    ] },
    { id: 'datos-recolectados', titulo: 'Datos que recolectamos', bloques: [
      { p: 'Recolectamos distintos tipos de datos según cómo interactúes con nosotros:' },
      { h3: '3.1 Datos que nos das directamente' },
      { ul: ['Nombre y apellido', 'Número de teléfono / WhatsApp', 'Correo electrónico', 'Ubicación de la parcela o finca donde se instala el equipo', 'Información de contacto adicional que nos compartas por formulario, email o WhatsApp'] },
      { h3: '3.2 Datos generados por los equipos' },
      { ul: ['Mediciones de lluvia, humedad y condiciones ambientales registradas por el pluviómetro o estación meteorológica', 'Identificador del dispositivo y estado de conexión', 'Marca de tiempo de cada lectura'] },
      { h3: '3.3 Datos de uso de la app y WhatsApp' },
      { ul: ['Mensajes que nos enviás a través de WhatsApp para soporte o consultas', 'Preferencias de notificación (qué alertas querés recibir y con qué frecuencia)', 'Datos técnicos básicos del dispositivo móvil al usar la app Iagro Clima (modelo, sistema operativo, identificador de instalación)'] },
    ] },
    { id: 'whatsapp', titulo: 'Uso de la API de WhatsApp Business', bloques: [
      { p: 'Iagro utiliza la **API de WhatsApp Business de Meta** para enviarte notificaciones automáticas relacionadas con tu estación meteorológica o pluviómetro, por ejemplo: alertas de lluvia, resúmenes de datos, avisos de mantenimiento del equipo o respuestas a tus consultas.' },
      { p: 'Para que este servicio funcione, compartimos con Meta (a través de la infraestructura de la API de WhatsApp Business) la siguiente información, estrictamente necesaria para la entrega de mensajes:' },
      { ul: ['Tu número de teléfono asociado a WhatsApp', 'El contenido de los mensajes y notificaciones que te enviamos', 'Metadatos técnicos del mensaje (estado de entrega, hora de envío)'] },
      { nota: 'Meta procesa estos datos conforme a su propia Política de Privacidad y a los Términos de Servicio de WhatsApp Business. Iagro no controla cómo Meta procesa internamente esta información en su infraestructura; te recomendamos revisar las políticas de privacidad de WhatsApp/Meta para más detalle.' },
      { p: 'Podés dejar de recibir notificaciones por WhatsApp en cualquier momento respondiendo "BAJA" o "STOP" al chat, o contactándonos directamente por los medios indicados en la sección de contacto.' },
    ] },
    { id: 'finalidad', titulo: 'Finalidad del tratamiento', bloques: [
      { p: 'Usamos tus datos para:' },
      { ul: ['Instalar, configurar y dar mantenimiento a tu estación o pluviómetro digital', 'Enviarte notificaciones de clima, lluvia y alertas relevantes para tu cultivo', 'Mostrarte tus datos en tiempo real, históricos y pronósticos dentro de la app Iagro Clima', 'Responder tus consultas de soporte por WhatsApp, email o formulario de contacto', 'Mejorar nuestros equipos, la app y la precisión de los pronósticos', 'Cumplir obligaciones legales o contractuales aplicables'] },
    ] },
    { id: 'base-legal', titulo: 'Base legal', bloques: [
      { p: 'Tratamos tus datos en base a: (i) la ejecución del contrato de servicio que aceptás al contratar una estación o la app Iagro Clima; (ii) tu consentimiento explícito para recibir notificaciones por WhatsApp; y (iii) nuestro interés legítimo en mejorar el servicio y garantizar su correcto funcionamiento.' },
    ] },
    { id: 'comparticion', titulo: 'Con quién compartimos datos', bloques: [
      { p: 'No vendemos tus datos personales. Los compartimos únicamente con:' },
      { tabla: { cab: ['Tercero', 'Motivo'], filas: [
        ['Meta / WhatsApp Business API', 'Envío de notificaciones y mensajes automáticos'],
        ['Proveedores de hosting y servidores', 'Almacenamiento de datos de las estaciones y la app'],
        ['Proveedores de servicios de pronóstico meteorológico', 'Cruce de datos para generar pronósticos locales'],
        ['Autoridades competentes', 'Solo cuando exista una obligación legal de hacerlo'],
      ] } },
    ] },
    { id: 'conservacion', titulo: 'Conservación de datos', bloques: [
      { p: 'Conservamos los datos de mediciones (lluvia, humedad, históricos) mientras mantengas un equipo activo con nosotros, para que puedas consultar tu historial por campaña agrícola. Los datos de contacto se conservan mientras exista una relación comercial activa o hasta que solicites su eliminación.' },
    ] },
    { id: 'seguridad', titulo: 'Seguridad de la información', bloques: [
      { p: 'Aplicamos medidas técnicas y organizativas razonables para proteger tus datos contra accesos no autorizados, pérdida o alteración, incluyendo conexiones cifradas (HTTPS) y control de acceso a nuestras bases de datos.' },
    ] },
    { id: 'derechos', titulo: 'Tus derechos', bloques: [
      { p: 'Podés solicitarnos en cualquier momento:' },
      { ul: ['Acceder a los datos personales que tenemos sobre vos', 'Corregir datos inexactos o desactualizados', 'Solicitar la eliminación de tus datos', 'Oponerte al uso de tus datos para ciertas finalidades', 'Revocar tu consentimiento para recibir notificaciones por WhatsApp'] },
      { p: `Para ejercer estos derechos, escribinos a **${EMAIL}** o por WhatsApp al **${WA}**.` },
    ] },
    { id: 'eliminacion', titulo: 'Eliminación de datos', bloques: [
      { p: `Si querés que eliminemos tus datos personales y el historial asociado a tu número de WhatsApp o cuenta de la app Iagro Clima, enviá una solicitud a **${EMAIL}** con el asunto "Eliminación de datos", indicando tu nombre completo y el número de teléfono registrado. Procesaremos la solicitud en un plazo razonable y te confirmaremos por el mismo medio una vez completada.` },
    ] },
    { id: 'menores', titulo: 'Menores de edad', bloques: [
      { p: 'Nuestros servicios están dirigidos a productores agrícolas y empresas, no a menores de edad. No recolectamos intencionalmente datos de menores de 18 años.' },
    ] },
    { id: 'cambios', titulo: 'Cambios a esta política', bloques: [
      { p: 'Podemos actualizar esta Política de Privacidad para reflejar cambios en nuestros servicios o en la normativa aplicable. La fecha de "última actualización" en la parte superior indica la versión vigente.' },
    ] },
    { id: 'contacto-legal', titulo: 'Contacto', bloques: [
      { p: 'Si tenés preguntas sobre esta política o sobre el tratamiento de tus datos, contactanos:' },
      { ul: ['Responsable: **Edilson Ortiz Serrano** (Iagro 360) · NIT 9674845011', `Email: **${EMAIL}**`, `WhatsApp: **${WA}**`, 'Dirección: Santa Cruz de la Sierra, Bolivia'] },
    ] },
  ],
};

const privacidadEn: Documento = {
  titulo: 'Privacy Policy',
  descripcion: 'Iagro privacy policy: how we collect, use and protect your data, including the use of the WhatsApp Business API for notifications.',
  actualizado: 'October 20, 2026',
  secciones: [
    { id: 'intro', titulo: 'Introduction', bloques: [
      { p: 'At **Iagro** we operate a network of weather stations and digital rain gauges for the agricultural sector, together with the **Iagro Clima** mobile app and a notification service via WhatsApp. This Privacy Policy explains what data we collect, how we use it, who we share it with and what rights you have over your information.' },
      { p: 'By using our devices, the Iagro Clima app or our WhatsApp channel, you accept the practices described in this document.' },
    ] },
    { id: 'responsable', titulo: 'Data controller', bloques: [
      { p: 'The controller of the personal data described in this policy is **Edilson Ortiz Serrano**, Tax ID (NIT) **9674845011**, owner of the business **Iagro 360**, based in Santa Cruz de la Sierra, Bolivia.' },
    ] },
    { id: 'datos-recolectados', titulo: 'Data we collect', bloques: [
      { p: 'We collect different types of data depending on how you interact with us:' },
      { h3: '3.1 Data you give us directly' },
      { ul: ['First and last name', 'Phone / WhatsApp number', 'Email address', 'Location of the field or farm where the device is installed', 'Any additional contact information you share with us by form, email or WhatsApp'] },
      { h3: '3.2 Data generated by the devices' },
      { ul: ['Rain, humidity and environmental measurements recorded by the rain gauge or weather station', 'Device identifier and connection status', 'Timestamp of each reading'] },
      { h3: '3.3 App and WhatsApp usage data' },
      { ul: ['Messages you send us via WhatsApp for support or inquiries', 'Notification preferences (which alerts you want to receive and how often)', 'Basic technical data of your mobile device when using the Iagro Clima app (model, operating system, installation identifier)'] },
    ] },
    { id: 'whatsapp', titulo: 'Use of the WhatsApp Business API', bloques: [
      { p: 'Iagro uses the **Meta WhatsApp Business API** to send you automatic notifications related to your weather station or rain gauge, for example: rain alerts, data summaries, device maintenance notices or answers to your inquiries.' },
      { p: 'For this service to work, we share with Meta (through the WhatsApp Business API infrastructure) the following information, strictly necessary to deliver messages:' },
      { ul: ['Your phone number linked to WhatsApp', 'The content of the messages and notifications we send you', 'Technical message metadata (delivery status, time sent)'] },
      { nota: 'Meta processes this data according to its own Privacy Policy and the WhatsApp Business Terms of Service. Iagro does not control how Meta internally processes this information on its infrastructure; we recommend reviewing the WhatsApp/Meta privacy policies for more details.' },
      { p: 'You can stop receiving WhatsApp notifications at any time by replying "STOP" (or "BAJA") in the chat, or by contacting us directly through the channels listed in the contact section.' },
    ] },
    { id: 'finalidad', titulo: 'Purpose of processing', bloques: [
      { p: 'We use your data to:' },
      { ul: ['Install, configure and maintain your station or digital rain gauge', 'Send you weather, rain and alert notifications relevant to your crop', 'Show you your real-time data, history and forecasts in the Iagro Clima app', 'Answer your support inquiries by WhatsApp, email or contact form', 'Improve our devices, the app and forecast accuracy', 'Comply with applicable legal or contractual obligations'] },
    ] },
    { id: 'base-legal', titulo: 'Legal basis', bloques: [
      { p: 'We process your data on the basis of: (i) the performance of the service contract you accept when you hire a station or the Iagro Clima app; (ii) your explicit consent to receive WhatsApp notifications; and (iii) our legitimate interest in improving the service and ensuring it works properly.' },
    ] },
    { id: 'comparticion', titulo: 'Who we share data with', bloques: [
      { p: 'We do not sell your personal data. We only share it with:' },
      { tabla: { cab: ['Third party', 'Reason'], filas: [
        ['Meta / WhatsApp Business API', 'Sending notifications and automatic messages'],
        ['Hosting and server providers', 'Storage of station and app data'],
        ['Weather forecast service providers', 'Data cross-checking to generate local forecasts'],
        ['Competent authorities', 'Only when there is a legal obligation to do so'],
      ] } },
    ] },
    { id: 'conservacion', titulo: 'Data retention', bloques: [
      { p: 'We keep measurement data (rain, humidity, history) for as long as you have an active device with us, so you can check your history by growing season. Contact data is kept while there is an active business relationship or until you request its deletion.' },
    ] },
    { id: 'seguridad', titulo: 'Information security', bloques: [
      { p: 'We apply reasonable technical and organizational measures to protect your data against unauthorized access, loss or alteration, including encrypted connections (HTTPS) and access control to our databases.' },
    ] },
    { id: 'derechos', titulo: 'Your rights', bloques: [
      { p: 'You can ask us at any time to:' },
      { ul: ['Access the personal data we hold about you', 'Correct inaccurate or outdated data', 'Delete your data', 'Object to the use of your data for certain purposes', 'Withdraw your consent to receive WhatsApp notifications'] },
      { p: `To exercise these rights, write to us at **${EMAIL}** or on WhatsApp at **${WA}**.` },
    ] },
    { id: 'eliminacion', titulo: 'Data deletion', bloques: [
      { p: `If you want us to delete your personal data and the history linked to your WhatsApp number or Iagro Clima account, send a request to **${EMAIL}** with the subject "Data deletion", including your full name and registered phone number. We will process the request within a reasonable time and confirm through the same channel once completed.` },
    ] },
    { id: 'menores', titulo: 'Minors', bloques: [
      { p: 'Our services are aimed at farmers and businesses, not at minors. We do not knowingly collect data from people under 18.' },
    ] },
    { id: 'cambios', titulo: 'Changes to this policy', bloques: [
      { p: 'We may update this Privacy Policy to reflect changes in our services or in applicable regulations. The "last updated" date at the top shows the current version. The Spanish version prevails in case of discrepancy.' },
    ] },
    { id: 'contacto-legal', titulo: 'Contact', bloques: [
      { p: 'If you have questions about this policy or about how your data is processed, contact us:' },
      { ul: ['Controller: **Edilson Ortiz Serrano** (Iagro 360) · Tax ID (NIT) 9674845011', `Email: **${EMAIL}**`, `WhatsApp: **${WA}**`, 'Address: Santa Cruz de la Sierra, Bolivia'] },
    ] },
  ],
};

const privacidadPt: Documento = {
  titulo: 'Política de Privacidade',
  descripcion: 'Política de privacidade da Iagro: como coletamos, usamos e protegemos os seus dados, incluindo o uso da API do WhatsApp Business para notificações.',
  actualizado: '20 de outubro de 2026',
  secciones: [
    { id: 'intro', titulo: 'Introdução', bloques: [
      { p: 'Na **Iagro** operamos uma rede de estações meteorológicas e pluviômetros digitais para o setor agrícola, junto com o aplicativo **Iagro Clima** e um serviço de notificações pelo WhatsApp. Esta Política de Privacidade explica quais dados coletamos, como os usamos, com quem os compartilhamos e quais direitos você tem sobre as suas informações.' },
      { p: 'Ao usar nossos equipamentos, o app Iagro Clima ou o nosso canal de WhatsApp, você aceita as práticas descritas neste documento.' },
    ] },
    { id: 'responsable', titulo: 'Responsável pelo tratamento', bloques: [
      { p: 'O responsável pelo tratamento dos dados pessoais descritos nesta política é **Edilson Ortiz Serrano**, NIT **9674845011**, titular do empreendimento **Iagro 360**, com sede em Santa Cruz de la Sierra, Bolívia.' },
    ] },
    { id: 'datos-recolectados', titulo: 'Dados que coletamos', bloques: [
      { p: 'Coletamos diferentes tipos de dados conforme a forma como você interage conosco:' },
      { h3: '3.1 Dados que você nos fornece diretamente' },
      { ul: ['Nome e sobrenome', 'Número de telefone / WhatsApp', 'E-mail', 'Localização do talhão ou fazenda onde o equipamento é instalado', 'Informações de contato adicionais que você compartilhar por formulário, e-mail ou WhatsApp'] },
      { h3: '3.2 Dados gerados pelos equipamentos' },
      { ul: ['Medições de chuva, umidade e condições ambientais registradas pelo pluviômetro ou estação meteorológica', 'Identificador do dispositivo e estado de conexão', 'Data e hora de cada leitura'] },
      { h3: '3.3 Dados de uso do app e do WhatsApp' },
      { ul: ['Mensagens que você nos envia pelo WhatsApp para suporte ou consultas', 'Preferências de notificação (quais alertas você quer receber e com que frequência)', 'Dados técnicos básicos do celular ao usar o app Iagro Clima (modelo, sistema operacional, identificador de instalação)'] },
    ] },
    { id: 'whatsapp', titulo: 'Uso da API do WhatsApp Business', bloques: [
      { p: 'A Iagro utiliza a **API do WhatsApp Business da Meta** para enviar notificações automáticas relacionadas à sua estação meteorológica ou pluviômetro, por exemplo: alertas de chuva, resumos de dados, avisos de manutenção do equipamento ou respostas às suas consultas.' },
      { p: 'Para que este serviço funcione, compartilhamos com a Meta (por meio da infraestrutura da API do WhatsApp Business) as seguintes informações, estritamente necessárias para a entrega das mensagens:' },
      { ul: ['O seu número de telefone associado ao WhatsApp', 'O conteúdo das mensagens e notificações que enviamos', 'Metadados técnicos da mensagem (status de entrega, horário de envio)'] },
      { nota: 'A Meta processa esses dados de acordo com a sua própria Política de Privacidade e os Termos de Serviço do WhatsApp Business. A Iagro não controla como a Meta processa internamente essas informações em sua infraestrutura; recomendamos consultar as políticas de privacidade do WhatsApp/Meta para mais detalhes.' },
      { p: 'Você pode deixar de receber notificações pelo WhatsApp a qualquer momento respondendo "PARAR", "STOP" ou "BAJA" no chat, ou falando conosco diretamente pelos canais indicados na seção de contato.' },
    ] },
    { id: 'finalidad', titulo: 'Finalidade do tratamento', bloques: [
      { p: 'Usamos os seus dados para:' },
      { ul: ['Instalar, configurar e fazer a manutenção da sua estação ou pluviômetro digital', 'Enviar notificações de clima, chuva e alertas relevantes para a sua lavoura', 'Mostrar os seus dados em tempo real, históricos e previsões no app Iagro Clima', 'Responder às suas consultas de suporte por WhatsApp, e-mail ou formulário de contato', 'Melhorar nossos equipamentos, o app e a precisão das previsões', 'Cumprir obrigações legais ou contratuais aplicáveis'] },
    ] },
    { id: 'base-legal', titulo: 'Base legal', bloques: [
      { p: 'Tratamos os seus dados com base em: (i) a execução do contrato de serviço que você aceita ao contratar uma estação ou o app Iagro Clima; (ii) o seu consentimento explícito para receber notificações pelo WhatsApp; e (iii) o nosso interesse legítimo em melhorar o serviço e garantir o seu bom funcionamento.' },
    ] },
    { id: 'comparticion', titulo: 'Com quem compartilhamos dados', bloques: [
      { p: 'Não vendemos os seus dados pessoais. Compartilhamos apenas com:' },
      { tabla: { cab: ['Terceiro', 'Motivo'], filas: [
        ['Meta / WhatsApp Business API', 'Envio de notificações e mensagens automáticas'],
        ['Provedores de hospedagem e servidores', 'Armazenamento dos dados das estações e do app'],
        ['Provedores de serviços de previsão do tempo', 'Cruzamento de dados para gerar previsões locais'],
        ['Autoridades competentes', 'Somente quando houver obrigação legal'],
      ] } },
    ] },
    { id: 'conservacion', titulo: 'Conservação dos dados', bloques: [
      { p: 'Conservamos os dados de medições (chuva, umidade, históricos) enquanto você mantiver um equipamento ativo conosco, para que possa consultar o seu histórico por safra. Os dados de contato são conservados enquanto houver uma relação comercial ativa ou até que você solicite a sua exclusão.' },
    ] },
    { id: 'seguridad', titulo: 'Segurança da informação', bloques: [
      { p: 'Aplicamos medidas técnicas e organizacionais razoáveis para proteger os seus dados contra acessos não autorizados, perda ou alteração, incluindo conexões criptografadas (HTTPS) e controle de acesso aos nossos bancos de dados.' },
    ] },
    { id: 'derechos', titulo: 'Os seus direitos', bloques: [
      { p: 'Você pode nos solicitar a qualquer momento:' },
      { ul: ['Acessar os dados pessoais que temos sobre você', 'Corrigir dados inexatos ou desatualizados', 'Solicitar a exclusão dos seus dados', 'Opor-se ao uso dos seus dados para determinadas finalidades', 'Revogar o seu consentimento para receber notificações pelo WhatsApp'] },
      { p: `Para exercer esses direitos, escreva para **${EMAIL}** ou pelo WhatsApp **${WA}**.` },
    ] },
    { id: 'eliminacion', titulo: 'Exclusão de dados', bloques: [
      { p: `Se você quiser que excluamos os seus dados pessoais e o histórico associado ao seu número de WhatsApp ou conta do app Iagro Clima, envie uma solicitação para **${EMAIL}** com o assunto "Exclusão de dados", informando o seu nome completo e o número de telefone cadastrado. Processaremos a solicitação em um prazo razoável e confirmaremos pelo mesmo meio quando for concluída.` },
    ] },
    { id: 'menores', titulo: 'Menores de idade', bloques: [
      { p: 'Nossos serviços são destinados a produtores rurais e empresas, não a menores de idade. Não coletamos intencionalmente dados de menores de 18 anos.' },
    ] },
    { id: 'cambios', titulo: 'Alterações nesta política', bloques: [
      { p: 'Podemos atualizar esta Política de Privacidade para refletir mudanças nos nossos serviços ou na legislação aplicável. A data de "última atualização" no topo indica a versão vigente. Em caso de divergência, prevalece a versão em espanhol.' },
    ] },
    { id: 'contacto-legal', titulo: 'Contato', bloques: [
      { p: 'Se tiver dúvidas sobre esta política ou sobre o tratamento dos seus dados, fale conosco:' },
      { ul: ['Responsável: **Edilson Ortiz Serrano** (Iagro 360) · NIT 9674845011', `E-mail: **${EMAIL}**`, `WhatsApp: **${WA}**`, 'Endereço: Santa Cruz de la Sierra, Bolívia'] },
    ] },
  ],
};

// ------------------------------------------------------------------ Términos

const terminosEs: Documento = {
  titulo: 'Términos de Servicio',
  descripcion: 'Términos y condiciones de uso de los servicios de Iagro: estaciones meteorológicas, pluviómetros digitales, app Iagro Clima y notificaciones por WhatsApp.',
  actualizado: '20 de octubre de 2026',
  secciones: [
    { id: 'aceptacion', titulo: 'Aceptación de los términos', bloques: [
      { p: 'Estos Términos de Servicio regulan el uso de los productos y servicios de **Iagro 360**, emprendimiento de **Edilson Ortiz Serrano** (NIT 9674845011, Santa Cruz de la Sierra, Bolivia), en adelante «Iagro»: estaciones meteorológicas, pluviómetros digitales, la aplicación móvil **Iagro Clima** y el canal de notificaciones por WhatsApp. Al contratar nuestros equipos o usar la app, aceptás estos términos en su totalidad.' },
    ] },
    { id: 'descripcion', titulo: 'Descripción del servicio', bloques: [
      { p: 'Iagro provee:' },
      { ul: ['Venta e instalación de estaciones meteorológicas y pluviómetros digitales para uso agrícola', 'Una red de monitoreo que transmite datos de lluvia, humedad y condiciones ambientales en tiempo real', 'La aplicación móvil Iagro Clima, para visualizar datos en vivo, históricos y pronósticos', 'Notificaciones automáticas por WhatsApp asociadas a los datos de tu estación'] },
    ] },
    { id: 'cuenta', titulo: 'Cuenta y uso de la app', bloques: [
      { p: 'Para usar la app Iagro Clima podés necesitar crear una cuenta asociada a tu número de teléfono o correo electrónico. Sos responsable de mantener la confidencialidad de tus credenciales de acceso y de toda actividad realizada desde tu cuenta.' },
    ] },
    { id: 'equipos', titulo: 'Instalación y uso de equipos', bloques: [
      { p: 'La instalación de estaciones y pluviómetros se realiza en la ubicación que el cliente indique. El cliente es responsable de:' },
      { ul: ['Brindar acceso seguro al predio para la instalación y mantenimiento del equipo', 'No manipular, desconectar o reubicar el equipo sin coordinarlo con Iagro, ya que esto puede afectar la precisión de los datos', 'Reportar fallas o daños del equipo a la brevedad posible'] },
      { p: 'Iagro no garantiza la exactitud absoluta de las mediciones ni de los pronósticos, ya que dependen de condiciones ambientales y de terceros proveedores de datos meteorológicos. La información se entrega como apoyo a la decisión del productor, no como garantía de resultado agrícola.' },
    ] },
    { id: 'whatsapp-terminos', titulo: 'Notificaciones por WhatsApp', bloques: [
      { p: 'Al aceptar recibir notificaciones por WhatsApp, autorizás a Iagro a enviarte mensajes automáticos relacionados con tu estación, alertas climáticas y comunicaciones de soporte a través de la API de WhatsApp Business de Meta. Podés darte de baja en cualquier momento respondiendo "BAJA" o "STOP", o contactándonos directamente.' },
      { p: 'El uso de WhatsApp para este servicio está sujeto también a los Términos de Servicio de WhatsApp/Meta.' },
    ] },
    { id: 'obligaciones', titulo: 'Obligaciones del usuario', bloques: [
      { p: 'Al usar nuestros servicios, te comprometés a:' },
      { ul: ['Proporcionar información de contacto veraz y actualizada', 'Usar la app y el servicio de notificaciones de forma lícita', 'No intentar acceder sin autorización a la infraestructura, datos de otros usuarios o sistemas de Iagro', 'No revender ni redistribuir los datos del servicio sin autorización previa por escrito'] },
    ] },
    { id: 'propiedad', titulo: 'Propiedad intelectual', bloques: [
      { p: 'La marca Iagro, el logo, la app Iagro Clima, su diseño, código y contenido son propiedad de Iagro. Los datos generados por tu propio equipo (mediciones de tu parcela) te pertenecen a vos como cliente; Iagro los procesa y almacena para prestarte el servicio.' },
    ] },
    { id: 'limitacion', titulo: 'Limitación de responsabilidad', bloques: [
      { p: 'Iagro no será responsable por pérdidas o daños derivados de: decisiones agrícolas tomadas en base a los datos o pronósticos provistos, interrupciones del servicio por causas de fuerza mayor, fallas de conectividad de terceros (incluyendo WhatsApp/Meta), o uso indebido del equipo por parte del cliente.' },
    ] },
    { id: 'disponibilidad', titulo: 'Disponibilidad del servicio', bloques: [
      { p: 'Hacemos lo posible por mantener el servicio disponible de forma continua, pero no garantizamos disponibilidad ininterrumpida. Pueden existir mantenimientos programados o interrupciones por causas ajenas a Iagro, incluyendo caídas del servicio de WhatsApp/Meta o de conectividad de internet en la zona del equipo.' },
    ] },
    { id: 'pagos', titulo: 'Pagos y facturación', bloques: [
      { p: 'Las condiciones de pago por equipos, instalación y suscripción al servicio (si aplica) se acuerdan de forma particular con cada cliente al momento de la contratación, y se detallan en la cotización o contrato correspondiente.' },
    ] },
    { id: 'terminacion', titulo: 'Terminación del servicio', bloques: [
      { p: 'Cualquiera de las partes puede dar por terminado el servicio según lo acordado en el contrato comercial correspondiente. Iagro se reserva el derecho de suspender el acceso a la app o a las notificaciones en caso de uso indebido o incumplimiento de estos términos.' },
    ] },
    { id: 'modificaciones', titulo: 'Modificaciones', bloques: [
      { p: 'Iagro puede actualizar estos Términos de Servicio para reflejar cambios en el servicio o en la normativa aplicable. Te notificaremos cambios relevantes a través de la app, WhatsApp o correo electrónico cuando corresponda.' },
    ] },
    { id: 'ley', titulo: 'Ley aplicable', bloques: [
      { p: 'Estos términos se rigen por las leyes del Estado Plurinacional de Bolivia. Cualquier controversia será resuelta ante los tribunales competentes de Santa Cruz de la Sierra, Bolivia.' },
    ] },
    { id: 'contacto-terminos', titulo: 'Contacto', bloques: [
      { p: 'Para consultas sobre estos Términos de Servicio, escribinos:' },
      { ul: ['Titular: **Edilson Ortiz Serrano** (Iagro 360) · NIT 9674845011', `Email: **${EMAIL}**`, `WhatsApp: **${WA}**`, 'Dirección: Santa Cruz de la Sierra, Bolivia'] },
    ] },
  ],
};

const terminosEn: Documento = {
  titulo: 'Terms of Service',
  descripcion: 'Terms and conditions for Iagro services: weather stations, digital rain gauges, the Iagro Clima app and WhatsApp notifications.',
  actualizado: 'October 20, 2026',
  secciones: [
    { id: 'aceptacion', titulo: 'Acceptance of the terms', bloques: [
      { p: 'These Terms of Service govern the use of the products and services of **Iagro 360**, a business of **Edilson Ortiz Serrano** (Tax ID (NIT) 9674845011, Santa Cruz de la Sierra, Bolivia), hereinafter "Iagro": weather stations, digital rain gauges, the **Iagro Clima** mobile app and the WhatsApp notification channel. By hiring our devices or using the app, you accept these terms in full.' },
    ] },
    { id: 'descripcion', titulo: 'Description of the service', bloques: [
      { p: 'Iagro provides:' },
      { ul: ['Sale and installation of weather stations and digital rain gauges for agricultural use', 'A monitoring network that transmits rain, humidity and environmental data in real time', 'The Iagro Clima mobile app, to view live data, history and forecasts', 'Automatic WhatsApp notifications linked to your station data'] },
    ] },
    { id: 'cuenta', titulo: 'Account and app use', bloques: [
      { p: 'To use the Iagro Clima app you may need to create an account linked to your phone number or email. You are responsible for keeping your login credentials confidential and for all activity carried out from your account.' },
    ] },
    { id: 'equipos', titulo: 'Device installation and use', bloques: [
      { p: 'Stations and rain gauges are installed at the location indicated by the customer. The customer is responsible for:' },
      { ul: ['Providing safe access to the property for installation and maintenance of the device', 'Not tampering with, disconnecting or relocating the device without coordinating with Iagro, as this may affect data accuracy', 'Reporting device faults or damage as soon as possible'] },
      { p: 'Iagro does not guarantee the absolute accuracy of measurements or forecasts, as they depend on environmental conditions and third-party weather data providers. The information is provided to support the grower’s decisions, not as a guarantee of agricultural results.' },
    ] },
    { id: 'whatsapp-terminos', titulo: 'WhatsApp notifications', bloques: [
      { p: 'By agreeing to receive WhatsApp notifications, you authorize Iagro to send you automatic messages related to your station, weather alerts and support communications through the Meta WhatsApp Business API. You can unsubscribe at any time by replying "STOP" (or "BAJA"), or by contacting us directly.' },
      { p: 'The use of WhatsApp for this service is also subject to the WhatsApp/Meta Terms of Service.' },
    ] },
    { id: 'obligaciones', titulo: 'User obligations', bloques: [
      { p: 'By using our services, you agree to:' },
      { ul: ['Provide truthful and up-to-date contact information', 'Use the app and the notification service lawfully', 'Not attempt unauthorized access to Iagro’s infrastructure, other users’ data or systems', 'Not resell or redistribute the service data without prior written authorization'] },
    ] },
    { id: 'propiedad', titulo: 'Intellectual property', bloques: [
      { p: 'The Iagro brand, logo, the Iagro Clima app, its design, code and content are the property of Iagro. The data generated by your own device (measurements from your field) belong to you as the customer; Iagro processes and stores them to provide the service.' },
    ] },
    { id: 'limitacion', titulo: 'Limitation of liability', bloques: [
      { p: 'Iagro will not be liable for losses or damages arising from: agricultural decisions made based on the data or forecasts provided, service interruptions due to force majeure, third-party connectivity failures (including WhatsApp/Meta), or misuse of the device by the customer.' },
    ] },
    { id: 'disponibilidad', titulo: 'Service availability', bloques: [
      { p: 'We do our best to keep the service continuously available, but we do not guarantee uninterrupted availability. There may be scheduled maintenance or interruptions for reasons beyond Iagro’s control, including WhatsApp/Meta outages or internet connectivity issues in the device’s area.' },
    ] },
    { id: 'pagos', titulo: 'Payments and billing', bloques: [
      { p: 'Payment terms for devices, installation and service subscription (if applicable) are agreed individually with each customer at the time of hiring, and are detailed in the corresponding quote or contract.' },
    ] },
    { id: 'terminacion', titulo: 'Termination of service', bloques: [
      { p: 'Either party may terminate the service as agreed in the corresponding commercial contract. Iagro reserves the right to suspend access to the app or notifications in case of misuse or breach of these terms.' },
    ] },
    { id: 'modificaciones', titulo: 'Changes', bloques: [
      { p: 'Iagro may update these Terms of Service to reflect changes in the service or in applicable regulations. We will notify you of relevant changes through the app, WhatsApp or email when appropriate. The Spanish version prevails in case of discrepancy.' },
    ] },
    { id: 'ley', titulo: 'Governing law', bloques: [
      { p: 'These terms are governed by the laws of the Plurinational State of Bolivia. Any dispute will be resolved before the competent courts of Santa Cruz de la Sierra, Bolivia.' },
    ] },
    { id: 'contacto-terminos', titulo: 'Contact', bloques: [
      { p: 'For questions about these Terms of Service, write to us:' },
      { ul: ['Owner: **Edilson Ortiz Serrano** (Iagro 360) · Tax ID (NIT) 9674845011', `Email: **${EMAIL}**`, `WhatsApp: **${WA}**`, 'Address: Santa Cruz de la Sierra, Bolivia'] },
    ] },
  ],
};

const terminosPt: Documento = {
  titulo: 'Termos de Serviço',
  descripcion: 'Termos e condições de uso dos serviços da Iagro: estações meteorológicas, pluviômetros digitais, app Iagro Clima e notificações pelo WhatsApp.',
  actualizado: '20 de outubro de 2026',
  secciones: [
    { id: 'aceptacion', titulo: 'Aceitação dos termos', bloques: [
      { p: 'Estes Termos de Serviço regulam o uso dos produtos e serviços da **Iagro 360**, empreendimento de **Edilson Ortiz Serrano** (NIT 9674845011, Santa Cruz de la Sierra, Bolívia), doravante «Iagro»: estações meteorológicas, pluviômetros digitais, o aplicativo **Iagro Clima** e o canal de notificações pelo WhatsApp. Ao contratar nossos equipamentos ou usar o app, você aceita estes termos integralmente.' },
    ] },
    { id: 'descripcion', titulo: 'Descrição do serviço', bloques: [
      { p: 'A Iagro oferece:' },
      { ul: ['Venda e instalação de estações meteorológicas e pluviômetros digitais para uso agrícola', 'Uma rede de monitoramento que transmite dados de chuva, umidade e condições ambientais em tempo real', 'O aplicativo Iagro Clima, para visualizar dados ao vivo, históricos e previsões', 'Notificações automáticas pelo WhatsApp associadas aos dados da sua estação'] },
    ] },
    { id: 'cuenta', titulo: 'Conta e uso do app', bloques: [
      { p: 'Para usar o app Iagro Clima, pode ser necessário criar uma conta associada ao seu número de telefone ou e-mail. Você é responsável por manter a confidencialidade das suas credenciais de acesso e por toda atividade realizada na sua conta.' },
    ] },
    { id: 'equipos', titulo: 'Instalação e uso dos equipamentos', bloques: [
      { p: 'A instalação de estações e pluviômetros é feita no local indicado pelo cliente. O cliente é responsável por:' },
      { ul: ['Oferecer acesso seguro à propriedade para a instalação e manutenção do equipamento', 'Não manipular, desconectar ou mudar o equipamento de lugar sem combinar com a Iagro, pois isso pode afetar a precisão dos dados', 'Informar falhas ou danos no equipamento o quanto antes'] },
      { p: 'A Iagro não garante a exatidão absoluta das medições nem das previsões, pois dependem de condições ambientais e de terceiros fornecedores de dados meteorológicos. As informações são fornecidas como apoio à decisão do produtor, não como garantia de resultado agrícola.' },
    ] },
    { id: 'whatsapp-terminos', titulo: 'Notificações pelo WhatsApp', bloques: [
      { p: 'Ao aceitar receber notificações pelo WhatsApp, você autoriza a Iagro a enviar mensagens automáticas relacionadas à sua estação, alertas climáticos e comunicações de suporte por meio da API do WhatsApp Business da Meta. Você pode cancelar a qualquer momento respondendo "PARAR", "STOP" ou "BAJA", ou falando conosco diretamente.' },
      { p: 'O uso do WhatsApp para este serviço também está sujeito aos Termos de Serviço do WhatsApp/Meta.' },
    ] },
    { id: 'obligaciones', titulo: 'Obrigações do usuário', bloques: [
      { p: 'Ao usar nossos serviços, você se compromete a:' },
      { ul: ['Fornecer informações de contato verdadeiras e atualizadas', 'Usar o app e o serviço de notificações de forma lícita', 'Não tentar acessar sem autorização a infraestrutura, os dados de outros usuários ou os sistemas da Iagro', 'Não revender nem redistribuir os dados do serviço sem autorização prévia por escrito'] },
    ] },
    { id: 'propiedad', titulo: 'Propriedade intelectual', bloques: [
      { p: 'A marca Iagro, o logotipo, o app Iagro Clima, seu design, código e conteúdo são de propriedade da Iagro. Os dados gerados pelo seu próprio equipamento (medições do seu talhão) pertencem a você como cliente; a Iagro os processa e armazena para prestar o serviço.' },
    ] },
    { id: 'limitacion', titulo: 'Limitação de responsabilidade', bloques: [
      { p: 'A Iagro não será responsável por perdas ou danos decorrentes de: decisões agrícolas tomadas com base nos dados ou previsões fornecidos, interrupções do serviço por motivo de força maior, falhas de conectividade de terceiros (incluindo WhatsApp/Meta) ou uso indevido do equipamento pelo cliente.' },
    ] },
    { id: 'disponibilidad', titulo: 'Disponibilidade do serviço', bloques: [
      { p: 'Fazemos o possível para manter o serviço disponível de forma contínua, mas não garantimos disponibilidade ininterrupta. Pode haver manutenções programadas ou interrupções por causas alheias à Iagro, incluindo quedas do serviço do WhatsApp/Meta ou da conexão de internet na região do equipamento.' },
    ] },
    { id: 'pagos', titulo: 'Pagamentos e faturamento', bloques: [
      { p: 'As condições de pagamento por equipamentos, instalação e assinatura do serviço (quando aplicável) são combinadas individualmente com cada cliente no momento da contratação e detalhadas no orçamento ou contrato correspondente.' },
    ] },
    { id: 'terminacion', titulo: 'Encerramento do serviço', bloques: [
      { p: 'Qualquer uma das partes pode encerrar o serviço conforme o acordado no contrato comercial correspondente. A Iagro se reserva o direito de suspender o acesso ao app ou às notificações em caso de uso indevido ou descumprimento destes termos.' },
    ] },
    { id: 'modificaciones', titulo: 'Alterações', bloques: [
      { p: 'A Iagro pode atualizar estes Termos de Serviço para refletir mudanças no serviço ou na legislação aplicável. Avisaremos sobre mudanças relevantes pelo app, WhatsApp ou e-mail quando for o caso. Em caso de divergência, prevalece a versão em espanhol.' },
    ] },
    { id: 'ley', titulo: 'Lei aplicável', bloques: [
      { p: 'Estes termos são regidos pelas leis do Estado Plurinacional da Bolívia. Qualquer controvérsia será resolvida perante os tribunais competentes de Santa Cruz de la Sierra, Bolívia.' },
    ] },
    { id: 'contacto-terminos', titulo: 'Contato', bloques: [
      { p: 'Para dúvidas sobre estes Termos de Serviço, escreva para nós:' },
      { ul: ['Titular: **Edilson Ortiz Serrano** (Iagro 360) · NIT 9674845011', `E-mail: **${EMAIL}**`, `WhatsApp: **${WA}**`, 'Endereço: Santa Cruz de la Sierra, Bolívia'] },
    ] },
  ],
};

export const PRIVACIDAD: Record<Idioma, Documento> = { es: privacidadEs, en: privacidadEn, pt: privacidadPt };
export const TERMINOS: Record<Idioma, Documento> = { es: terminosEs, en: terminosEn, pt: terminosPt };
