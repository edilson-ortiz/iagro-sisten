'use server';

import { revalidatePath } from 'next/cache';
import { requerirSesion } from '@/lib/auth';
import { query, registrarLog, sql } from '@/lib/db';
import { confMeta, eliminarPlantillaMeta, faltaConf } from '@/lib/meta-wa';
import { confChatwoot } from '@/lib/chatwoot';
import { inboxesWhatsApp, sincronizarPlantillas } from '@/lib/campanas/chatwoot';
import type { Resultado } from '@/app/panel/(app)/usuarios/actions';

export async function eliminarPlantilla(nombre: string, idioma: string, id: string): Promise<Resultado> {
  const sesion = await requerirSesion();
  if (!/^[a-z0-9_]{1,512}$/.test(nombre) || !/^\d+$/.test(id)) return { ok: false, error: 'Plantilla inválida.' };
  const c = await confMeta();
  const falta = faltaConf(c);
  if (falta) return { ok: false, error: falta };
  try {
    await eliminarPlantillaMeta(c, nombre, id);
    await query(sql`DELETE FROM bot_clima.wa_plantilla_imagenes WHERE nombre = ${nombre} AND idioma = ${idioma}`);
    await registrarLog('aviso', 'panel:plantillas', `Plantilla eliminada: ${nombre} (${idioma})`, { id, admin: sesion.usuario });
    const cw = await confChatwoot();
    if (!('error' in cw)) await inboxesWhatsApp(cw).then((ids) => sincronizarPlantillas(cw, ids)).catch(() => undefined);
    revalidatePath('/panel/plantillas');
    return { ok: true, mensaje: `Plantilla «${nombre}» eliminada. Meta no deja volver a usar ese nombre por 30 días.` };
  } catch (err) {
    return { ok: false, error: `Meta no la eliminó: ${(err as Error).message}` };
  }
}

/** Pide a Chatwoot que copie las plantillas de Meta (para usarlas en Difusiones) */
export async function sincronizarConChatwoot(): Promise<Resultado> {
  await requerirSesion();
  const cw = await confChatwoot();
  if ('error' in cw) return { ok: false, error: cw.error };
  try {
    await sincronizarPlantillas(cw, await inboxesWhatsApp(cw));
    revalidatePath('/panel/plantillas');
    return { ok: true, mensaje: 'Chatwoot está copiando las plantillas de Meta (tarda unos segundos).' };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}
