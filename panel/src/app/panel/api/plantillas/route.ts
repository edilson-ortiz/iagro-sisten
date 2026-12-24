import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { obtenerSesion } from '@/lib/auth';
import { query, registrarLog, sql } from '@/lib/db';
import { confMeta, crearPlantillaMeta, faltaConf, subirEjemplo } from '@/lib/meta-wa';
import { componentesMeta, esquemaPlantilla } from '@/lib/plantillas-form';
import { confChatwoot } from '@/lib/chatwoot';
import { inboxesWhatsApp, sincronizarPlantillas } from '@/lib/campanas/chatwoot';

/**
 * Crea una plantilla en Meta (panel → Plantillas → Nueva). POST multipart:
 * "datos" (JSON del formulario) y "imagen" (JPG o PNG, si el encabezado es imagen).
 * Va por una ruta y no por una acción de servidor por el tamaño de la imagen.
 */
export const dynamic = 'force-dynamic';

const MAX = 5 * 1024 * 1024;
const mal = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  const sesion = await obtenerSesion();
  if (!sesion) return mal('Tu sesión venció: vuelve a entrar al panel.', 401);

  let form: FormData;
  try { form = await req.formData(); } catch { return mal('No llegaron los datos.'); }
  let entrada: unknown;
  try { entrada = JSON.parse(String(form.get('datos') ?? '')); } catch { return mal('Datos inválidos.'); }
  const d = esquemaPlantilla.safeParse(entrada);
  if (!d.success) return mal(d.error.issues[0]?.message ?? 'Datos inválidos');
  const p = d.data;

  let imagen: { datos: Buffer; tipo: string } | null = null;
  if (p.encabezado === 'imagen') {
    const archivo = form.get('imagen');
    if (!(archivo instanceof File) || !archivo.size) return mal('Elige la imagen del encabezado.');
    const tipo = archivo.type === 'image/jpg' ? 'image/jpeg' : archivo.type;
    if (tipo !== 'image/png' && tipo !== 'image/jpeg') return mal('La imagen tiene que ser JPG o PNG.');
    if (archivo.size > MAX) return mal('La imagen es muy grande (máximo 5 MB).');
    imagen = { datos: Buffer.from(await archivo.arrayBuffer()), tipo };
  }

  const c = await confMeta();
  const falta = faltaConf(c);
  if (falta) return mal(falta);

  try {
    const handle = imagen ? await subirEjemplo(c, imagen.datos, imagen.tipo, `${p.nombre}.${imagen.tipo === 'image/png' ? 'png' : 'jpg'}`) : undefined;
    const r = await crearPlantillaMeta(c, { name: p.nombre, language: p.idioma, category: p.categoria, components: componentesMeta(p, handle) });
    if (imagen) {
      await query(sql`
        INSERT INTO bot_clima.wa_plantilla_imagenes (nombre, idioma, imagen, tipo) VALUES (${p.nombre}, ${p.idioma}, ${imagen.datos}, ${imagen.tipo})
        ON CONFLICT (nombre, idioma) DO UPDATE SET imagen = EXCLUDED.imagen, tipo = EXCLUDED.tipo, actualizado_el = now()`);
    }
    await registrarLog('info', 'panel:plantillas', `Plantilla creada: ${p.nombre}`, {
      id: r.id, estado: r.status, categoria: r.category, idioma: p.idioma, admin: sesion.usuario,
    });
    // Que Difusiones la vea apenas Meta la apruebe (Chatwoot copia las plantillas de Meta)
    const cw = await confChatwoot();
    if (!('error' in cw)) await inboxesWhatsApp(cw).then((ids) => sincronizarPlantillas(cw, ids)).catch(() => undefined);
    revalidatePath('/panel/plantillas');
    const estado = r.status === 'APPROVED' ? 'ya está aprobada' : r.status === 'REJECTED' ? 'fue rechazada por Meta' : 'quedó en revisión de Meta';
    const cambio = r.category && r.category !== p.categoria ? ` Meta la pasó a la categoría ${r.category === 'MARKETING' ? 'Marketing' : r.category}.` : '';
    return NextResponse.json({ ok: true, mensaje: `La plantilla «${p.nombre}» ${estado}.${cambio}`, estado: r.status });
  } catch (err) {
    return mal(`Meta no aceptó la plantilla: ${(err as Error).message}`);
  }
}
