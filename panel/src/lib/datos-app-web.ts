import 'server-only';
import { query, sql } from '@/lib/db';

/**
 * Datos del módulo "App y notificaciones": quién activó las notificaciones (bot_clima.chat_web_push)
 * y las notificaciones enviadas desde el panel.
 */

export type Segmento = 'avisos' | 'alertas';

export type DifusionPush = {
  id: number; titulo: string; texto: string; segmento: string;
  destinatarios: number; enviados: number; fallidos: number; admin: string | null; creado_el: string;
};

/** Teléfonos con notificaciones activas del segmento (a quiénes llega una difusión) */
export async function telefonosConAvisos(segmento: Segmento) {
  const filas = await query<{ telefono: string }>(sql`
    SELECT DISTINCT p.telefono
      FROM bot_clima.chat_web_push p
     WHERE ${segmento}::text = 'avisos' OR (${segmento}::text = 'alertas' AND p.origen = 'alertas')`);
  return filas.map((f) => f.telefono);
}

export async function contarDestinatarios() {
  const [r] = await query<{ avisos: number; alertas: number }>(sql`
    SELECT count(DISTINCT p.telefono)::int AS avisos,
           count(DISTINCT p.telefono) FILTER (WHERE p.origen = 'alertas')::int AS alertas
      FROM bot_clima.chat_web_push p`);
  return r ?? { avisos: 0, alertas: 0 };
}

export async function historialDifusionesPush() {
  return query<DifusionPush>(sql`
    SELECT id, titulo, texto, segmento, destinatarios, enviados, fallidos, admin, creado_el
      FROM bot_clima.chat_web_difusiones ORDER BY creado_el DESC LIMIT 30`);
}
