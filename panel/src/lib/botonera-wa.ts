/**
 * Botones que abren el chat de IAGRO en WhatsApp con un mensaje ya escrito (pantalla verde y página del
 * pronóstico). Solo funcionan con un toque dentro de la página: Chrome no abre otra app sin él.
 */

export const BOTONERA_PREDETERMINADA =
  '🌦️ Ver pronóstico | Ver pronóstico\n🌧️ Ver radar | Ver radar\n📅 Mañana | Mañana\n⏰ ¿A qué hora llueve? | ¿A qué hora llueve?';

export type OpcionWa = { etiqueta: string; texto: string };

/** Compara textos sin tildes, emojis ni signos ("¿A qué hora llueve?" = "a que hora llueve") */
export const mismoTexto = (a: string, b: string) => {
  const n = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/gi, '').toLowerCase();
  return n(a) === n(b);
};

/** Configuración notif_botonera: "Lo que dice el botón | lo que se escribe" por línea (hasta 6) */
export function opcionesBotonera(lista: string | null | undefined): OpcionWa[] {
  return (lista || BOTONERA_PREDETERMINADA).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 6).map((l) => {
    const [etiqueta, texto] = l.split('|').map((x) => x.trim());
    return { etiqueta: etiqueta || texto, texto: (texto || etiqueta).slice(0, 300) };
  }).filter((o) => o.etiqueta && o.texto);
}

/**
 * Enlace que abre WhatsApp personal (com.whatsapp) con el texto; si no está, Chrome sigue solo a la pantalla
 * verde con ?p=b, que abre WhatsApp Business; y si tampoco, wa.me. Nunca pregunta cuál.
 */
export function enlaceWhatsapp(numero: string, sitio: string, texto: string, business = false) {
  const t = encodeURIComponent(texto);
  const wame = `https://wa.me/${numero}${texto ? `?text=${t}` : ''}`;
  const base = `intent://send/?phone=${numero}&text=${t}#Intent;scheme=whatsapp;package=${business ? 'com.whatsapp.w4b' : 'com.whatsapp'}`;
  const siguiente = business ? wame : `${sitio}/alertas/wa/abrir?t=${t}&p=b`;
  return `${base};S.browser_fallback_url=${encodeURIComponent(siguiente)};end`;
}
