import { NextResponse } from 'next/server';
import { tokenWaValido } from '@/lib/pronostico-wa';
import { ubicacionDeTexto } from '@/lib/ubicacion-enlace';
import { buscarLugar } from '@/lib/lugar-wa';
import { paisDe } from '@/lib/pais-wa';

/**
 * Ubicación escrita o pegada en un mensaje de WhatsApp (flujo n8n "IAGRO · Bot WhatsApp").
 *   POST /panel/api/whatsapp/ubicacion  { texto, lugar?, telefono? }   (header x-token: wa_api_token)
 * → { lat, lon, enlace, lugar }
 *   · lat/lon null si no hay; enlace = traía un enlace de mapa que no se pudo leer.
 *   · lugar: nombre de un lugar ("lluvia para Montero"). Si el texto no trae coordenadas, se busca ese nombre en el
 *     país del número (Open-Meteo; en Bolivia primero Santa Cruz) y lugar = el nombre encontrado (o null).
 */
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!(await tokenWaValido(req.headers.get('x-token')))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  let texto = '';
  let lugar = '';
  let telefono = '';
  try {
    const b = (await req.json()) as { texto?: unknown; lugar?: unknown; telefono?: unknown };
    texto = String(b.texto ?? '').slice(0, 4000);
    lugar = String(b.lugar ?? '').slice(0, 80);
    telefono = String(b.telefono ?? '').replace(/\D/g, '').slice(0, 20);
  } catch { /* vacío */ }
  const r = await ubicacionDeTexto(texto);
  if (!r.ubicacion && !r.enlace && lugar) {
    const pais = telefono ? await paisDe(telefono) : null;
    const l = await buscarLugar(lugar, pais?.codigo ?? 'BO', pais?.idioma ?? 'es');
    return NextResponse.json({ lat: l?.lat ?? null, lon: l?.lon ?? null, enlace: false, lugar: l?.nombre ?? null, buscado: lugar });
  }
  return NextResponse.json({ lat: r.ubicacion?.lat ?? null, lon: r.ubicacion?.lon ?? null, enlace: r.enlace, lugar: null });
}
