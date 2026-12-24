import 'server-only';
import { query, sql } from '@/lib/db';
import { confMeta, faltaConf, listarPlantillasMeta } from '@/lib/meta-wa';
import { resumenMeta } from '@/lib/datos-consumo-meta';

/** Lo que el Inicio muestra además del resumen de clientes: pendientes, WhatsApp e IA */

export type Pendiente = { id: string; tono: 'vencido' | 'aviso' | 'prueba'; titulo: string; detalle: string; href: string; accion: string };

export type PagoPendiente = { id: number; usuario_id: number | null; nombre: string | null; telefono: string; plan: string | null; monto: number; moneda: string; creado_el: string; comprobante_el: string | null };

export async function pagosPendientes(): Promise<PagoPendiente[]> {
  return query<PagoPendiente>(sql`
    SELECT pe.id, pe.usuario_id, u.nombre, pe.telefono, pl.nombre AS plan, pe.monto::float AS monto,
           coalesce(pl.moneda, 'BOB') AS moneda, pe.creado_el, pe.comprobante_el
      FROM bot_clima.pagos_pedidos pe
      LEFT JOIN bot_clima.planes pl ON pl.id = pe.plan_id
      LEFT JOIN bot_clima.usuarios u ON u.id = pe.usuario_id
     WHERE pe.estado = 'pendiente'
     ORDER BY pe.comprobante_el DESC NULLS LAST, pe.creado_el DESC
     LIMIT 8`).catch(() => []);
}

export async function resumenOperativo() {
  const [r] = await query<{
    sin_ubicacion: number; listos: number; ia_hoy: number; ia_clientes_hoy: number; ia_errores_hoy: number;
    alertas_fallidas_7d: number; no_entendidos_7d: number;
  }>(sql`
    SELECT (SELECT count(*) FROM bot_clima.v_usuarios WHERE vigente AND latitud IS NULL)::int AS sin_ubicacion,
           (SELECT count(*) FROM bot_clima.v_usuarios WHERE vigente AND latitud IS NOT NULL)::int AS listos,
           (SELECT count(*) FROM bot_clima.wa_ia_mensajes WHERE rol = 'usuario' AND creado_el >= (bot_clima.hoy()::timestamp AT TIME ZONE 'America/La_Paz'))::int AS ia_hoy,
           (SELECT count(DISTINCT telefono) FROM bot_clima.wa_ia_mensajes WHERE creado_el >= (bot_clima.hoy()::timestamp AT TIME ZONE 'America/La_Paz'))::int AS ia_clientes_hoy,
           (SELECT count(*) FROM bot_clima.wa_ia_mensajes WHERE error IS NOT NULL AND creado_el >= (bot_clima.hoy()::timestamp AT TIME ZONE 'America/La_Paz'))::int AS ia_errores_hoy,
           (SELECT count(*) FROM bot_clima.alertas_enviadas WHERE estado = 'fallido' AND enviada_el > now() - interval '7 days')::int AS alertas_fallidas_7d,
           (SELECT count(*) FROM bot_clima.wa_no_entendidos WHERE creado_el > now() - interval '7 days')::int AS no_entendidos_7d`)
    .catch(() => []);
  return r ?? { sin_ubicacion: 0, listos: 0, ia_hoy: 0, ia_clientes_hoy: 0, ia_errores_hoy: 0, alertas_fallidas_7d: 0, no_entendidos_7d: 0 };
}

/** WhatsApp de este mes según Meta y plantillas que necesitan atención (si Meta no responde, no rompe el Inicio) */
export async function whatsappMes() {
  const c = await confMeta();
  if (faltaConf(c)) return null;
  const mes = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 7);
  const [consumo, plantillas, [cfg]] = await Promise.all([
    resumenMeta(mes).catch(() => null),
    listarPlantillasMeta(c).catch(() => null),
    query<{ alerta: string }>(sql`SELECT bot_clima.cfg_texto('plantilla_lluvia', 'notificacion_pronostico') AS alerta`).catch(() => []),
  ]);
  const nombreAlerta = cfg?.alerta || 'notificacion_pronostico';
  return {
    consumo: consumo && !('error' in consumo) ? consumo : null,
    plantillas: plantillas
      ? {
          total: plantillas.length,
          aprobadas: plantillas.filter((p) => p.status === 'APPROVED').length,
          revision: plantillas.filter((p) => p.status === 'PENDING' || p.status === 'IN_APPEAL').length,
          rechazadas: plantillas.filter((p) => ['REJECTED', 'PAUSED', 'DISABLED'].includes(p.status)).length,
          nombreAlerta,
          alertaLluvia: plantillas.some((p) => p.name === nombreAlerta && p.status === 'APPROVED'),
        }
      : null,
  };
}
