import { query, sql } from '@/lib/db';

/**
 * GET /alertas/wa/abrir?t=texto&p=w|b — pantalla verde (botonera de WhatsApp) al tocar una notificación.
 * Chrome en Android solo abre otra app si la persona toca algo en la página (el toque en la notificación no
 * cuenta). Por eso es una botonera: arriba el botón grande con el texto de la notificación y debajo otras
 * opciones (configuración notif_botonera). Cada botón abre WhatsApp personal (com.whatsapp) con su texto
 * escrito; si no lo tiene, Chrome sigue solo a ?p=b (WhatsApp Business) y si tampoco, a wa.me. Nunca pregunta cuál.
 * NO intenta abrirlo solo al cargar: sin un toque en la página, Chrome pregunta "¿Quieres continuar a WhatsApp?".
 */
export const dynamic = 'force-dynamic';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const igual = (a: string) => a.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/gi, '').toLowerCase();

const PREDETERMINADA = '🌦️ Ver pronóstico | Ver pronóstico\n🌧️ Ver radar | Ver radar\n📅 Mañana | Mañana\n⏰ ¿A qué hora llueve? | ¿A qué hora llueve?';

/** "Lo que dice el botón | lo que se escribe" por línea (sin "|", el botón escribe lo mismo que dice) */
function opciones(lista: string) {
  return lista.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 6).map((l) => {
    const [etiqueta, texto] = l.split('|').map((x) => x.trim());
    return { etiqueta: etiqueta || texto, texto: (texto || etiqueta).slice(0, 300) };
  }).filter((o) => o.etiqueta && o.texto);
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const texto = (u.searchParams.get('t') ?? '').slice(0, 300);
  const business = u.searchParams.get('p') === 'b';
  const [c] = await query<{ numero: string; sitio: string; botonera: string }>(sql`
    SELECT bot_clima.cfg_texto('whatsapp_numero', '59176783965') AS numero,
           bot_clima.cfg_texto('sitio_url', '') AS sitio,
           bot_clima.cfg_texto('notif_botonera', ${PREDETERMINADA}) AS botonera`).catch(() => []);
  const numero = (c?.numero ?? '59176783965').replace(/\D/g, '');
  const sitio = (c?.sitio || u.origin).replace(/\/+$/, '');

  /** Enlace que abre WhatsApp personal con el texto; si no está, Business; si tampoco, wa.me */
  const enlace = (msg: string) => {
    const t = encodeURIComponent(msg);
    const wame = `https://wa.me/${numero}${msg ? `?text=${t}` : ''}`;
    const base = `intent://send/?phone=${numero}&text=${t}#Intent;scheme=whatsapp;package=${business ? 'com.whatsapp.w4b' : 'com.whatsapp'}`;
    const siguiente = business ? wame : `${sitio}/alertas/wa/abrir?t=${t}&p=b`;
    return `${base};S.browser_fallback_url=${encodeURIComponent(siguiente)};end`;
  };

  // El botón grande es el de la notificación; las demás opciones van debajo, sin repetirlo
  const lista = opciones(c?.botonera || PREDETERMINADA);
  const principal = texto
    ? { etiqueta: lista.find((o) => igual(o.texto) === igual(texto))?.etiqueta ?? texto, texto }
    : lista[0] ?? { etiqueta: 'Abrir WhatsApp', texto: '' };
  const otras = lista.filter((o) => igual(o.texto) !== igual(principal.texto));

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><meta name="theme-color" content="#25d366">
<meta name="robots" content="noindex"><title>WhatsApp · IAGRO</title>
<style>
*{box-sizing:border-box}html,body{margin:0;min-height:100%}
body{background:#25d366;color:#fff;font-family:system-ui,sans-serif;-webkit-tap-highlight-color:transparent;
  min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:28px 20px;text-align:center}
.ic{width:96px;height:96px;border-radius:50%;background:#fff;display:grid;place-items:center}
h1{font-size:24px;margin:0}p{font-size:16px;opacity:.92;margin:0;max-width:340px;line-height:1.4}
nav{display:grid;gap:12px;width:100%;max-width:380px;margin-top:6px}
a{display:flex;align-items:center;justify-content:center;min-height:58px;padding:14px 18px;border-radius:16px;
  text-decoration:none;font-size:18px;font-weight:600;color:#fff;background:rgba(255,255,255,.16);border:2px solid rgba(255,255,255,.55)}
a.uno{min-height:76px;font-size:22px;font-weight:800;color:#128c4a;background:#fff;border:0;box-shadow:0 8px 24px rgba(0,0,0,.16);animation:l 1.6s ease-in-out infinite}
a:active{transform:scale(.97)}
@keyframes l{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
</style></head>
<body>
<div class="ic"><svg width="58" height="58" viewBox="0 0 24 24"><path fill="#25d366" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg></div>
<h1>IAGRO en WhatsApp</h1>
<p>Toca una opción: se abre WhatsApp con el mensaje escrito. Solo toca Enviar.</p>
<nav>
<a class="uno" href="${esc(enlace(principal.texto))}">${esc(principal.etiqueta)}</a>
${otras.map((o) => `<a href="${esc(enlace(o.texto))}">${esc(o.etiqueta)}</a>`).join('\n')}
</nav>
</body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
