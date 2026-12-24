import { NextResponse } from 'next/server';
import { tokenWaValido, type DiaPronostico } from '@/lib/pronostico-wa';
import { responderConIa } from '@/lib/agente-ia';
import { BOLIVIA, type PaisWa } from '@/lib/pais-wa';

/**
 * Agente con IA del bot de WhatsApp (flujo n8n "IAGRO · Bot WhatsApp", nodo "Agente IA (panel)").
 *   POST /panel/api/whatsapp/agente   (header x-token: wa_api_token)
 *   { telefono, texto, voz?, nombre?, pais, lugar?, con_lote, dias, plan?, planes? }
 * → { ok: true, texto, botones, asesor, lugar } | { ok: false, motivo }
 * Con ok:false (IA apagada, sin clave, límite del día o error) el bot responde con sus reglas.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!(await tokenWaValido(req.headers.get('x-token')))) {
    return NextResponse.json({ ok: false, motivo: 'no_autorizado' }, { status: 401 });
  }
  let b: Record<string, unknown>;
  try {
    b = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, motivo: 'datos' }, { status: 400 });
  }
  const telefono = String(b.telefono ?? '').replace(/\D/g, '');
  if (telefono.length < 8) return NextResponse.json({ ok: false, motivo: 'telefono' }, { status: 400 });
  const pais = { ...BOLIVIA, ...((b.pais && typeof b.pais === 'object' ? b.pais : {}) as Partial<PaisWa>) };
  const r = await responderConIa({
    telefono,
    texto: String(b.texto ?? ''),
    voz: b.voz === true,
    nombre: String(b.nombre ?? '').slice(0, 60),
    pais,
    lugar: b.lugar ? String(b.lugar).slice(0, 60) : null,
    conLote: b.con_lote === true,
    dias: Array.isArray(b.dias) ? (b.dias as DiaPronostico[]).slice(0, 8) : [],
    plan: (b.plan && typeof b.plan === 'object' ? b.plan : null) as { estado?: string },
    planes: Array.isArray(b.planes) ? (b.planes as { nombre: string; precio: string; dias: number }[]).slice(0, 6) : [],
  });
  return NextResponse.json(r);
}
