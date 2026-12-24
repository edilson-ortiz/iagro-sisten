import { query, sql } from '@/lib/db';

/**
 * Imagen del encabezado de una plantilla creada en el panel. Es pública: la descargan
 * Chatwoot y Meta al enviar cada mensaje de una difusión (no tiene datos de clientes).
 */
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ nombre: string; idioma: string }> }) {
  const { nombre, idioma } = await params;
  if (!/^[a-z0-9_]{1,512}$/.test(nombre) || !/^[a-zA-Z_]{2,15}$/.test(idioma)) return new Response('No encontrada', { status: 404 });
  const [f] = await query<{ imagen: Buffer; tipo: string }>(sql`
    SELECT imagen, tipo FROM bot_clima.wa_plantilla_imagenes WHERE nombre = ${nombre} AND idioma = ${idioma}`);
  if (!f) return new Response('No encontrada', { status: 404 });
  return new Response(new Uint8Array(f.imagen), {
    headers: { 'content-type': f.tipo, 'cache-control': 'public, max-age=300' },
  });
}
