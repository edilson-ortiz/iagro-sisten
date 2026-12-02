import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { obtenerSesion } from '@/lib/auth';
import { query, registrarLog, sql } from '@/lib/db';

/**
 * QR de pago de un plan (Configuración → Planes): POST multipart con el campo "qr" (PNG o JPG).
 * Va por una ruta propia y no por una acción de servidor: esas rechazan los archivos grandes antes de llegar
 * al código ("An unexpected response was received from the server"). El navegador ya lo manda achicado.
 */
export const dynamic = 'force-dynamic';

const MAX = 3 * 1024 * 1024;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const sesion = await obtenerSesion();
  if (!sesion) return NextResponse.json({ ok: false, error: 'Tu sesión venció: vuelve a entrar al panel.' }, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ ok: false, error: 'Plan inválido.' }, { status: 400 });

  let archivo: FormDataEntryValue | null;
  try { archivo = (await req.formData()).get('qr'); } catch { return NextResponse.json({ ok: false, error: 'No llegó la imagen.' }, { status: 400 }); }
  if (!(archivo instanceof File) || !archivo.size) return NextResponse.json({ ok: false, error: 'Elige la imagen del QR.' }, { status: 400 });
  // WhatsApp manda como imagen solo JPG o PNG (un WebP llegaría como sticker)
  const tipo = archivo.type === 'image/jpg' ? 'image/jpeg' : archivo.type;
  if (tipo !== 'image/png' && tipo !== 'image/jpeg') return NextResponse.json({ ok: false, error: 'El QR tiene que ser una imagen PNG o JPG.' }, { status: 400 });
  if (archivo.size > MAX) return NextResponse.json({ ok: false, error: 'La imagen es muy grande (máximo 3 MB).' }, { status: 400 });

  try {
    const datos = Buffer.from(await archivo.arrayBuffer());
    await query(sql`UPDATE bot_clima.planes SET qr = ${datos}, qr_tipo = ${tipo} WHERE id = ${id}`);
    await registrarLog('info', 'panel:planes', 'QR de pago cargado', { id, kb: Math.round(datos.length / 1024), admin: sesion.usuario });
    revalidatePath('/panel/configuracion');
    return NextResponse.json({ ok: true, mensaje: 'QR guardado. El bot lo enviará al elegir este plan.' });
  } catch (err) {
    console.error('[planes] QR', (err as Error).message);
    return NextResponse.json({ ok: false, error: `No se pudo guardar el QR: ${(err as Error).message}` }, { status: 500 });
  }
}
