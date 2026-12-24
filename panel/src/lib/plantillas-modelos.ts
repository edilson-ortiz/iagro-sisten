import type { BotonForm, PlantillaForm } from '@/lib/plantillas-form';

/**
 * Modelos listos para usar al crear una plantilla. Se cargan en el formulario y se pueden cambiar.
 * "alerta_lluvia" es la que usa el flujo de n8n (iagro-alerta-lluvia): mismas 3 variables y mismos botones,
 * así que el nombre tiene que coincidir con la configuración `plantilla_lluvia`.
 */

export type Modelo = {
  id: string;
  titulo: string;
  descripcion: string;
  plantilla: Omit<Required<PlantillaForm>, 'botones'> & { botones: BotonForm[] };
};

export const MODELOS: Modelo[] = [
  {
    id: 'alerta_lluvia',
    titulo: 'Alerta de lluvia',
    descripcion: 'La que manda el bot cuando viene lluvia. Utilidad, con 3 botones.',
    plantilla: {
      nombre: 'notificacion_pronostico', categoria: 'UTILITY', idioma: 'es',
      encabezado: 'ninguno', encabezado_texto: '',
      cuerpo: 'Hola {{1}} 👋\n\n🌧️ Aviso de lluvia para *{{2}}*: según el pronóstico, {{3}}.\n\n_Toca una opción para continuar._',
      ejemplos: ['Agricultor', 'Lote Norte', '*mañana a las 15:00* hay *80%* de probabilidad de lluvia'],
      pie: 'IAGRO · Clima para tu lote',
      botones: [
        { tipo: 'respuesta', texto: 'Pronóstico 7 días' },
        { tipo: 'respuesta', texto: '¿A qué hora llueve?' },
        { tipo: 'respuesta', texto: 'Dejar de recibir' },
      ],
    },
  },
  {
    id: 'promo_imagen',
    titulo: 'Promoción con imagen',
    descripcion: 'Para ofrecer un plan o una campaña. Marketing, con foto y botones.',
    plantilla: {
      nombre: 'promo_plan_anual', categoria: 'MARKETING', idioma: 'es',
      encabezado: 'imagen', encabezado_texto: '',
      cuerpo: 'Hola {{1}} 👋\n\nEsta campaña cuida tu siembra con el *plan anual de IAGRO*: alertas de lluvia para tu lote y pronóstico de 7 días por WhatsApp.\n\nAprovecha el precio especial hasta el {{2}}.',
      ejemplos: ['Juan', '31 de enero'],
      pie: 'IAGRO · Clima para tu lote',
      botones: [
        { tipo: 'respuesta', texto: 'Quiero el plan' },
        { tipo: 'respuesta', texto: 'Más información' },
        { tipo: 'enlace', texto: 'Ver planes', url: 'https://iagro-360.com', ejemplo: '' },
      ],
    },
  },
  {
    id: 'aviso_vencimiento',
    titulo: 'Aviso de vencimiento',
    descripcion: 'Recuerda que su plan está por vencer. Utilidad.',
    plantilla: {
      nombre: 'aviso_vencimiento_plan', categoria: 'UTILITY', idioma: 'es',
      encabezado: 'ninguno', encabezado_texto: '',
      cuerpo: 'Hola {{1}}, tu plan de IAGRO vence el *{{2}}*.\n\nPara seguir recibiendo las alertas de lluvia de tu lote, renueva tu plan respondiendo a este mensaje.',
      ejemplos: ['Juan', '15 de enero'],
      pie: 'IAGRO · Clima para tu lote',
      botones: [
        { tipo: 'respuesta', texto: 'Renovar mi plan' },
        { tipo: 'respuesta', texto: 'Hablar con un asesor' },
      ],
    },
  },
  {
    id: 'saludo',
    titulo: 'Saludo para retomar la conversación',
    descripcion: 'Para escribirle a alguien que no habló en más de 24 h. Marketing.',
    plantilla: {
      nombre: 'saludo_retomar', categoria: 'MARKETING', idioma: 'es',
      encabezado: 'ninguno', encabezado_texto: '',
      cuerpo: 'Hola {{1}} 👋 Te saluda el equipo de IAGRO.\n\n¿Quieres recibir el pronóstico de lluvia de tu lote por WhatsApp? Toca una opción.',
      ejemplos: ['Juan'],
      pie: '',
      botones: [
        { tipo: 'respuesta', texto: 'Sí, me interesa' },
        { tipo: 'respuesta', texto: 'Ahora no' },
      ],
    },
  },
];

export const modeloPorId = (id: string | undefined) => MODELOS.find((m) => m.id === id);
