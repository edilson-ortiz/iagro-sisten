import { query, sql } from '@/lib/db';

/**
 * GET /alertas/wa/abrir?t=texto — respaldo cuando Chrome no encontró la app WhatsApp (por ejemplo, el cliente
 * usa WhatsApp Business): botones grandes para abrir WhatsApp o WhatsApp Business con el texto ya escrito.
 */
export const dynamic = 'force-dynamic';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export async function GET(req: Request) {
  const texto = (new URL(req.url).searchParams.get('t') ?? '').slice(0, 300);
  const [c] = await query<{ numero: string }>(sql`SELECT bot_clima.cfg_texto('whatsapp_numero', '59176783965') AS numero`).catch(() => []);
  const numero = (c?.numero ?? '59176783965').replace(/\D/g, '');
  const t = encodeURIComponent(texto);
  const intent = (paquete: string) => `intent://send/?phone=${numero}&text=${t}#Intent;scheme=whatsapp;package=${paquete};end`;
  const wame = `https://wa.me/${numero}${texto ? `?text=${t}` : ''}`;
  const boton = 'display:block;margin:12px 0;padding:18px;border-radius:16px;font:700 18px system-ui;text-decoration:none;text-align:center';

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Abrir WhatsApp · IAGRO</title></head>
<body style="margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;background:#16231c;color:#eef5ef;font-family:system-ui">
<main style="width:100%;max-width:400px;padding:24px;text-align:center">
<img src="/img/app-192.png" alt="" width="64" height="64" style="border-radius:16px">
<h1 style="font-size:22px;margin:16px 0 4px">Abre IAGRO en WhatsApp</h1>
<p style="opacity:.75;margin:0 0 16px">${texto ? `Se escribirá: <b>${esc(texto)}</b>` : 'Toca tu WhatsApp:'}</p>
<a style="${boton};background:#25d366;color:#08240f" href="${esc(intent('com.whatsapp'))}">Abrir WhatsApp</a>
<a style="${boton};background:#1b8f4c;color:#fff" href="${esc(intent('com.whatsapp.w4b'))}">Abrir WhatsApp Business</a>
<a style="color:#9fd8ad;font-size:15px" href="${esc(wame)}">¿No se abre? Toca aquí</a>
</main></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
