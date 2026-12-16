import { NextResponse } from 'next/server';
import { tokenWaValido } from '@/lib/pronostico-wa';
import { ubicacionDeTexto } from '@/lib/ubicacion-enlace';

/**
 * Ubicación escrita o pegada en un mensaje de WhatsApp (flujo n8n "IAGRO · Bot WhatsApp").
 *   POST /panel/api/whatsapp/ubicacion  { texto, lugar? }   (header x-token: wa_api_token)
 * → { lat, lon, enlace, lugar }
 *   · lat/lon null si no hay; enlace = traía un enlace de mapa que no se pudo leer.
 *   · lugar: nombre de un lugar de Bolivia ("lluvia para Montero"). Si el texto no trae coordenadas, se busca
 *     ese nombre (Open-Meteo, solo Bolivia, primero Santa Cruz) y lugar = el nombre encontrado (o null).
 */
export const dynamic = 'force-dynamic';

type Resultado = { name?: string; latitude?: number; longitude?: number; admin1?: string; population?: number };

async function buscarLugar(nombre: string) {
  const q = nombre.trim().slice(0, 60);
  if (q.length < 3) return null;
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=es&format=json&countryCode=BO`,
      { signal: AbortSignal.timeout(10_000) });
    const j = (await r.json()) as { results?: Resultado[] };
    const lista = (j.results ?? []).filter((x) => x.latitude != null && x.longitude != null);
    // Los clientes son de Santa Cruz: primero un lugar de ese departamento
    const x = lista.find((l) => /santa cruz/i.test(l.admin1 ?? '')) ?? lista[0];
    return x ? { lat: x.latitude!, lon: x.longitude!, nombre: `${x.name}${x.admin1 && !/santa cruz/i.test(x.admin1) ? `, ${x.admin1}` : ''}` } : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  if (!(await tokenWaValido(req.headers.get('x-token')))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  let texto = '';
  let lugar = '';
  try {
    const b = (await req.json()) as { texto?: unknown; lugar?: unknown };
    texto = String(b.texto ?? '').slice(0, 4000);
    lugar = String(b.lugar ?? '').slice(0, 80);
  } catch { /* vacío */ }
  const r = await ubicacionDeTexto(texto);
  if (!r.ubicacion && !r.enlace && lugar) {
    const l = await buscarLugar(lugar);
    return NextResponse.json({ lat: l?.lat ?? null, lon: l?.lon ?? null, enlace: false, lugar: l?.nombre ?? null, buscado: lugar });
  }
  return NextResponse.json({ lat: r.ubicacion?.lat ?? null, lon: r.ubicacion?.lon ?? null, enlace: r.enlace, lugar: null });
}
