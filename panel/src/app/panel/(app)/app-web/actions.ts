'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requerirSesion } from '@/lib/auth';
import { query, registrarLog, sql } from '@/lib/db';
import { difundirPush } from '@/lib/chat-push';
import { enviarInvitacion, enviarPronosticoAhora, extrasWhatsapp, probarAlerta, rutaAlertas, rutaPronostico } from '@/lib/notificaciones';
import { telefonosConAvisos } from '@/lib/datos-app-web';
import { normalizarTelefono } from '@/lib/campanas/telefono';
import type { Resultado } from '@/app/panel/(app)/usuarios/actions';

const esquema = z.object({
  titulo: z.string().trim().min(1, 'Escribe un título').max(60, 'El título es muy largo (máximo 60)'),
  texto: z.string().trim().min(1, 'Escribe el mensaje').max(240, 'El mensaje es muy largo (máximo 240)'),
  segmento: z.enum(['avisos', 'instalada', 'alertas', 'numero']),
  numero: z.string().optional(),
  whatsapp: z.boolean().optional(),
  imagen: z.string().trim().max(500).optional(),
});

/** Difusión por notificación push a quienes activaron las notificaciones del chat web */
export async function enviarDifusionPush(entrada: z.input<typeof esquema>): Promise<Resultado> {
  const sesion = await requerirSesion();
  const d = esquema.safeParse(entrada);
  if (!d.success) return { ok: false, error: d.error.issues[0]?.message ?? 'Datos inválidos.' };
  const { titulo, texto, segmento } = d.data;
  const imagen = d.data.imagen || undefined;
  if (imagen && !/^https:\/\/\S+$/.test(imagen)) return { ok: false, error: 'La imagen debe ser una dirección que empiece con https://' };

  let telefonos: string[];
  if (segmento === 'numero') {
    const tel = normalizarTelefono(d.data.numero);
    if (!tel) return { ok: false, error: 'Escribe un número válido (ej. 76098116).' };
    telefonos = [tel];
  } else {
    telefonos = await telefonosConAvisos(segmento);
  }
  if (!telefonos.length) return { ok: false, error: 'Nadie de este grupo tiene las notificaciones activas.' };

  try {
    const wa = d.data.whatsapp ? await extrasWhatsapp() : null;
    const extra = wa ? (t: string) => ({ ...wa, imagen, pagina: rutaPronostico(t) }) : { imagen };
    const r = await difundirPush(telefonos, titulo, texto, extra);
    await query(sql`
      INSERT INTO bot_clima.chat_web_difusiones (titulo, texto, segmento, destinatarios, enviados, fallidos, admin)
      VALUES (${titulo}, ${texto}, ${segmento}, ${telefonos.length}, ${r.personas}, ${telefonos.length - r.personas}, ${sesion.nombre})`);
    await registrarLog('info', 'panel:app-web', 'Difusión por notificación', { titulo, segmento, destinatarios: telefonos.length, ...r, admin: sesion.usuario });
    revalidatePath('/panel/app-web');
    if (!r.personas) {
      return { ok: false, error: segmento === 'numero' ? 'Ese número no tiene las notificaciones activas.' : 'No llegó a nadie: los navegadores rechazaron el aviso.' };
    }
    const sinLlegar = telefonos.length - r.personas;
    return { ok: true, mensaje: `Notificación enviada a ${r.personas} persona(s)${sinLlegar ? ` · ${sinLlegar} sin llegar (desinstalaron o quitaron el permiso)` : ''}.` };
  } catch (err) {
    return { ok: false, error: `No se pudo enviar: ${(err as Error).message}` };
  }
}

const numeroPrueba = (numero: string) => normalizarTelefono(numero);

/** Probar con mi número: la invitación por WhatsApp (imagen + botón), sin esperar ni contar */
export async function probarInvitacionWa(numero: string): Promise<Resultado> {
  await requerirSesion();
  const tel = numeroPrueba(numero);
  if (!tel) return { ok: false, error: 'Escribe un número válido (ej. 76098116).' };
  const r = await enviarInvitacion(tel, { prueba: true });
  revalidatePath('/panel/app-web');
  return r.ok ? { ok: true, mensaje: 'Invitación enviada por WhatsApp. Revisa el celular.' } : { ok: false, error: r.error };
}

/** Probar con mi número: una alerta con el pronóstico real de mañana (aunque no se cumpla ninguna regla) */
export async function probarAlertaPush(numero: string, abrir?: 'directo' | 'pantalla' | 'pagina'): Promise<Resultado> {
  await requerirSesion();
  const tel = numeroPrueba(numero);
  if (!tel) return { ok: false, error: 'Escribe un número válido (ej. 76098116).' };
  const r = await probarAlerta(tel, abrir === 'directo' || abrir === 'pantalla' || abrir === 'pagina' ? abrir : undefined);
  revalidatePath('/panel/app-web');
  return r.ok ? { ok: true, mensaje: r.mensaje } : { ok: false, error: r.error };
}

/** Enlace de la página de activación de un número (para abrirla o copiarla) */
export async function enlaceActivacion(numero: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  await requerirSesion();
  const tel = numeroPrueba(numero);
  if (!tel) return { ok: false, error: 'Escribe un número válido (ej. 76098116).' };
  const [c] = await query<{ sitio: string }>(sql`SELECT bot_clima.cfg_texto('sitio_url', 'https://iagro-360.com') AS sitio`);
  return { ok: true, url: `${(c?.sitio ?? '').replace(/\/+$/, '')}${rutaAlertas(tel)}` };
}

/** Quitar las alertas de un número (todos sus navegadores de la página de alertas) */
export async function quitarAlertas(telefono: string): Promise<Resultado> {
  const sesion = await requerirSesion();
  const tel = telefono.replace(/\D/g, '');
  await query(sql`DELETE FROM bot_clima.chat_web_push WHERE telefono = ${tel} AND origen = 'alertas'`);
  await registrarLog('info', 'panel:app-web', 'Alertas quitadas', { telefono: tel, admin: sesion.usuario });
  revalidatePath('/panel/app-web');
  return { ok: true, mensaje: 'Se quitaron sus alertas. Puede volver a activarlas desde su enlace.' };
}

/** Token de la API de WhatsApp (para que el panel envíe la invitación con botón). Vacío = borrarlo. */
export async function guardarTokenWhatsapp(token: string): Promise<Resultado> {
  const sesion = await requerirSesion();
  const t = token.replace(/^Bearer\s+/i, '').trim();
  if (t && !/^[A-Za-z0-9_\-.]{40,1000}$/.test(t)) return { ok: false, error: 'Ese token no parece válido: copia el token completo (empieza con EAA…).' };
  await query(sql`
    INSERT INTO bot_clima.configuracion (clave, valor, tipo, grupo, etiqueta, descripcion, orden)
    VALUES ('whatsapp_api_token', ${JSON.stringify(t)}::jsonb, 'secreto', 'push_token', 'Token de la API de WhatsApp', NULL, 260)
    ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, updated_by = ${sesion.adminId}`);
  await registrarLog('info', 'panel:app-web', t ? 'Token de WhatsApp guardado' : 'Token de WhatsApp borrado', { admin: sesion.usuario });
  revalidatePath('/panel/app-web');
  return { ok: true, mensaje: t ? 'Token guardado.' : 'Token borrado.' };
}

/** "Enviar pronóstico ahora": a cada suscrito su propio pronóstico (corre en segundo plano) */
export async function enviarPronosticoATodos(dia: 'hoy' | 'manana', para: 'todos' | 'vigentes' | 'pagados'): Promise<Resultado> {
  const sesion = await requerirSesion();
  if (!['hoy', 'manana'].includes(dia) || !['todos', 'vigentes', 'pagados'].includes(para)) return { ok: false, error: 'Datos inválidos.' };
  const r = await enviarPronosticoAhora(dia, para);
  if (!r.ok) return r;
  await registrarLog('info', 'panel:app-web', 'Pronóstico enviado a mano', { dia, para, admin: sesion.usuario });
  revalidatePath('/panel/app-web');
  return { ok: true, mensaje: 'Enviando… cada persona recibe su pronóstico en unos minutos. El resultado aparece en Alertas automáticas → Últimas revisiones.' };
}
