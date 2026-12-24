import 'server-only';
import { query, sql } from '@/lib/db';

export type PaisFila = {
  codigo: string; nombre: string; bandera: string; prefijo: string; idioma: 'es' | 'pt';
  moneda: string; pago_texto: string | null; activo: boolean; orden: number; planes: number; clientes: number;
};
export type NumeroPrueba = { numero: string; pais: string; nota: string | null; creado_el: string };

export async function listarPaises(): Promise<PaisFila[]> {
  return query<PaisFila>(sql`
    SELECT p.codigo, p.nombre, p.bandera, p.prefijo, p.idioma, p.moneda, p.pago_texto, p.activo, p.orden,
           (SELECT count(*)::int FROM bot_clima.planes pl WHERE pl.pais = p.codigo) AS planes,
           (SELECT count(*)::int FROM bot_clima.usuarios u WHERE u.pais = p.codigo) AS clientes
      FROM bot_clima.paises p ORDER BY p.orden, p.codigo`);
}

export async function listarNumerosPrueba(): Promise<NumeroPrueba[]> {
  return query<NumeroPrueba>(sql`SELECT numero, pais, nota, creado_el FROM bot_clima.wa_numeros_prueba ORDER BY creado_el DESC`);
}

/** Para selects: código + nombre con bandera */
export async function opcionesPaises(): Promise<{ codigo: string; nombre: string; bandera: string; moneda: string }[]> {
  return query(sql`SELECT codigo, nombre, bandera, moneda FROM bot_clima.paises ORDER BY orden, codigo`);
}

// ---- Conversaciones del agente con IA ----
export type ResumenIa = { hoy: number; clientes_hoy: number; semana: number; tokens_semana: number; errores_semana: number; voz_semana: number; ms_prom: number | null };
export type ChatIa = {
  telefono: string; nombre: string | null; usuario_id: number | null; pais: string; mensajes: number; hoy: number;
  ultimo: string; ultimo_texto: string; cultivo: string | null; errores: number;
};
export type MensajeIa = { id: number; rol: 'usuario' | 'asistente'; texto: string; voz: boolean; modelo: string | null; tokens: number | null; ms: number | null; error: string | null; creado_el: string };

export async function resumenIa(): Promise<ResumenIa> {
  const [r] = await query<ResumenIa>(sql`
    SELECT count(*) FILTER (WHERE rol = 'usuario' AND (creado_el AT TIME ZONE 'America/La_Paz')::date = (now() AT TIME ZONE 'America/La_Paz')::date)::int AS hoy,
           count(DISTINCT telefono) FILTER (WHERE (creado_el AT TIME ZONE 'America/La_Paz')::date = (now() AT TIME ZONE 'America/La_Paz')::date)::int AS clientes_hoy,
           count(*) FILTER (WHERE rol = 'usuario')::int AS semana,
           coalesce(sum(tokens), 0)::int AS tokens_semana,
           count(*) FILTER (WHERE error IS NOT NULL)::int AS errores_semana,
           count(*) FILTER (WHERE voz)::int AS voz_semana,
           round(avg(ms) FILTER (WHERE rol = 'asistente' AND error IS NULL))::int AS ms_prom
      FROM bot_clima.wa_ia_mensajes WHERE creado_el > now() - interval '7 days'`);
  return r!;
}

export async function chatsIa(q?: string): Promise<ChatIa[]> {
  const filtro = q?.trim() ? `%${q.trim().toLowerCase()}%` : null;
  return query<ChatIa>(sql`
    WITH c AS (
      SELECT telefono, count(*)::int AS mensajes, max(creado_el) AS ultimo,
             count(*) FILTER (WHERE rol = 'usuario' AND (creado_el AT TIME ZONE 'America/La_Paz')::date = (now() AT TIME ZONE 'America/La_Paz')::date)::int AS hoy,
             count(*) FILTER (WHERE error IS NOT NULL)::int AS errores
        FROM bot_clima.wa_ia_mensajes GROUP BY telefono)
    SELECT c.telefono, u.nombre, u.id AS usuario_id, bot_clima.wa_pais(c.telefono)->>'codigo' AS pais, c.mensajes, c.hoy, c.ultimo, c.errores,
           (SELECT left(m.texto, 120) FROM bot_clima.wa_ia_mensajes m WHERE m.telefono = c.telefono AND m.rol = 'usuario' ORDER BY m.creado_el DESC LIMIT 1) AS ultimo_texto,
           pf.cultivo
      FROM c LEFT JOIN bot_clima.usuarios u ON u.telefono = c.telefono
             LEFT JOIN bot_clima.wa_perfil_ia pf ON pf.telefono = c.telefono
     WHERE ${filtro}::text IS NULL OR c.telefono LIKE ${filtro} OR lower(coalesce(u.nombre, '')) LIKE ${filtro}
     ORDER BY c.ultimo DESC LIMIT 200`);
}

export async function mensajesIa(telefono: string): Promise<MensajeIa[]> {
  return query<MensajeIa>(sql`
    SELECT * FROM (SELECT id, rol, texto, voz, modelo, tokens, ms, error, creado_el
                     FROM bot_clima.wa_ia_mensajes WHERE telefono = ${telefono} ORDER BY creado_el DESC LIMIT 200) x
     ORDER BY creado_el`);
}
