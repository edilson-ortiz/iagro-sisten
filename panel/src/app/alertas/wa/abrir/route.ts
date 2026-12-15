import { query, sql } from '@/lib/db';

/**
 * GET /alertas/wa/abrir?t=texto&p=w|b — cuando Chrome no abrió WhatsApp solo.
 * Chrome en Android solo abre otra app si la persona toca algo en la página (el toque en la notificación no
 * cuenta). Por eso esta pantalla es entera un botón: un toque en cualquier parte abre WhatsApp personal
 * (com.whatsapp) con el texto escrito. Si no lo tiene, Chrome sigue solo a ?p=b, que abre WhatsApp Business;
 * si tampoco, wa.me. Nunca pregunta cuál.
 * Al cargar intenta abrirlo sin toque (en algunos celulares funciona); ese intento no tiene respaldo, para que
 * si Chrome lo bloquea no salte a otra pantalla.
 */
export const dynamic = 'force-dynamic';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export async function GET(req: Request) {
  const u = new URL(req.url);
  const texto = (u.searchParams.get('t') ?? '').slice(0, 300);
  const business = u.searchParams.get('p') === 'b';
  const [c] = await query<{ numero: string; sitio: string }>(sql`
    SELECT bot_clima.cfg_texto('whatsapp_numero', '59176783965') AS numero,
           bot_clima.cfg_texto('sitio_url', '') AS sitio`).catch(() => []);
  const numero = (c?.numero ?? '59176783965').replace(/\D/g, '');
  const sitio = (c?.sitio || u.origin).replace(/\/+$/, '');
  const t = encodeURIComponent(texto);
  const wame = `https://wa.me/${numero}${texto ? `?text=${t}` : ''}`;
  const base = `intent://send/?phone=${numero}&text=${t}#Intent;scheme=whatsapp;package=${business ? 'com.whatsapp.w4b' : 'com.whatsapp'}`;
  const siguiente = business ? wame : `${sitio}/alertas/wa/abrir?t=${t}&p=b`;
  const alTocar = `${base};S.browser_fallback_url=${encodeURIComponent(siguiente)};end`;
  const alCargar = `${base};end`;

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><meta name="theme-color" content="#25d366">
<meta name="robots" content="noindex"><title>WhatsApp · IAGRO</title>
<style>
*{box-sizing:border-box}html,body{margin:0;height:100%}
a{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;
  background:#25d366;color:#fff;text-decoration:none;font-family:system-ui,sans-serif;-webkit-tap-highlight-color:transparent;padding:24px;text-align:center}
.ic{width:128px;height:128px;border-radius:50%;background:#fff;display:grid;place-items:center;animation:l 1.4s ease-in-out infinite}
b{font-size:28px}span{font-size:17px;opacity:.92;max-width:320px;line-height:1.4}
@keyframes l{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
</style></head>
<body><a href="${esc(alTocar)}">
<div class="ic"><svg width="76" height="76" viewBox="0 0 24 24"><path fill="#25d366" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg></div>
<b>Toca para abrir WhatsApp</b>
<span>${texto ? `Ya va escrito «${esc(texto)}». Solo toca Enviar.` : 'Te llevamos al chat de IAGRO.'}</span>
</a>
<script>try{location.href=${JSON.stringify(alCargar)}}catch(e){}</script>
</body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
