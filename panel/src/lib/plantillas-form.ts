import { z } from 'zod';

/**
 * Formulario de una plantilla nueva (panel → Plantillas) y su traducción al formato de Meta.
 * Sin 'server-only': el formulario lo usa para validar y armar la vista previa.
 */

export const LIMITES = { cuerpo: 1024, encabezado: 60, pie: 60, boton: 25, botones: 10, enlaces: 2, llamadas: 1 };

export const CATEGORIAS: Record<string, string> = { MARKETING: 'Marketing', UTILITY: 'Utilidad', AUTHENTICATION: 'Autenticación' };
export const IDIOMAS: Record<string, string> = { es: 'Español', es_MX: 'Español (México)', es_AR: 'Español (Argentina)', pt_BR: 'Portugués (Brasil)', en_US: 'Inglés' };

const VARIABLE = /\{\{\s*(\d+)\s*\}\}/g;
export const variablesDe = (texto: string) => [...new Set([...texto.matchAll(VARIABLE)].map((m) => Number(m[1])))].sort((a, b) => a - b);

const boton = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('respuesta'), texto: z.string().trim().min(1, 'Falta el texto de un botón').max(LIMITES.boton) }),
  z.object({
    tipo: z.literal('enlace'),
    texto: z.string().trim().min(1, 'Falta el texto de un botón').max(LIMITES.boton),
    url: z.string().trim().url('El enlace de un botón no es válido (empieza con https://)').max(2000),
    ejemplo: z.string().trim().max(2000).default(''),
  }),
  z.object({
    tipo: z.literal('llamada'),
    texto: z.string().trim().min(1, 'Falta el texto de un botón').max(LIMITES.boton),
    telefono: z.string().trim().regex(/^\+?\d{8,15}$/, 'El teléfono del botón va con código de país, ej. +59176783965'),
  }),
]);
export type BotonForm = z.infer<typeof boton>;

export const esquemaPlantilla = z.object({
  nombre: z.string().trim().toLowerCase()
    .regex(/^[a-z0-9_]{1,512}$/, 'El nombre va en minúsculas, sin espacios ni tildes (usa _ ). Ej.: promo_navidad'),
  categoria: z.enum(['MARKETING', 'UTILITY']),
  idioma: z.string().regex(/^[a-z]{2}(_[A-Z]{2})?$/),
  encabezado: z.enum(['ninguno', 'texto', 'imagen']),
  encabezado_texto: z.string().trim().max(LIMITES.encabezado, `El encabezado tiene máximo ${LIMITES.encabezado} letras`).default(''),
  cuerpo: z.string().trim().min(1, 'Escribe el mensaje').max(LIMITES.cuerpo, `El mensaje tiene máximo ${LIMITES.cuerpo} letras`),
  ejemplos: z.array(z.string().trim().max(200)).default([]),
  pie: z.string().trim().max(LIMITES.pie, `El pie tiene máximo ${LIMITES.pie} letras`).default(''),
  botones: z.array(boton).max(LIMITES.botones, `Máximo ${LIMITES.botones} botones`).default([]),
}).superRefine((p, ctx) => {
  const err = (message: string) => ctx.addIssue({ code: 'custom', message });
  if (p.encabezado === 'texto' && !p.encabezado_texto) err('Escribe el texto del encabezado o elige «Sin encabezado».');
  if (/\{\{/.test(p.encabezado_texto) || /\{\{/.test(p.pie)) err('El encabezado y el pie no pueden llevar variables.');
  const vars = variablesDe(p.cuerpo);
  if (vars.some((v, i) => v !== i + 1)) err('Las variables van en orden: {{1}}, {{2}}, {{3}}…');
  if (vars.length && p.ejemplos.slice(0, vars.length).some((e) => !e)) err('Pon un ejemplo para cada variable (Meta lo pide para aprobarla).');
  if (/^\s*\{\{\s*\d+\s*\}\}/.test(p.cuerpo) || /\{\{\s*\d+\s*\}\}[\s.!?¡¿]*$/.test(p.cuerpo)) err('El mensaje no puede empezar ni terminar con una variable: agrega texto antes y después.');
  if (vars.length && p.cuerpo.replace(VARIABLE, '').trim().split(/\s+/).length < vars.length * 2 + 1) err('Hay demasiadas variables para lo corto del mensaje: Meta lo rechazaría.');
  const enlaces = p.botones.filter((b) => b.tipo === 'enlace');
  if (enlaces.length > LIMITES.enlaces) err(`Máximo ${LIMITES.enlaces} botones de enlace.`);
  if (p.botones.filter((b) => b.tipo === 'llamada').length > LIMITES.llamadas) err('Máximo 1 botón de llamada.');
  for (const b of enlaces) {
    if (/\{\{/.test(b.url) && !/\{\{1\}\}$/.test(b.url)) err('En un enlace, la variable va solo al final: https://iagro-360.com/{{1}}');
    if (/\{\{1\}\}$/.test(b.url) && !b.ejemplo) err('Pon un ejemplo del enlace completo con la variable.');
  }
  // Meta pide los botones del mismo tipo juntos
  const tipos = p.botones.map((b) => (b.tipo === 'respuesta' ? 'r' : 'o'));
  if (tipos.join('').replace(/(.)\1+/g, '$1').length > 2) err('Pon juntos los botones de respuesta rápida (todos arriba o todos abajo).');
  const textos = p.botones.map((b) => b.texto.toLowerCase());
  if (new Set(textos).size !== textos.length) err('Dos botones tienen el mismo texto.');
});
export type PlantillaForm = z.input<typeof esquemaPlantilla>;
export type PlantillaValida = z.output<typeof esquemaPlantilla>;

/** Componentes en el formato de la API de Meta (el handle de la imagen se pone al subirla) */
export function componentesMeta(p: PlantillaValida, handleImagen?: string) {
  const comps: Record<string, unknown>[] = [];
  if (p.encabezado === 'texto') comps.push({ type: 'HEADER', format: 'TEXT', text: p.encabezado_texto });
  if (p.encabezado === 'imagen') comps.push({ type: 'HEADER', format: 'IMAGE', example: { header_handle: [handleImagen] } });
  const vars = variablesDe(p.cuerpo);
  comps.push({ type: 'BODY', text: p.cuerpo, ...(vars.length ? { example: { body_text: [p.ejemplos.slice(0, vars.length)] } } : {}) });
  if (p.pie) comps.push({ type: 'FOOTER', text: p.pie });
  if (p.botones.length) {
    comps.push({
      type: 'BUTTONS',
      buttons: p.botones.map((b) => {
        if (b.tipo === 'respuesta') return { type: 'QUICK_REPLY', text: b.texto };
        if (b.tipo === 'llamada') return { type: 'PHONE_NUMBER', text: b.texto, phone_number: b.telefono.startsWith('+') ? b.telefono : `+${b.telefono}` };
        return { type: 'URL', text: b.texto, url: b.url, ...(/\{\{1\}\}$/.test(b.url) ? { example: [b.ejemplo] } : {}) };
      }),
    });
  }
  return comps;
}
