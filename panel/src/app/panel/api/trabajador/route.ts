import { NextResponse } from 'next/server';
import { cicloDifusiones } from '@/lib/campanas/trabajador';
import { revisarPedidos } from '@/lib/cobro-wa';
import { invitarPendientes, revisarAlertas, seguimientoToques } from '@/lib/notificaciones';
import { recordatoriosPlan } from '@/lib/recordatorios-plan';

/**
 * Lo llama el propio panel cada 15 s (src/instrumentation.ts) con un token que solo existe en este proceso.
 * Envía las difusiones pendientes y actualiza sus estados; una vez por minuto, recuerda o libera los pedidos
 * de pago sin pagar del bot de WhatsApp, invita a activar las alertas y envía las alertas push.
 */
let corriendo = false;
let ultimaRevisionPedidos = 0;

async function pedidosCadaMinuto() {
  if (Date.now() - ultimaRevisionPedidos < 60_000) return;
  ultimaRevisionPedidos = Date.now();
  try { await revisarPedidos(); } catch (err) { console.error('[cobro] revisar pedidos', (err as Error).message); }
  // Notificaciones: invitación a los N minutos de consultar y alertas a la hora de cada turno (corren aparte)
  try { await invitarPendientes(); } catch (err) { console.error('[notificaciones] invitaciones', (err as Error).message); }
  try { await revisarAlertas(); } catch (err) { console.error('[notificaciones] alertas', (err as Error).message); }
  try { await seguimientoToques(); } catch (err) { console.error('[notificaciones] seguimiento', (err as Error).message); }
  // Recordatorio de renovación (7, 3 y 1 días antes), una vez al día desde las 8:00
  try { await recordatoriosPlan(); } catch (err) { console.error('[cobro] recordatorios', (err as Error).message); }
}

export async function POST(req: Request) {
  const token = process.env.TRABAJADOR_TOKEN;
  if (!token || req.headers.get('x-trabajador') !== token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (corriendo) return NextResponse.json({ ocupado: true });
  corriendo = true;
  try {
    await pedidosCadaMinuto();
    return NextResponse.json(await cicloDifusiones() ?? { ocupado: true });
  } catch (err) {
    console.error('[difusiones] ciclo', (err as Error).message);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  } finally {
    corriendo = false;
  }
}
