import { query, sql } from '@/lib/db';

/**
 * QR de pago de un plan (Configuración → Planes). Lo manda el bot de WhatsApp cuando el cliente elige el plan,
 * y lo muestra el panel. Es público: un QR de cobro no es un dato privado.
 */
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return new Response('Plan inválido', { status: 404 });
  const [p] = await query<{ qr: Buffer | null; qr_tipo: string | null }>(sql`SELECT qr, qr_tipo FROM bot_clima.planes WHERE id = ${Number(id)}`);
  if (!p?.qr) return new Response('Este plan no tiene QR', { status: 404 });
  return new Response(new Uint8Array(p.qr), {
    headers: { 'content-type': p.qr_tipo ?? 'image/png', 'content-length': String(p.qr.length), 'cache-control': 'public, max-age=300' },
  });
}
