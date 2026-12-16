import 'server-only';
import { query, registrarLog, sql } from '@/lib/db';
import { confNotif, enviarWhatsapp } from '@/lib/notificaciones';

/**
 * Recordatorio de renovación (bot de WhatsApp): a las 8:00 (hora de Bolivia), a quien le vence la prueba o el
 * plan en los días configurados (recordatorio_dias, ej. "7,3,1").
 *  · Escribió en las últimas 24 h → mensaje de servicio (gratis): el QR con los precios y los botones de los planes.
 *  · Si no → la plantilla de utilidad aprobada por Meta (recordatorio_plantilla); vacía = no se envía.
 * Cada aviso queda en bot_clima.recordatorios_plan (uno por vencimiento y por día: nunca se repite). Los que fallan
 * no se reintentan (quedan con su error en esa tabla).
 */

type Plan = { id: number; qr_v?: number; nombre: string; dias: number; monto: number; destacado: boolean; qr: boolean; por_mes: number | null; boton: string };
type Pendiente = { telefono: string; nombre: string | null; vence_el: string; dias: number; ventana: boolean; tipo: string };

const precio = (n: number) => `Bs ${Number(n).toLocaleString('es-BO', { maximumFractionDigits: 2 })}`;
const fecha = (iso: string) => { const [a, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${a}`; };

let ultimaHora = '';

/** Texto de los planes (el recomendado primero) y el QR que va con ellos: lo mismo que "Ver planes" en el bot */
export function textoPlanes(planes: Plan[]) {
  const orden = [...planes].sort((a, b) => Number(b.destacado) - Number(a.destacado));
  return orden.map((p) => `• *${p.nombre}*: ${precio(p.monto)}${p.por_mes ? ` (${precio(p.por_mes)}/mes)` : ''}${p.destacado ? ' ⭐ el más elegido' : ''}`).join('\n');
}

export async function recordatoriosPlan() {
  // De 8:00 a 11:59 de Bolivia, una vez por hora: lo que falló (o quien escribió recién) se reintenta; nunca se repite
  const [h] = await query<{ hoy: string; hora: number }>(sql`
    SELECT bot_clima.hoy()::text AS hoy, extract(hour FROM now() AT TIME ZONE 'America/La_Paz')::int AS hora`);
  if (!h || h.hora < 8 || h.hora >= 12 || ultimaHora === `${h.hoy} ${h.hora}`) return;
  ultimaHora = `${h.hoy} ${h.hora}`;

  const [cfg] = await query<{ dias: string; plantilla: string; sitio: string; planes: Plan[] }>(sql`
    SELECT bot_clima.cfg_texto('recordatorio_dias', '7,3,1') AS dias,
           bot_clima.cfg_texto('recordatorio_plantilla', '') AS plantilla,
           bot_clima.cfg_texto('sitio_url', 'https://iagro-360.com') AS sitio,
           bot_clima.wa_planes() AS planes`);
  const dias = [...new Set((cfg?.dias ?? '').split(',').map((x) => Number(x.trim())).filter((n) => Number.isInteger(n) && n >= 0 && n <= 60))];
  if (!dias.length || !cfg) return;

  const lista = await query<Pendiente>(sql`
    SELECT u.telefono, u.nombre, u.vence_el::text, (u.vence_el - bot_clima.hoy()) AS dias, u.estado AS tipo,
           coalesce(n.ultimo_mensaje_el > now() - interval '23 hours', false) AS ventana
      FROM bot_clima.usuarios u
      LEFT JOIN bot_clima.notif_clientes n ON n.telefono = u.telefono
     WHERE u.activo AND NOT coalesce(u.cortesia, false) AND u.estado IN ('prueba', 'pagado')
       AND (u.vence_el - bot_clima.hoy()) = ANY(${dias}::int[])
       AND NOT EXISTS (SELECT 1 FROM bot_clima.recordatorios_plan r
                        WHERE r.telefono = u.telefono AND r.vence_el = u.vence_el AND r.dias = (u.vence_el - bot_clima.hoy()))
     LIMIT 300`);
  if (!lista.length) return;

  const c = await confNotif();
  const sitio = cfg.sitio.replace(/\/+$/, '');
  const planes = cfg.planes ?? [];
  const conQr = planes.find((p) => p.destacado && p.qr) ?? planes.find((p) => p.qr);
  const anual = [...planes].sort((a, b) => b.dias - a.dias)[0];
  const r = { servicio: 0, plantilla: 0, omitidos: 0, errores: 0 };

  for (const u of lista) {
    const nombre = (u.nombre ?? '').trim().split(/\s+/)[0];
    const queVence = u.tipo === 'pagado' ? 'Tu plan' : 'Tu prueba gratis';
    const cuando = u.dias <= 0 ? '*hoy*' : u.dias === 1 ? '*mañana*' : `en *${u.dias} días* (${fecha(u.vence_el)})`;
    let via: 'servicio' | 'plantilla' | 'omitido' = 'omitido';
    let error: string | null = null;
    try {
      if (u.ventana) {
        via = 'servicio';
        const sugerencia = u.dias <= 1 && anual?.por_mes ? `\n\n💡 Con el plan *${anual.nombre}* te sale ${precio(anual.por_mes)}/mes.` : '';
        const texto = `⏳ ${nombre ? `${nombre}, ` : ''}${queVence.toLowerCase()} de IAGRO vence ${cuando}.\n\n💳 *Planes IAGRO*\n${textoPlanes(planes)}${sugerencia}\n\nPaga con este QR y envíame aquí la *foto del comprobante* 📸. Te activo el plan al momento. 🌱`;
        const botones = [...planes].sort((a, b) => Number(b.destacado) - Number(a.destacado)).slice(0, 3)
          .map((p, i) => ({ type: 'reply', reply: { id: `p${i + 1}`, title: p.boton } }));
        await enviarWhatsapp(c, u.telefono, conQr && botones.length
          ? { type: 'interactive', interactive: { type: 'button', header: { type: 'image', image: { link: `${sitio}/panel/api/whatsapp/qr/${conQr.id}?v=${conQr.qr_v ?? ''}` } }, body: { text: texto.slice(0, 1024) }, action: { buttons: botones } } }
          : { type: 'text', text: { body: texto, preview_url: false } });
        r.servicio++;
      } else if (cfg.plantilla.trim()) {
        via = 'plantilla';
        await enviarWhatsapp(c, u.telefono, {
          type: 'template',
          template: {
            name: cfg.plantilla.trim(), language: { code: 'es' },
            components: [{ type: 'body', parameters: [
              { type: 'text', text: nombre || 'productor' },
              { type: 'text', text: u.dias <= 0 ? 'hoy' : u.dias === 1 ? 'mañana' : `en ${u.dias} días` },
              { type: 'text', text: fecha(u.vence_el) },
            ] }],
          },
        });
        r.plantilla++;
      } else {
        r.omitidos++;
      }
    } catch (err) {
      error = (err as Error).message;
      r.errores++;
    }
    // Sin ventana ni plantilla no se registra: si escribe más tarde en la mañana, le llega el mensaje
    if (via === 'omitido') continue;
    await query(sql`
      INSERT INTO bot_clima.recordatorios_plan (telefono, vence_el, dias, via, ok, error)
      VALUES (${u.telefono}, ${u.vence_el}::date, ${u.dias}, ${via}, ${!error}, ${error})
      ON CONFLICT (telefono, vence_el, dias) DO NOTHING`).catch(() => {});
  }
  await registrarLog(r.errores ? 'aviso' : 'info', 'cobro',
    `Recordatorios de renovación: ${r.servicio} por mensaje, ${r.plantilla} por plantilla, ${r.omitidos} sin enviar (sin plantilla)`, r);
}
