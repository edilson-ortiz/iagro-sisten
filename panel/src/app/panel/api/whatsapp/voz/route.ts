import { NextResponse } from 'next/server';
import { tokenWaValido } from '@/lib/pronostico-wa';
import { confIa, transcribir } from '@/lib/agente-ia';
import { paisDe } from '@/lib/pais-wa';

/**
 * Nota de voz del bot de WhatsApp → texto (Whisper en Groq). Lo llama n8n (nodo "Transcribir voz (panel)").
 *   POST /panel/api/whatsapp/voz  { url, telefono }   (header x-token: wa_api_token)
 * → { ok: true, texto } | { ok: false, motivo }
 * url: el adjunto de audio que da Chatwoot (data_url). Máx. 15 MB.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX = 15 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await tokenWaValido(req.headers.get('x-token')))) {
    return NextResponse.json({ ok: false, motivo: 'no_autorizado' }, { status: 401 });
  }
  let url = '';
  let telefono = '';
  try {
    const b = (await req.json()) as { url?: unknown; telefono?: unknown };
    url = String(b.url ?? '');
    telefono = String(b.telefono ?? '').replace(/\D/g, '');
  } catch { /* vacío */ }
  if (!/^https?:\/\//i.test(url)) return NextResponse.json({ ok: false, motivo: 'url' }, { status: 400 });

  const cf = await confIa();
  if (!cf.voz) return NextResponse.json({ ok: false, motivo: 'apagada' });
  if (!cf.clave) return NextResponse.json({ ok: false, motivo: 'sin_clave' });
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20_000) });
    if (!r.ok) throw new Error(`No se pudo bajar el audio (${r.status})`);
    const largo = Number(r.headers.get('content-length') ?? 0);
    if (largo > MAX) return NextResponse.json({ ok: false, motivo: 'muy_largo' });
    const datos = await r.arrayBuffer();
    if (datos.byteLength > MAX) return NextResponse.json({ ok: false, motivo: 'muy_largo' });
    const tipo = (r.headers.get('content-type') ?? 'audio/ogg').split(';')[0];
    const ext = tipo.includes('mpeg') ? 'mp3' : tipo.includes('mp4') || tipo.includes('m4a') ? 'm4a' : tipo.includes('wav') ? 'wav' : tipo.includes('webm') ? 'webm' : 'ogg';
    const pais = await paisDe(telefono);
    const texto = await transcribir(cf, new Blob([datos], { type: tipo }), `voz.${ext}`, pais.idioma);
    return NextResponse.json(texto ? { ok: true, texto: texto.slice(0, 1500) } : { ok: false, motivo: 'sin_texto' });
  } catch (err) {
    console.error('[ia] voz', (err as Error).message);
    return NextResponse.json({ ok: false, motivo: 'error' });
  }
}
