import 'server-only';
import { query, registrarLog, sql } from '@/lib/db';
import { confNotif, enviarWhatsapp } from '@/lib/notificaciones';
import { dinero, idiomaPlantilla, t, type PaisWa } from '@/lib/pais-wa';

/**
 * Recordatorio de renovación (bot de WhatsApp): a las 8:00 (hora de Bolivia), a quien le vence la prueba o el
 * plan en los días configurados (recordatorio_dias, ej. "7,3,1").
 *  · Escribió en las últimas 24 h → mensaje de servicio (gratis): el QR con los precios y los botones de los planes.
 *  · Si no → la plantilla de utilidad aprobada por Meta (recordatorio_plantilla); vacía = no se envía.
 * En el idioma, la moneda y con los planes del país del número (Bolivia, Brasil…).
 * Cada aviso queda en bot_clima.recordatorios_plan (uno por vencimiento y por día: nunca se repite). Los que fallan
 * no se reintentan (quedan con su error en esa tabla).
 */

type Plan = { id: number; qr_v?: number; nombre: string; dias: number; monto: number; moneda?: string; precio?: string; destacado: boolean; qr: boolean; por_mes: number | null; boton: string };
type Pendiente = { telefono: string; nombre: string | null; vence_el: string; dias: number; ventana: boolean; tipo: string; pais: PaisWa };
const fecha = (iso: string) => { const [a, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${a}`; };

let ultimaHora = '';

/** Texto de los planes (el recomendado primero) y el QR que va con ellos: lo mismo que "Ver planes" en el bot */
export function textoPlanes(planes: Plan[], pais?: PaisWa) {
  const idioma = pais?.idioma ?? 'es';
  const moneda = pais?.moneda ?? 'BOB';
  const precio = (n: number) => dinero(n, moneda, idioma);
  const orden = [...planes].sort((a, b) => Number(b.destacado) - Number(a.destacado));
  return orden.map((p) => `• *${p.nombre}*: ${p.precio ?? precio(p.monto)}${p.por_mes ? ` (${precio(p.por_mes)}${t(idioma, '/mes', '/mês')})` : ''}${p.destacado ? t(idioma, ' ⭐ el más elegido', ' ⭐ o mais escolhido') : ''}`).join('\n');
}

export async function recordatoriosPlan() {
  // De 8:00 a 11:59 de Bolivia, una vez por hora: lo que falló (o quien escribió recién) se reintenta; nunca se repite
  const [h] = await query<{ hoy: string; hora: number }>(sql`
    SELECT bot_clima.hoy()::text AS hoy, extract(hour FROM now() AT TIME ZONE 'America/La_Paz')::int AS hora`);
  if (!h || h.hora < 8 || h.hora >= 12 || ultimaHora === `${h.hoy} ${h.hora}`) return;
  ultimaHora = `${h.hoy} ${h.hora}`;

  const [cfg] = await query<{ dias: string; plantilla: string; sitio: string }>(sql`
    SELECT bot_clima.cfg_texto('recordatorio_dias', '7,3,1') AS dias,
           bot_clima.cfg_texto('recordatorio_plantilla', '') AS plantilla,
           bot_clima.cfg_texto('sitio_url', 'https://iagro-360.com') AS sitio`);
  const dias = [...new Set((cfg?.dias ?? '').split(',').map((x) => Number(x.trim())).filter((n) => Number.isInteger(n) && n >= 0 && n <= 60))];
  if (!dias.length || !cfg) return;

  const lista = await query<Pendiente>(sql`
    SELECT u.telefono, u.nombre, u.vence_el::text, (u.vence_el - bot_clima.hoy()) AS dias, u.estado AS tipo,
           bot_clima.wa_pais(u.telefono) AS pais,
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
  // Los planes de cada país (se consultan una vez)
  const planesDe = new Map<string, Plan[]>();
  const planesPais = async (codigo: string) => {
    if (!planesDe.has(codigo)) {
      const [x] = await query<{ planes: Plan[] }>(sql`SELECT bot_clima.wa_planes(${codigo}) AS planes`);
      planesDe.set(codigo, x?.planes ?? []);
    }
    return planesDe.get(codigo)!;
  };
  const r = { servicio: 0, plantilla: 0, omitidos: 0, errores: 0 };

  for (const u of lista) {
    const idioma = u.pais?.idioma ?? 'es';
    const planes = await planesPais(u.pais?.codigo ?? 'BO');
    const conQr = planes.find((p) => p.destacado && p.qr) ?? planes.find((p) => p.qr);
    const anual = [...planes].sort((a, b) => b.dias - a.dias)[0];
    const precio = (n: number) => dinero(n, u.pais?.moneda ?? 'BOB', idioma);
    const nombre = (u.nombre ?? '').trim().split(/\s+/)[0];
    const queVence = u.tipo === 'pagado' ? t(idioma, 'Tu plan', 'Seu plano') : t(idioma, 'Tu prueba gratis', 'Seu teste grátis');
    const cuando = u.dias <= 0 ? t(idioma, '*hoy*', '*hoje*') : u.dias === 1 ? t(idioma, '*mañana*', '*amanhã*') : `${t(idioma, 'en', 'em')} *${u.dias} ${t(idioma, 'días', 'dias')}* (${fecha(u.vence_el)})`;
    let via: 'servicio' | 'plantilla' | 'omitido' = 'omitido';
    let error: string | null = null;
    try {
      if (u.ventana) {
        via = 'servicio';
        const sugerencia = u.dias <= 1 && anual?.por_mes
          ? t(idioma, `\n\n💡 Con el plan *${anual.nombre}* te sale ${precio(anual.por_mes)}/mes.`, `\n\n💡 Com o plano *${anual.nombre}* sai por ${precio(anual.por_mes)}/mês.`) : '';
        const como = u.pais?.pago_texto || t(idioma,
          'Paga con este QR y envíame aquí la *foto del comprobante* 📸. Te activo el plan al momento. 🌱',
          'Pague com este QR e me envie aqui a *foto do comprovante* 📸. Ativamos seu plano na hora. 🌱');
        const texto = `⏳ ${nombre ? `${nombre}, ` : ''}${queVence.toLowerCase()} ${t(idioma, 'de IAGRO vence', 'da IAGRO vence')} ${cuando}.\n\n${t(idioma, '💳 *Planes IAGRO*', '💳 *Planos IAGRO*')}\n${textoPlanes(planes, u.pais)}${sugerencia}\n\n${como}`;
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
            name: cfg.plantilla.trim(), language: { code: idiomaPlantilla(idioma) },
            components: [{ type: 'body', parameters: [
              { type: 'text', text: nombre || t(idioma, 'productor', 'produtor') },
              { type: 'text', text: u.dias <= 0 ? t(idioma, 'hoy', 'hoje') : u.dias === 1 ? t(idioma, 'mañana', 'amanhã') : `${t(idioma, 'en', 'em')} ${u.dias} ${t(idioma, 'días', 'dias')}` },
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
