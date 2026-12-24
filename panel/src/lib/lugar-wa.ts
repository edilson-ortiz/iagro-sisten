import 'server-only';

/**
 * Busca un lugar por nombre ("Montero", "Sorriso") en el país del cliente (Open-Meteo, gratis).
 * En Bolivia, primero los lugares de Santa Cruz (ahí están los clientes).
 */

type Resultado = { name?: string; latitude?: number; longitude?: number; admin1?: string; population?: number };
export type Lugar = { lat: number; lon: number; nombre: string };

export async function buscarLugar(nombre: string, pais = 'BO', idioma = 'es'): Promise<Lugar | null> {
  const q = nombre.trim().slice(0, 60);
  if (q.length < 3) return null;
  try {
    const r = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=${idioma === 'pt' ? 'pt' : 'es'}&format=json&countryCode=${encodeURIComponent(pais)}`,
      { signal: AbortSignal.timeout(10_000) },
    );
    const j = (await r.json()) as { results?: Resultado[] };
    const lista = (j.results ?? []).filter((x) => x.latitude != null && x.longitude != null);
    const preferido = pais === 'BO' ? lista.find((l) => /santa cruz/i.test(l.admin1 ?? '')) : null;
    const x = preferido ?? lista[0];
    if (!x) return null;
    const region = x.admin1 && !(pais === 'BO' && /santa cruz/i.test(x.admin1)) ? `, ${x.admin1}` : '';
    return { lat: x.latitude!, lon: x.longitude!, nombre: `${x.name}${region}` };
  } catch {
    return null;
  }
}
