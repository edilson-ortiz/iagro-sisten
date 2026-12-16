import 'server-only';
import { randomUUID } from 'node:crypto';
import { query, registrarLog, sql } from '@/lib/db';
import { firmaChat } from '@/lib/chat-web';
import { enviarPush, type Aviso } from '@/lib/chat-push';
import { chatwoot } from '@/lib/cobro-wa';
import { imagenWa } from '@/lib/imagen-wa';
import { paramsImagen, pronosticoWa, rutaImagen, type DiaPronostico } from '@/lib/pronostico-wa';

/**
 * Notificaciones de alertas ligadas al número del cliente (panel → App y notificaciones).
 *
 *  1. Invitación: N minutos después de consultar el pronóstico por WhatsApp (bot_clima.notif_clientes, lo
 *     guarda wa_cliente), si no tiene las notificaciones activas, le llega por WhatsApp una imagen con el
 *     botón "Activar alertas" → /alertas/{tel}?k=firma. Va dentro de las 24 h: es un mensaje de servicio, gratis.
 *  2. Activación: la página suscribe el navegador (chat_web_push, origen 'alertas') y le llega la bienvenida.
 *  3. Alertas: a la hora de cada turno (tarde = mañana, mañana = hoy) se revisa el pronóstico de cada suscrito
 *     y, si se cumple una regla (lluvia, calor, helada, viento), le llega la notificación con la imagen del
 *     pronóstico y botones. Tocarla abre WhatsApp con el texto ya escrito (el cliente solo toca enviar).
 *
 * Todo se configura en bot_clima.configuracion (claves notif_*). Lo llama el trabajador cada minuto.
 */

const POR_DEFECTO = { lat: -17.7833, lon: -63.1821, lugar: 'Santa Cruz' };

// ---------- Configuración ----------

export type ConfNotif = {
  txt: (k: string, d?: string) => string;
  num: (k: string, d: number) => number;
  bool: (k: string, d: boolean) => boolean;
};

export async function confNotif(): Promise<ConfNotif> {
  const filas = await query<{ clave: string; valor: unknown }>(sql`
    SELECT clave, valor FROM bot_clima.configuracion
     WHERE clave LIKE 'notif\\_%'
        OR clave IN ('whatsapp_numero', 'sitio_url', 'whatsapp_phone_number_id', 'whatsapp_api_version', 'whatsapp_api_token', 'zona_horaria')`);
  const m = new Map(filas.map((f) => [f.clave, f.valor]));
  return {
    txt: (k, d = '') => { const v = m.get(k); return v == null || v === '' ? d : String(v); },
    num: (k, d) => { const n = Number(m.get(k)); return m.has(k) && Number.isFinite(n) ? n : d; },
    bool: (k, d) => { const v = m.get(k); return typeof v === 'boolean' ? v : d; },
  };
}

const sitio = (c: ConfNotif) => c.txt('sitio_url', 'https://iagro-360.com').replace(/\/+$/, '');
const zona = (c: ConfNotif) => c.txt('zona_horaria', 'America/La_Paz');

/** Página de activación de un teléfono (relativa; la firma es la misma del chat web) */
export const rutaAlertas = (telefono: string) => {
  const tel = telefono.replace(/\D/g, '');
  return `/alertas/${tel}?k=${firmaChat(tel)}`;
};

/** Enlace que abre el chat de IAGRO en WhatsApp con el texto ya escrito */
export const enlaceWa = (c: ConfNotif, texto: string) =>
  `https://wa.me/${c.txt('whatsapp_numero', '59176783965').replace(/\D/g, '')}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;

/**
 * A dónde lleva tocar una notificación: /alertas/wa redirige a la app de WhatsApp con el texto escrito
 * (y registra el toque si trae ref). Ver src/app/alertas/wa/route.ts.
 */
export function enlaceAlerta(texto: string, ref?: string, accion?: string) {
  const q = new URLSearchParams({ t: texto });
  if (ref) q.set('r', ref);
  if (accion) q.set('a', accion);
  return `/alertas/wa?${q.toString()}`;
}

/**
 * Tocar la notificación abre wa.me DIRECTO: Android lo entrega a la app de WhatsApp (enlace verificado).
 * No pasar por intent:// ni por una redirección propia: Chrome bloquea el intent sin un toque en la página
 * y muestra el respaldo (api.whatsapp.com). El toque se registra aparte (el service worker avisa a /alertas/toque).
 */
const toque = (c: ConfNotif, _ref?: string) => enlaceWa(c, c.txt('notif_toque_texto', 'Ver pronóstico'));

export type ModoApertura = 'directo' | 'pantalla' | 'pagina';

/** Qué abre tocar la notificación: la página del pronóstico, wa.me directo o la pantalla verde */
const modo = (c: ConfNotif): ModoApertura => {
  const m = c.txt('notif_modo_apertura', 'pantalla');
  return m === 'directo' || m === 'pagina' ? m : 'pantalla';
};

/** Página del pronóstico de un teléfono, con forma de chat de WhatsApp (modo 'pagina') */
export const rutaPronostico = (telefono: string) => {
  const tel = telefono.replace(/\D/g, '');
  return `/alertas/pronostico/${tel}?k=${firmaChat(tel)}`;
};

/** Botones de la notificación (los que tienen título) */
function acciones(c: ConfNotif, _ref?: string): NonNullable<Aviso['acciones']> {
  return [1, 2].flatMap((i) => {
    const titulo = c.txt(`notif_boton${i}_titulo`).trim();
    return titulo ? [{ accion: `b${i}`, titulo, url: enlaceWa(c, c.txt(`notif_boton${i}_texto`, titulo)) }] : [];
  });
}

/** Imagen genérica de la notificación (o null si está apagada) */
const imagenGenerica = (c: ConfNotif, tipo: string) => `${sitio(c)}/panel/api/whatsapp/imagen-alerta?t=${tipo}&v=1`;

/** Para difusiones: tocar la notificación abre WhatsApp, con los botones configurados */
export async function extrasWhatsapp(): Promise<Pick<Aviso, 'url' | 'acciones' | 'abrir'>> {
  const c = await confNotif();
  return { url: toque(c), acciones: acciones(c), abrir: modo(c) };
}

/** Condición de "a quién" en SQL (u = bot_clima.usuarios, puede no existir si no se registró) */
const audiencia = (para: string) => sql`
  (${para}::text = 'todos'
   OR (u.id IS NOT NULL AND (u.cortesia
        OR (u.vence_el >= bot_clima.hoy() AND (${para}::text = 'vigentes' OR u.estado = 'pagado')))))`;

const primerNombre = (n: string | null | undefined) => (n ?? '').trim().split(/\s+/)[0] ?? '';

type TipoEnvio = 'invitacion' | 'alerta' | 'bienvenida' | 'prueba' | 'seguimiento' | 'pronostico';

async function registrarEnvio(tel: string, tipo: TipoEnvio,
  titulo: string | null, texto: string | null, error: string | null, detalle?: unknown, ref: string | null = null) {
  await query(sql`
    INSERT INTO bot_clima.notif_envios (telefono, tipo, titulo, texto, ok, error, detalle, ref)
    VALUES (${tel}, ${tipo}, ${titulo}, ${texto}, ${!error}, ${error}, ${detalle ? JSON.stringify(detalle) : null}::jsonb, ${ref}::uuid)`)
    .catch((err) => console.error('[notificaciones] registrar envío', (err as Error).message));
}

// ---------- 1. Invitación por WhatsApp ----------

export async function enviarWhatsapp(c: ConfNotif, tel: string, mensaje: Record<string, unknown>) {
  const token = c.txt('whatsapp_api_token').replace(/^Bearer\s+/i, '').trim();
  const id = c.txt('whatsapp_phone_number_id');
  if (!token || !id) throw new Error('Falta el token de WhatsApp (App y notificaciones → Token de WhatsApp).');
  const r = await fetch(`https://graph.facebook.com/${c.txt('whatsapp_api_version', 'v25.0')}/${id}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to: tel, ...mensaje }),
    signal: AbortSignal.timeout(20_000),
  });
  const j = await r.json().catch(() => null) as { messages?: { id?: string }[]; error?: { message?: string; code?: number } } | null;
  if (!r.ok) {
    const fuera = j?.error?.code === 131047;   // pasaron más de 24 h desde su último mensaje
    throw new Error(fuera ? 'Pasaron más de 24 h desde su último mensaje: WhatsApp no deja enviarle sin plantilla.'
      : `WhatsApp: ${j?.error?.message ?? `respondió ${r.status}`}`);
  }
  return j?.messages?.[0]?.id ?? null;
}

/** Envía la invitación (imagen + texto + botón "Activar alertas") a un teléfono */
export async function enviarInvitacion(telefono: string, opciones: { prueba?: boolean } = {}) {
  const tel = telefono.replace(/\D/g, '');
  const c = await confNotif();
  const [u] = await query<{ nombre: string | null; conversacion: string | null }>(sql`
    SELECT u.nombre, n.conversacion::text AS conversacion
      FROM (SELECT ${tel}::text AS telefono) t
      LEFT JOIN bot_clima.usuarios u ON u.telefono = t.telefono
      LEFT JOIN bot_clima.notif_clientes n ON n.telefono = t.telefono`);
  const nombre = primerNombre(u?.nombre);
  const texto = c.txt('notif_invitar_texto', '🔔 Activa las alertas de lluvia en tu celular.')
    .replace(/\{nombre\}/g, nombre).replace(/ +([,.!?])/g, '$1').slice(0, 1000);
  const url = `${sitio(c)}${rutaAlertas(tel)}`;
  const conEnlace = c.txt('notif_invitar_formato', 'enlace') !== 'boton';
  const imagen = c.txt('notif_invitar_imagen_url').trim()
    || `${sitio(c)}/panel/api/whatsapp/invitacion-alertas?v=2${conEnlace ? '' : '&f=boton'}`;
  const boton = c.txt('notif_invitar_boton', 'Activar alertas').slice(0, 20);

  try {
    let id: string | null;
    if (c.txt('whatsapp_api_token') && conEnlace) {
      // Imagen grande en el chat + enlace en el texto: el enlace abre el navegador del celular (Chrome)
      id = await enviarWhatsapp(c, tel, { type: 'image', image: { link: imagen, caption: `${texto}\n${url}`.slice(0, 1024) } });
    } else if (c.txt('whatsapp_api_token')) {
      id = await enviarWhatsapp(c, tel, {
        type: 'interactive',
        interactive: {
          type: 'cta_url',
          header: { type: 'image', image: { link: imagen } },
          body: { text: texto },
          footer: { text: 'IAGRO · alertas gratis en tu celular' },
          action: { name: 'cta_url', parameters: { display_text: boton, url } },
        },
      });
    } else {
      // Sin token: por Chatwoot, como texto con el enlace (WhatsApp muestra la vista previa)
      if (!u?.conversacion) throw new Error('Falta el token de WhatsApp y no hay una conversación de Chatwoot para este número.');
      const cw = await chatwoot();
      await cw(`/conversations/${u.conversacion}/messages`, { content: `${texto}\n${url}`, message_type: 'outgoing' });
      id = null;
    }
    // Nota para los asesores en Chatwoot (si se conoce la conversación)
    if (u?.conversacion) {
      chatwoot().then((cw) => cw(`/conversations/${u.conversacion}/messages`, {
        content: `🔔 Se le envió la invitación a activar las alertas en su celular${opciones.prueba ? ' (prueba desde el panel)' : ''}.`,
        message_type: 'outgoing', private: true,
      })).catch(() => {});
    }
    await registrarEnvio(tel, opciones.prueba ? 'prueba' : 'invitacion', 'Invitación por WhatsApp', texto, null, { url, id, imagen });
    return { ok: true as const };
  } catch (err) {
    const error = (err as Error).message;
    await registrarEnvio(tel, opciones.prueba ? 'prueba' : 'invitacion', 'Invitación por WhatsApp', texto, error);
    return { ok: false as const, error };
  }
}

/** Cada minuto: invita a quienes consultaron hace N minutos y aún no activaron las notificaciones */
export async function invitarPendientes() {
  const c = await confNotif();
  if (!c.bool('notif_invitar_activa', true)) return;
  const minutos = Math.min(Math.max(Math.round(c.num('notif_invitar_minutos', 15)), 1), 1380);
  const max = Math.max(Math.round(c.num('notif_invitar_max', 2)), 1);
  const reintento = Math.max(Math.round(c.num('notif_invitar_reintento_dias', 7)), 0);

  const filas = await query<{ telefono: string }>(sql`
    SELECT c.telefono
      FROM bot_clima.notif_clientes c
      LEFT JOIN bot_clima.usuarios u ON u.telefono = c.telefono
     WHERE c.ultima_consulta_el <= now() - make_interval(mins => ${minutos}::int)
       AND c.ultima_consulta_el > now() - interval '23 hours 30 minutes'   -- dentro de las 24 h gratis
       AND c.invitaciones < ${max}::int
       AND (c.invitado_el IS NULL
            OR (${reintento}::int > 0 AND c.invitado_el < now() - make_interval(days => ${reintento}::int)
                AND c.ultima_consulta_el > c.invitado_el))
       AND NOT EXISTS (SELECT 1 FROM bot_clima.chat_web_push p WHERE p.telefono = c.telefono)
       AND NOT EXISTS (SELECT 1 FROM bot_clima.pagos_pedidos x WHERE x.telefono = c.telefono AND x.estado = 'pendiente')
       AND ${audiencia(c.txt('notif_invitar_a', 'todos'))}
     ORDER BY c.ultima_consulta_el
     LIMIT 10`);

  for (const { telefono } of filas) {
    // Se marca antes de enviar: si el trabajador corre dos veces, no sale repetida
    const [tomada] = await query<{ telefono: string }>(sql`
      UPDATE bot_clima.notif_clientes SET invitado_el = now(), invitaciones = invitaciones + 1
       WHERE telefono = ${telefono} AND (invitado_el IS NULL OR invitado_el < now() - interval '5 minutes')
      RETURNING telefono`);
    if (!tomada) continue;
    const r = await enviarInvitacion(telefono);
    if (!r.ok) console.error('[notificaciones] invitación', telefono, r.error);
  }
}

// ---------- 2. Activación ----------

export async function paginaVista(tel: string) {
  await query(sql`
    INSERT INTO bot_clima.notif_clientes (telefono, pagina_vista_el) VALUES (${tel}, now())
    ON CONFLICT (telefono) DO UPDATE SET pagina_vista_el = now()`).catch(() => {});
}

/** Activó las alertas: lo registra y le manda la bienvenida (así comprueba que le llegan) */
export async function alertasActivadas(tel: string, bienvenida: boolean) {
  await query(sql`
    INSERT INTO bot_clima.notif_clientes (telefono, activado_el) VALUES (${tel}, now())
    ON CONFLICT (telefono) DO UPDATE SET activado_el = coalesce(bot_clima.notif_clientes.activado_el, now())`);
  if (!bienvenida) return { enviados: 0 };
  const c = await confNotif();
  const titulo = c.txt('notif_bienvenida_titulo', '✅ Alertas activadas');
  const texto = c.txt('notif_bienvenida_texto', 'Te avisaremos aquí antes de que llueva en tu lote.');
  const ref = randomUUID();
  const r = await enviarPush(tel, { titulo, texto, tipo: 'difusion', ref, url: toque(c, ref), acciones: acciones(c, ref), abrir: modo(c), pagina: rutaPronostico(tel) });
  await registrarEnvio(tel, 'bienvenida', titulo, texto, r.enviados ? null : 'No llegó a ningún navegador', undefined, ref);
  return r;
}

// ---------- 3. Alertas por pronóstico ----------

type Turno = 'tarde' | 'manana';
type Destinatario = { telefono: string; nombre: string | null; zona: string | null; lat: number | null; lon: number | null };

const fechaLocal = (tz: string, masDias = 0) =>
  new Intl.DateTimeFormat('es-BO', { timeZone: tz, day: '2-digit', month: '2-digit', year: 'numeric' })
    .format(new Date(Date.now() + masDias * 86_400_000));

const num1 = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ','));

/** Qué reglas se cumplen ese día */
function motivos(c: ConfNotif, d: DiaPronostico) {
  const m: ('lluvia' | 'helada' | 'calor' | 'viento')[] = [];
  const prob = c.num('notif_lluvia_prob', 70);
  if (c.bool('notif_lluvia_activa', true)
      && (d.mm >= c.num('notif_lluvia_mm', 10) || (prob > 0 && d.prob >= prob && d.mm >= 1))) m.push('lluvia');
  if (c.bool('notif_helada_activa', false) && d.min != null && d.min <= c.num('notif_helada_c', 3)) m.push('helada');
  if (c.bool('notif_calor_activa', false) && d.max != null && d.max >= c.num('notif_calor_c', 36)) m.push('calor');
  if (c.bool('notif_viento_activa', false) && d.rafaga != null && d.rafaga >= c.num('notif_viento_kmh', 50)) m.push('viento');
  return m;
}

/** Título y texto de la alerta: genéricos (sin cifras), para que el cliente toque y lo vea en WhatsApp */
function redactar(c: ConfNotif, m: ReturnType<typeof motivos>, turno: Turno, lugar: string, prueba = false) {
  const cuando = turno === 'tarde' ? 'para mañana' : 'para hoy';
  const titulo = m[0] === 'lluvia' ? `🌧️ Alerta de lluvia ${cuando}`
    : m[0] === 'helada' ? `🥶 Alerta de frío ${cuando}`
    : m[0] === 'calor' ? `🔥 Alerta de calor ${cuando}`
    : m[0] === 'viento' ? `💨 Alerta de viento ${cuando}`
    : `🌦️ Tu pronóstico ${cuando}`;
  const texto = c.txt('notif_alerta_texto', '📍 {zona} · Toca y mira tu pronóstico en WhatsApp.')
    .replace(/\{zona\}/g, lugar) + (prueba ? ' (prueba)' : '');
  return { titulo, texto };
}

/** Arma y envía la alerta de un día a un teléfono */
async function enviarAlertaDia(c: ConfNotif, u: Destinatario, turno: Turno, opciones: { prueba?: boolean; manual?: boolean; abrir?: ModoApertura } = {}) {
  const lat = u.lat ?? POR_DEFECTO.lat;
  const lon = u.lon ?? POR_DEFECTO.lon;
  const lugar = (u.zona || (u.lat == null ? POR_DEFECTO.lugar : 'tu lote')).slice(0, 40);
  const { dias } = await pronosticoWa(lat, lon);
  const fecha = fechaLocal(zona(c), turno === 'tarde' ? 1 : 0);
  const dia = dias.find((d) => d.fecha === fecha) ?? (turno === 'tarde' ? dias[1] : dias[0]);
  if (!dia) return { estado: 'sin_datos' as const };

  const m = motivos(c, dia);
  if (!m.length && !opciones.prueba && !opciones.manual) return { estado: 'sin_alerta' as const };
  const { titulo, texto } = redactar(c, m, turno, u.zona || 'Tu zona', opciones.prueba);

  let imagen: string | undefined;
  if (c.bool('notif_con_imagen', true)) {
    if (c.txt('notif_imagen', 'generica') === 'pronostico') {
      const p = paramsImagen(lat, lon, lugar, u.lat == null);
      await imagenWa(p).catch(() => null);     // lista antes de que el celular la pida
      imagen = `${sitio(c)}${rutaImagen(p)}`;
    } else {
      imagen = imagenGenerica(c, m[0] ?? 'pronostico');
    }
  }
  const ref = randomUUID();
  const abrir = opciones.abrir ?? modo(c);
  const r = await enviarPush(u.telefono, { titulo, texto, tipo: 'alerta', imagen, acciones: acciones(c, ref), ref, url: toque(c, ref), abrir, pagina: rutaPronostico(u.telefono) });
  const error = r.enviados ? null : 'No llegó a ningún navegador (quitó el permiso o desinstaló)';
  await registrarEnvio(u.telefono, opciones.prueba ? 'prueba' : opciones.manual ? 'pronostico' : 'alerta', titulo, texto, error,
    { turno, motivos: m, fecha: dia.fecha, mm: dia.mm, prob: dia.prob, abrir }, ref);
  return { estado: error ? 'fallo' as const : 'enviada' as const, titulo, texto };
}

let corriendoAlertas = false;

/** Cada minuto: si es la hora de un turno y todavía no corrió hoy, revisa a todos los suscritos (en segundo plano) */
export async function revisarAlertas() {
  if (corriendoAlertas) return;
  const c = await confNotif();
  if (!c.bool('notif_alertas_activas', true)) return;

  const ahora = new Intl.DateTimeFormat('en-GB', { timeZone: zona(c), hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
  const minutos = (h: string) => { const [a, b] = h.split(':').map(Number); return (a ?? 0) * 60 + (b ?? 0); };
  const turnos: [Turno, string, boolean][] = [
    ['tarde', c.txt('notif_aviso_tarde_hora', '18:00'), c.bool('notif_aviso_tarde_activo', true)],
    ['manana', c.txt('notif_aviso_manana_hora', '06:00'), c.bool('notif_aviso_manana_activo', false)],
  ];
  for (const [turno, hora, activo] of turnos) {
    const desde = minutos(hora);
    const ya = minutos(ahora);
    if (!activo || ya < desde || ya > desde + 180) continue;   // hasta 3 h tarde (por si el panel estuvo apagado)
    const [tomada] = await query<{ dia: string }>(sql`
      INSERT INTO bot_clima.notif_corridas (dia, turno) VALUES (bot_clima.hoy(), ${turno})
      ON CONFLICT DO NOTHING RETURNING dia::text`);
    if (!tomada) continue;
    corriendoAlertas = true;
    void corrida(c, turno, tomada.dia, turno).finally(() => { corriendoAlertas = false; });
    return;
  }
}

/** Revisión de todos los suscritos. manual: "Enviar pronóstico ahora" (a todos, llueva o no, sin máximo por día) */
async function corrida(c: ConfNotif, turno: Turno, dia: string, claveTurno: string, manual?: { para: string }) {
  const r = { revisados: 0, enviadas: 0, sin_alerta: 0, tope: 0, fallos: 0, errores: [] as string[], manual: !!manual, de: turno };
  try {
    const max = Math.max(Math.round(c.num('notif_max_por_dia', 1)), 1);
    const lista = manual ? await query<Destinatario & { hoy: number }>(sql`
      SELECT DISTINCT ON (p.telefono) p.telefono, u.nombre, u.zona, u.latitud AS lat, u.longitud AS lon, 0 AS hoy
        FROM bot_clima.chat_web_push p
        LEFT JOIN bot_clima.usuarios u ON u.telefono = p.telefono
       WHERE ${audiencia(manual.para)}
       ORDER BY p.telefono`) : await query<Destinatario & { hoy: number }>(sql`
      SELECT DISTINCT ON (p.telefono) p.telefono, u.nombre, u.zona, u.latitud AS lat, u.longitud AS lon,
             (SELECT count(*)::int FROM bot_clima.notif_envios e
               WHERE e.telefono = p.telefono AND e.tipo = 'alerta' AND e.ok
                 AND (e.creado_el AT TIME ZONE ${zona(c)})::date = bot_clima.hoy()) AS hoy
        FROM bot_clima.chat_web_push p
        JOIN bot_clima.usuarios u ON u.telefono = p.telefono
       WHERE u.latitud IS NOT NULL AND u.longitud IS NOT NULL
         AND ${audiencia(c.txt('notif_alertas_para', 'vigentes'))}
       ORDER BY p.telefono`);
    if (manual) {
      // Genérico y sin consultar la API: sale a todos en segundos (de a 25 a la vez)
      for (let i = 0; i < lista.length; i += 25) {
        const lote = await Promise.all(lista.slice(i, i + 25).map((u) => enviarGenerico(c, u, turno).catch(() => false)));
        r.revisados += lote.length;
        r.enviadas += lote.filter(Boolean).length;
        r.fallos += lote.filter((x) => !x).length;
      }
    }
    for (const u of manual ? [] : lista) {
      r.revisados++;
      if (u.hoy >= max) { r.tope++; continue; }
      try {
        const x = await enviarAlertaDia(c, { ...u, lat: u.lat == null ? null : Number(u.lat), lon: u.lon == null ? null : Number(u.lon) },
          turno, { manual: !!manual });
        if (x.estado === 'enviada') r.enviadas++;
        else if (x.estado === 'fallo') r.fallos++;
        else r.sin_alerta++;
      } catch (err) {
        r.fallos++;
        if (r.errores.length < 10) r.errores.push(`${u.telefono}: ${(err as Error).message}`);
      }
    }
  } catch (err) {
    r.errores.push((err as Error).message);
  }
  await query(sql`
    UPDATE bot_clima.notif_corridas SET terminado_el = now(), resultado = ${JSON.stringify(r)}::jsonb
     WHERE dia = ${dia}::date AND turno = ${claveTurno}`).catch(() => {});
  await registrarLog(r.errores.length ? 'aviso' : 'info', 'notificaciones',
    `${manual ? 'Pronóstico enviado a mano' : 'Alertas'} (${turno === 'tarde' ? 'mañana' : 'hoy'}): ${r.enviadas} enviadas de ${r.revisados}`, r);
}

/** "Enviar pronóstico ahora": notificación genérica (sin cifras) para que toque y lo vea en WhatsApp */
async function enviarGenerico(c: ConfNotif, u: Destinatario, turno: Turno) {
  const dia = turno === 'tarde' ? 'mañana' : 'hoy';
  const lugar = u.zona || 'Tu zona';
  const titulo = c.txt('notif_manual_titulo', '🌦️ Tu pronóstico de {dia} está listo').replace(/\{dia\}/g, dia);
  const texto = c.txt('notif_manual_texto', '📍 {zona} · Toca y míralo al instante en WhatsApp.').replace(/\{zona\}/g, lugar).replace(/\{dia\}/g, dia);
  const ref = randomUUID();
  const r = await enviarPush(u.telefono, {
    titulo, texto, tipo: 'alerta', ref, acciones: acciones(c, ref), url: toque(c, ref), abrir: modo(c), pagina: rutaPronostico(u.telefono),
    imagen: c.bool('notif_con_imagen', true) ? imagenGenerica(c, 'pronostico') : undefined,
  });
  await registrarEnvio(u.telefono, 'pronostico', titulo, texto, r.enviados ? null : 'No llegó a ningún navegador', { dia }, ref);
  return r.enviados > 0;
}

/** Destinatarios de "Enviar pronóstico ahora" según a quién (todos los suscritos, plan vigente o pagados) */
export async function contarParaPronostico() {
  const [r] = await query<{ todos: number; vigentes: number; pagados: number }>(sql`
    SELECT count(DISTINCT p.telefono)::int AS todos,
           count(DISTINCT p.telefono) FILTER (WHERE u.cortesia OR u.vence_el >= bot_clima.hoy())::int AS vigentes,
           count(DISTINCT p.telefono) FILTER (WHERE u.cortesia OR (u.vence_el >= bot_clima.hoy() AND u.estado = 'pagado'))::int AS pagados
      FROM bot_clima.chat_web_push p LEFT JOIN bot_clima.usuarios u ON u.telefono = p.telefono`);
  return r ?? { todos: 0, vigentes: 0, pagados: 0 };
}

/** "Enviar pronóstico ahora": a cada suscrito su pronóstico de hoy o mañana (en segundo plano) */
export async function enviarPronosticoAhora(dia: 'hoy' | 'manana', para: 'todos' | 'vigentes' | 'pagados') {
  if (corriendoAlertas) return { ok: false as const, error: 'Ya se está enviando una revisión de alertas. Espera a que termine (mira "Últimas revisiones").' };
  const c = await confNotif();
  const clave = `m${Date.now().toString(36)}`.slice(0, 10);
  const [tomada] = await query<{ dia: string }>(sql`
    INSERT INTO bot_clima.notif_corridas (dia, turno) VALUES (bot_clima.hoy(), ${clave}) RETURNING dia::text`);
  corriendoAlertas = true;
  void corrida(c, dia === 'manana' ? 'tarde' : 'manana', tomada!.dia, clave, { para }).finally(() => { corriendoAlertas = false; });
  return { ok: true as const };
}

// ---------- Toques en las notificaciones ----------

/** El celular avisa que tocaron la notificación (service worker → /alertas/toque) */
export async function registrarToque(ref: string, accion: string) {
  await query(sql`
    INSERT INTO bot_clima.notif_toques (ref, telefono, tipo_envio, accion)
    SELECT e.ref, e.telefono, e.tipo, ${accion.slice(0, 20)}
      FROM bot_clima.notif_envios e
     WHERE e.ref = ${ref}::uuid
       AND NOT EXISTS (SELECT 1 FROM bot_clima.notif_toques t WHERE t.ref = e.ref AND t.creado_el > now() - interval '1 minute')`);
}

/** Cada minuto: a quien tocó y no envió el mensaje en N minutos, otra notificación (una por toque, máx. una por día) */
export async function seguimientoToques() {
  const c = await confNotif();
  if (!c.bool('notif_seguimiento_activo', true)) return;
  const minutos = Math.min(Math.max(Math.round(c.num('notif_seguimiento_minutos', 5)), 1), 180);
  const filas = await query<{ id: number; telefono: string }>(sql`
    UPDATE bot_clima.notif_toques t SET seguimiento_el = now()
     WHERE t.id IN (
       SELECT DISTINCT ON (x.telefono) x.id FROM bot_clima.notif_toques x
        WHERE x.respondio_el IS NULL AND x.seguimiento_el IS NULL
          AND x.tipo_envio IS DISTINCT FROM 'seguimiento'
          AND x.creado_el <= now() - make_interval(mins => ${minutos}::int)
          AND x.creado_el > now() - interval '3 hours'
          AND NOT EXISTS (SELECT 1 FROM bot_clima.notif_envios e
                           WHERE e.telefono = x.telefono AND e.tipo = 'seguimiento' AND e.creado_el > now() - interval '20 hours')
        ORDER BY x.telefono, x.creado_el DESC
        LIMIT 20)
    RETURNING t.id, t.telefono`);
  for (const f of filas) {
    const titulo = c.txt('notif_seguimiento_titulo', '📩 Tu pronóstico está esperando');
    const texto = c.txt('notif_seguimiento_texto', 'Toca aquí y luego Enviar en WhatsApp para recibir tu pronóstico.');
    const ref = randomUUID();
    const r = await enviarPush(f.telefono, {
      titulo, texto, tipo: 'alerta', ref, acciones: acciones(c, ref), url: toque(c, ref), abrir: modo(c), pagina: rutaPronostico(f.telefono),
    }).catch(() => ({ enviados: 0 }));
    await registrarEnvio(f.telefono, 'seguimiento', titulo, texto, r.enviados ? null : 'No llegó a ningún navegador', { toque: f.id }, ref);
  }
}

export type ToqueNotif = {
  id: number; telefono: string; nombre: string | null; usuario_id: number | null; tipo_envio: string | null; accion: string;
  creado_el: string; respondio_el: string | null; seguimiento_el: string | null;
};

export async function resumenToques() {
  const [r] = await query<{ toques: number; enviaron: number; no_enviaron: number; seguimientos: number; recuperados: number }>(sql`
    SELECT count(*)::int AS toques,
           count(*) FILTER (WHERE respondio_el IS NOT NULL)::int AS enviaron,
           count(*) FILTER (WHERE respondio_el IS NULL AND creado_el < now() - interval '10 minutes')::int AS no_enviaron,
           count(*) FILTER (WHERE seguimiento_el IS NOT NULL)::int AS seguimientos,
           count(*) FILTER (WHERE seguimiento_el IS NOT NULL AND respondio_el > seguimiento_el)::int AS recuperados
      FROM bot_clima.notif_toques WHERE creado_el > now() - interval '7 days'`);
  return r ?? { toques: 0, enviaron: 0, no_enviaron: 0, seguimientos: 0, recuperados: 0 };
}

export async function listarToques(soloSinEnviar: boolean) {
  return query<ToqueNotif>(sql`
    SELECT t.id, t.telefono, u.nombre, u.id AS usuario_id, t.tipo_envio, t.accion, t.creado_el, t.respondio_el, t.seguimiento_el
      FROM bot_clima.notif_toques t
      LEFT JOIN bot_clima.usuarios u ON u.telefono = t.telefono
     WHERE NOT ${soloSinEnviar}::boolean OR (t.respondio_el IS NULL AND t.creado_el < now() - interval '10 minutes')
     ORDER BY t.creado_el DESC LIMIT 50`);
}

// ---------- Pruebas desde el panel ----------

/** Alerta de prueba con el pronóstico real de mañana del número (aunque no se cumpla ninguna regla) */
export async function probarAlerta(telefono: string, abrir?: ModoApertura) {
  const tel = telefono.replace(/\D/g, '');
  const [n] = await query<{ n: number }>(sql`SELECT count(*)::int AS n FROM bot_clima.chat_web_push WHERE telefono = ${tel}`);
  if (!n?.n) return { ok: false as const, error: 'Ese número todavía no activó las alertas. Abre su página de activación en el celular y toca "Activar".' };
  const [u] = await query<Destinatario>(sql`
    SELECT telefono, nombre, zona, latitud AS lat, longitud AS lon FROM bot_clima.usuarios WHERE telefono = ${tel}`);
  const c = await confNotif();
  try {
    const r = await enviarAlertaDia(c, u ? { ...u, lat: u.lat == null ? null : Number(u.lat), lon: u.lon == null ? null : Number(u.lon) }
      : { telefono: tel, nombre: null, zona: null, lat: null, lon: null }, 'tarde', { prueba: true, abrir });
    if (r.estado === 'enviada') {
      const como = abrir ? { directo: ' (modo Directo)', pantalla: ' (modo Pantalla verde)', pagina: ' (modo Página del pronóstico)' }[abrir] : '';
      return { ok: true as const, mensaje: `Enviada${como}: "${r.titulo}". Revisa el celular.` };
    }
    return { ok: false as const, error: r.estado === 'sin_datos' ? 'La API no devolvió el pronóstico de mañana.' : 'No llegó: el navegador rechazó el aviso (quitó el permiso).' };
  } catch (err) {
    return { ok: false as const, error: `No se pudo consultar el pronóstico: ${(err as Error).message}` };
  }
}

// ---------- Datos para el panel ----------

export async function resumenNotif() {
  const [r] = await query<{
    consultaron: number; invitados: number; vieron: number; activaron: number; dispositivos: number;
    alertas_7d: number; invitaciones_7d: number; fallos_7d: number;
  }>(sql`
    SELECT (SELECT count(*) FROM bot_clima.notif_clientes WHERE ultima_consulta_el IS NOT NULL)::int AS consultaron,
           (SELECT count(*) FROM bot_clima.notif_clientes WHERE invitado_el IS NOT NULL)::int        AS invitados,
           (SELECT count(*) FROM bot_clima.notif_clientes WHERE pagina_vista_el IS NOT NULL)::int    AS vieron,
           (SELECT count(DISTINCT telefono) FROM bot_clima.chat_web_push WHERE origen = 'alertas')::int AS activaron,
           (SELECT count(*) FROM bot_clima.chat_web_push WHERE origen = 'alertas')::int               AS dispositivos,
           (SELECT count(*) FROM bot_clima.notif_envios WHERE tipo = 'alerta' AND ok AND creado_el > now() - interval '7 days')::int     AS alertas_7d,
           (SELECT count(*) FROM bot_clima.notif_envios WHERE tipo = 'invitacion' AND ok AND creado_el > now() - interval '7 days')::int AS invitaciones_7d,
           (SELECT count(*) FROM bot_clima.notif_envios WHERE NOT ok AND creado_el > now() - interval '7 days')::int                    AS fallos_7d`);
  return r ?? { consultaron: 0, invitados: 0, vieron: 0, activaron: 0, dispositivos: 0, alertas_7d: 0, invitaciones_7d: 0, fallos_7d: 0 };
}

export type EnvioNotif = {
  id: number; telefono: string; nombre: string | null; usuario_id: number | null; tipo: string;
  titulo: string | null; texto: string | null; ok: boolean; error: string | null; creado_el: string;
};

export async function historialNotif() {
  return query<EnvioNotif>(sql`
    SELECT e.id, e.telefono, u.nombre, u.id AS usuario_id, e.tipo, e.titulo, e.texto, e.ok, e.error, e.creado_el
      FROM bot_clima.notif_envios e
      LEFT JOIN bot_clima.usuarios u ON u.telefono = e.telefono
     ORDER BY e.creado_el DESC LIMIT 40`);
}

export type CorridaNotif = { dia: string; turno: string; creado_el: string; terminado_el: string | null; resultado: Record<string, unknown> | null };

export async function corridasNotif() {
  return query<CorridaNotif>(sql`
    SELECT dia::text, turno, creado_el, terminado_el, resultado FROM bot_clima.notif_corridas ORDER BY creado_el DESC LIMIT 8`);
}

export type SuscritoAlertas = {
  telefono: string; nombre: string | null; usuario_id: number | null; zona: string | null; con_ubicacion: boolean;
  estado: string | null; cortesia: boolean; dispositivos: number; desde: string; ultimo_envio_el: string | null;
};

export async function suscritosAlertas() {
  return query<SuscritoAlertas>(sql`
    SELECT p.telefono, u.nombre, u.id AS usuario_id, u.zona, (u.latitud IS NOT NULL) AS con_ubicacion,
           CASE WHEN u.id IS NULL THEN NULL WHEN u.cortesia THEN 'cortesia'
                WHEN u.vence_el < bot_clima.hoy() THEN 'vencido' ELSE u.estado END AS estado,
           coalesce(u.cortesia, false) AS cortesia, count(*)::int AS dispositivos, min(p.creado_el) AS desde,
           max(p.ultimo_envio_el) AS ultimo_envio_el
      FROM bot_clima.chat_web_push p
      LEFT JOIN bot_clima.usuarios u ON u.telefono = p.telefono
     WHERE p.origen = 'alertas'
     GROUP BY p.telefono, u.id
     ORDER BY min(p.creado_el) DESC
     LIMIT 300`);
}

export async function tokenWhatsappGuardado() {
  const c = await confNotif();
  return c.txt('whatsapp_api_token').length > 0;
}
