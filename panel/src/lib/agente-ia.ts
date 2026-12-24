import 'server-only';
import { query, sql } from '@/lib/db';
import { pronosticoWa, type DiaPronostico } from '@/lib/pronostico-wa';
import { buscarLugar, type Lugar } from '@/lib/lugar-wa';
import { CULTIVOS } from '@/lib/sitio-cultivos';
import { t, type PaisWa } from '@/lib/pais-wa';

/**
 * Agente con IA del bot de WhatsApp (Groq). Lo llama n8n cuando las reglas no entienden el mensaje o es una
 * pregunta libre ("¿puedo fumigar mañana a la tarde?"). Responde con el pronóstico real que le pasa el bot:
 * nunca inventa el clima. Recuerda los últimos mensajes y el cultivo del cliente. Si Groq falla, tarda o se
 * pasa el límite diario, devuelve ok:false y el bot responde con sus reglas, como siempre.
 */

const GROQ = 'https://api.groq.com/openai/v1';
const MODELO_VOZ = 'whisper-large-v3-turbo';
export const BOTONES_IA = ['semana', 'manana', 'radar', 'planes', 'ubicacion'] as const;
export type BotonIa = (typeof BOTONES_IA)[number] | 'guardar_lugar';

export type ConfIa = { activa: boolean; clave: string; modelo: string; limite: number; voz: boolean; instrucciones: string };

export async function confIa(): Promise<ConfIa> {
  const [c] = await query<{ activa: string; clave: string; modelo: string; limite: number; voz: string; instrucciones: string }>(sql`
    SELECT bot_clima.cfg_texto('ia_activa', 'true') AS activa,
           bot_clima.cfg_texto('groq_api_key', '') AS clave,
           bot_clima.cfg_texto('ia_modelo', 'openai/gpt-oss-120b') AS modelo,
           bot_clima.cfg_num('ia_limite_diario', 30)::int AS limite,
           bot_clima.cfg_texto('ia_voz', 'true') AS voz,
           bot_clima.cfg_texto('ia_instrucciones', '') AS instrucciones`).catch(() => []);
  return {
    activa: (c?.activa ?? 'true') === 'true',
    clave: (c?.clave || process.env.GROQ_API_KEY || '').trim(),
    modelo: (c?.modelo || 'openai/gpt-oss-120b').trim(),
    limite: Math.max(0, Number(c?.limite ?? 30)),
    voz: (c?.voz ?? 'true') === 'true',
    instrucciones: (c?.instrucciones ?? '').trim().slice(0, 2000),
  };
}

type Mensaje = { role: 'system' | 'user' | 'assistant'; content: string };

/** Una respuesta de Groq en JSON */
async function chatGroq(cf: ConfIa, mensajes: Mensaje[], maxTokens = 700) {
  const inicio = Date.now();
  const cuerpo: Record<string, unknown> = {
    model: cf.modelo, messages: mensajes, temperature: 0.4, max_completion_tokens: maxTokens,
    response_format: { type: 'json_object' },
  };
  // Los gpt-oss razonan antes de responder: con poco razonamiento contestan en ~1 s
  if (cf.modelo.startsWith('openai/gpt-oss')) Object.assign(cuerpo, { reasoning_effort: 'low', include_reasoning: false });
  const r = await fetch(`${GROQ}/chat/completions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${cf.clave}`, 'content-type': 'application/json' },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`Groq respondió ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = (await r.json()) as { choices?: { message?: { content?: string } }[]; usage?: { total_tokens?: number } };
  const texto = j.choices?.[0]?.message?.content ?? '';
  let datos: Record<string, unknown> = {};
  try {
    datos = JSON.parse(texto) as Record<string, unknown>;
  } catch {
    const m = texto.match(/\{[\s\S]*\}/);
    if (m) datos = JSON.parse(m[0]) as Record<string, unknown>;
    else datos = { respuesta: texto };
  }
  return { datos, tokens: j.usage?.total_tokens ?? null, ms: Date.now() - inicio };
}

/** Nota de voz → texto (Whisper en Groq) */
export async function transcribir(cf: ConfIa, audio: Blob, archivo: string, idioma: string) {
  const f = new FormData();
  f.set('file', audio, archivo);
  f.set('model', MODELO_VOZ);
  f.set('language', idioma === 'pt' ? 'pt' : 'es');
  f.set('temperature', '0');
  f.set('response_format', 'json');
  // Palabras del campo para que las escriba bien
  f.set('prompt', idioma === 'pt'
    ? 'Previsão do tempo, chuva, milímetros, lavoura, soja, milho, pulverizar, radar, IAGRO.'
    : 'Pronóstico, lluvia, milímetros, lote, soya, maíz, fumigar, radar, IAGRO, Santa Cruz.');
  const r = await fetch(`${GROQ}/audio/transcriptions`, {
    method: 'POST', headers: { authorization: `Bearer ${cf.clave}` }, body: f, signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`Groq (voz) respondió ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = (await r.json()) as { text?: string };
  return (j.text ?? '').trim();
}

// ---------- Contexto para la IA ----------

const fmtMm = (mm: number) => (mm >= 1 ? String(Math.round(mm)) : mm.toFixed(1));

/** Los días del pronóstico en líneas cortas (los datos reales que la IA debe usar) */
function textoPronostico(dias: DiaPronostico[]) {
  return dias.slice(0, 7).map((d, i) => {
    const nombre = i === 0 ? `HOY ${d.parcial ? `(${d.parcial})` : ''}` : i === 1 ? 'MAÑANA' : d.nombre.toUpperCase();
    const lluvia = d.mm >= 1
      ? `lluvia ${fmtMm(d.mm)} mm${d.prob ? ` (${d.prob}%)` : ''}${d.inicio ? ` desde las ${d.inicio}` : ''}${d.tramo ? `, más fuerte en la ${d.tramo}` : ''}${d.acuerdo && d.acuerdo.total > 1 ? `, ${d.acuerdo.llueve} de ${d.acuerdo.total} modelos` : ''}`
      : d.mm > 0 ? `apenas gotas (${fmtMm(d.mm)} mm)` : 'sin lluvia';
    return `- ${nombre} ${d.ddmm}: ${d.min ?? '?'}° a ${d.max ?? '?'}°, ${lluvia}, viento ${d.viento} km/h ${d.dir}${d.rafaga ? ` (ráfagas ${d.rafaga})` : ''}`;
  }).join('\n');
}

function horaBolivia() {
  return new Date().toLocaleString('es-BO', {
    timeZone: 'America/La_Paz', weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
}

type PlanIa = { nombre: string; precio: string; dias: number; por_mes?: number | null; destacado?: boolean };
type Perfil = { cultivo: string | null; siembra: string | null };

export type EntradaAgente = {
  telefono: string;
  texto: string;
  voz?: boolean;
  nombre?: string;
  pais: PaisWa;
  lugar: string | null;          // nombre del lugar del pronóstico (su lote, un pueblo…)
  conLote: boolean;              // hay ubicación (su lote o un lugar): si no, no hay pronóstico que dar
  dias: DiaPronostico[];
  plan?: { estado?: string; tipo?: string; dias_restantes?: number | null } | null;
  planes?: PlanIa[];
};

export type SalidaAgente =
  | { ok: true; texto: string; botones: BotonIa[]; asesor: boolean; lugar: Lugar | null; ms: number }
  | { ok: false; motivo: string };

function instrucciones(e: EntradaAgente, extra: string) {
  const pt = e.pais.idioma === 'pt';
  return [
    'Eres el asistente de IAGRO por WhatsApp. IAGRO es una empresa agrotecnológica de Santa Cruz, Bolivia: pluviómetros digitales en tiempo real, pronóstico del tiempo para el punto exacto del lote (promedio de varios modelos), radar de lluvia, alertas y una app Android. Usa inteligencia artificial en todo para ayudar a productores agrícolas.',
    pt
      ? 'IDIOMA: responde SIEMPRE en portugués de Brasil, natural y simple (trata al cliente de "você"). El cliente es de Brasil.'
      : `IDIOMA: responde SIEMPRE en español${e.pais.codigo === 'AR' ? ' (el cliente es de Argentina: puedes usar "vos")' : ' de Bolivia, tuteando'}, claro y sin tecnicismos.`,
    'REGLAS:',
    '- Usa SOLO los datos de pronóstico que te doy. NUNCA inventes lluvias, temperaturas, horas ni milímetros. Si no tienes pronóstico, dilo y pide la ubicación del lote (botón "ubicacion").',
    '- Mensajes cortos para WhatsApp: máximo 600 caracteres, 1 a 4 frases o una lista corta. Negrita con *asteriscos* (uno a cada lado). Pocos emojis (🌧️ ☀️ 💨 🌱 📍).',
    '- Consejos prácticos y prudentes: fumigar con viento menor a 15 km/h, sin lluvia en las siguientes 4 a 6 horas y temprano o al atardecer; sembrar con humedad en el suelo; cosechar con días secos. Para dosis de productos, plagas o enfermedades, recomienda consultar a su agrónomo.',
    '- Precios y pagos: menciona solo los planes que te doy, con su precio exacto. Para pagar o ver el QR, dile que toque *Ver planes* y agrega "planes" a los botones. No inventes descuentos ni promociones.',
    '- Si pide hablar con una persona, tiene un reclamo o un problema que no puedes resolver: "asesor": true y dile que un asesor le escribe.',
    '- Si pregunta por el clima de OTRO lugar con nombre (pueblo, ciudad, zona) distinto del que tienes: pon ese nombre en "lugar" y deja "respuesta" vacía (el sistema te dará su pronóstico).',
    '- Si menciona su cultivo o la fecha de siembra, guárdalos en "cultivo" (una palabra, ej. soya) y "siembra" (AAAA-MM-DD).',
    '- No hables de política, religión ni temas ajenos al campo, el clima y IAGRO: vuelve amablemente al tema.',
    '- No digas que eres un modelo de lenguaje ni menciones a Groq, OpenAI o "el sistema". Eres "el asistente de IAGRO".',
    extra ? `INDICACIONES DEL DUEÑO DE IAGRO:\n${extra}` : '',
    'Responde SOLO con un JSON así:',
    '{"respuesta": "texto para WhatsApp", "botones": ["semana"], "asesor": false, "lugar": null, "cultivo": null, "siembra": null}',
    `"botones": hasta 3 de ${BOTONES_IA.map((b) => `"${b}"`).join(', ')} (semana = pronóstico de 7 días, manana = el de mañana, radar = radar de lluvia, planes = precios y QR, ubicacion = enviar la ubicación del lote).`,
  ].filter(Boolean).join('\n');
}

function contexto(e: EntradaAgente, perfil: Perfil | null, dias: DiaPronostico[], lugar: string | null, conLote: boolean) {
  const cultivo = perfil?.cultivo ? CULTIVOS.find((c) => c.id === perfil.cultivo || c.nombre.toLowerCase().startsWith(perfil.cultivo!.toLowerCase())) : null;
  const partes = [
    `AHORA en Bolivia: ${horaBolivia()}.`,
    `CLIENTE: ${e.nombre || 'sin nombre'} · país ${e.pais.nombre} · plan: ${e.plan?.estado ?? 'sin registro'}${e.plan?.dias_restantes != null ? ` (${e.plan.dias_restantes} días restantes)` : ''}.`,
    perfil?.cultivo ? `CULTIVO DEL CLIENTE: ${perfil.cultivo}${perfil.siembra ? `, sembrado el ${perfil.siembra}` : ''}.` : '',
    cultivo ? `ETAPAS DE ${cultivo.nombre.toUpperCase()} (días desde la siembra): ${cultivo.etapas.map((x) => `${x.nombre} desde el día ${x.desde}: ${x.clima}`).join(' | ')}` : '',
    conLote && dias.length
      ? `PRONÓSTICO DE ${lugar ? lugar.toUpperCase() : 'SU LOTE'} (datos reales, úsalos tal cual):\n${textoPronostico(dias)}`
      : 'PRONÓSTICO: el cliente todavía no envió la ubicación de su lote. No des datos del clima: pídele la ubicación (botón "ubicacion").',
    e.planes?.length
      ? `PLANES (${e.pais.nombre}): ${e.planes.map((p) => `${p.nombre} ${p.precio} por ${p.dias} días${p.por_mes ? ` (${p.por_mes}/mes)` : ''}${p.destacado ? ' [recomendado]' : ''}`).join('; ')}.`
      : '',
  ];
  return partes.filter(Boolean).join('\n');
}

async function historial(tel: string): Promise<Mensaje[]> {
  const filas = await query<{ rol: string; texto: string }>(sql`
    SELECT rol, texto FROM (
      SELECT rol, texto, creado_el FROM bot_clima.wa_ia_mensajes
       WHERE telefono = ${tel} AND error IS NULL AND creado_el > now() - interval '48 hours'
       ORDER BY creado_el DESC LIMIT 10) x
    ORDER BY creado_el`).catch(() => []);
  return filas.map((f) => ({ role: f.rol === 'asistente' ? 'assistant' : 'user', content: f.texto }));
}

async function usadosHoy(tel: string) {
  const [r] = await query<{ n: number }>(sql`
    SELECT count(*)::int AS n FROM bot_clima.wa_ia_mensajes
     WHERE telefono = ${tel} AND rol = 'usuario' AND error IS NULL
       AND creado_el >= (bot_clima.hoy()::timestamp AT TIME ZONE 'America/La_Paz')`).catch(() => []);
  return r?.n ?? 0;
}

async function guardar(tel: string, rol: 'usuario' | 'asistente', texto: string, extra: { voz?: boolean; idioma?: string; modelo?: string; tokens?: number | null; ms?: number; error?: string | null }) {
  await query(sql`
    INSERT INTO bot_clima.wa_ia_mensajes (telefono, rol, texto, voz, idioma, modelo, tokens, ms, error)
    VALUES (${tel}, ${rol}, ${texto.slice(0, 4000)}, ${extra.voz ?? false}, ${extra.idioma ?? null}, ${extra.modelo ?? null},
            ${extra.tokens ?? null}, ${extra.ms ?? null}, ${extra.error ?? null})`).catch((e) => console.error('[ia] guardar', (e as Error).message));
}

const limpiarBotones = (v: unknown): BotonIa[] =>
  (Array.isArray(v) ? v : []).map((x) => String(x).toLowerCase().trim()).filter((x): x is BotonIa => (BOTONES_IA as readonly string[]).includes(x)).slice(0, 3);

/** Respuesta del agente para un mensaje */
export async function responderConIa(e: EntradaAgente): Promise<SalidaAgente> {
  const cf = await confIa();
  if (!cf.activa) return { ok: false, motivo: 'apagada' };
  if (!cf.clave) return { ok: false, motivo: 'sin_clave' };
  const tel = e.telefono.replace(/\D/g, '');
  const texto = e.texto.trim().slice(0, 1500);
  if (!texto) return { ok: false, motivo: 'vacio' };
  if (cf.limite > 0 && (await usadosHoy(tel)) >= cf.limite) return { ok: false, motivo: 'limite' };

  const [mem, [perfil]] = await Promise.all([
    historial(tel),
    query<Perfil>(sql`SELECT cultivo, siembra::text FROM bot_clima.wa_perfil_ia WHERE telefono = ${tel}`).catch(() => [] as Perfil[]),
  ]);
  const idioma = e.pais.idioma;
  const sistema = instrucciones(e, cf.instrucciones);
  const pregunta = (e.voz ? '[nota de voz] ' : '') + texto;
  const armar = (ctx: string, extra?: string): Mensaje[] => [
    { role: 'system', content: sistema },
    { role: 'system', content: ctx },
    ...mem,
    { role: 'user', content: pregunta },
    ...(extra ? [{ role: 'system' as const, content: extra }] : []),
  ];

  try {
    let r = await chatGroq(cf, armar(contexto(e, perfil ?? null, e.dias, e.lugar, e.conLote)));
    let ms = r.ms;
    let tokens = r.tokens ?? 0;
    let lugar: Lugar | null = null;
    let respuesta = String(r.datos.respuesta ?? '').trim();

    // Pregunta por otro lugar: se busca, se trae su pronóstico y la IA responde con esos datos
    const pedido = String(r.datos.lugar ?? '').trim();
    if (pedido && pedido.length >= 3 && pedido.toLowerCase() !== (e.lugar ?? '').toLowerCase()) {
      const l = await buscarLugar(pedido, e.pais.codigo, idioma);
      let sinDatos = false;
      if (l) {
        const p = await Promise.race([
          pronosticoWa(l.lat, l.lon),
          new Promise<null>((ok) => setTimeout(() => ok(null), 25_000)),
        ]).catch(() => null);
        if (p?.dias.length) {
          lugar = l;
          const r2 = await chatGroq(cf, armar(contexto(e, perfil ?? null, p.dias, l.nombre, true),
            `Ya tienes el pronóstico de ${l.nombre}. Responde la pregunta con esos datos y deja "lugar" en null.`));
          ms += r2.ms;
          tokens += r2.tokens ?? 0;
          r = r2;
          respuesta = String(r2.datos.respuesta ?? '').trim();
        } else sinDatos = true;
      }
      if (!lugar && sinDatos) {
        respuesta = t(idioma,
          `⚠️ No pude traer el pronóstico de *${l!.nombre}* en este momento. Intenta de nuevo en unos minutos.`,
          `⚠️ Não consegui trazer a previsão de *${l!.nombre}* agora. Tente de novo em alguns minutos.`);
        r.datos.botones = ['semana', 'radar'];
      } else if (!lugar) {
        respuesta = t(idioma,
          `😕 No encontré «${pedido.slice(0, 40)}». Escribe el nombre del pueblo más cercano o envíame la ubicación con 📎.`,
          `😕 Não encontrei «${pedido.slice(0, 40)}». Escreva o nome da cidade mais próxima ou me envie a localização pelo 📎.`);
        r.datos.botones = ['ubicacion'];
      }
    }
    if (!respuesta) throw new Error('La IA no devolvió texto');

    const botones = limpiarBotones(r.datos.botones);
    const salida: SalidaAgente = {
      ok: true,
      texto: respuesta.slice(0, 1000),
      botones: lugar ? (['guardar_lugar', ...botones.filter((b) => b !== 'ubicacion')].slice(0, 3) as BotonIa[]) : botones,
      asesor: r.datos.asesor === true,
      lugar,
      ms,
    };

    // Memoria: la conversación y el cultivo
    await guardar(tel, 'usuario', pregunta, { voz: e.voz, idioma });
    await guardar(tel, 'asistente', salida.texto, { idioma, modelo: cf.modelo, tokens, ms });
    const cultivo = String(r.datos.cultivo ?? '').trim().toLowerCase().slice(0, 40);
    const siembra = /^\d{4}-\d{2}-\d{2}$/.test(String(r.datos.siembra ?? '')) ? String(r.datos.siembra) : null;
    if (cultivo || siembra) {
      await query(sql`
        INSERT INTO bot_clima.wa_perfil_ia (telefono, cultivo, siembra) VALUES (${tel}, ${cultivo || null}, ${siembra}::date)
        ON CONFLICT (telefono) DO UPDATE SET cultivo = coalesce(EXCLUDED.cultivo, bot_clima.wa_perfil_ia.cultivo),
          siembra = coalesce(EXCLUDED.siembra, bot_clima.wa_perfil_ia.siembra), actualizado_el = now()`).catch(() => {});
    }
    return salida;
  } catch (err) {
    const msg = (err as Error).message;
    console.error('[ia] agente', msg);
    await guardar(tel, 'usuario', pregunta, { voz: e.voz, idioma, modelo: cf.modelo, error: msg.slice(0, 300) });
    return { ok: false, motivo: 'error' };
  }
}
