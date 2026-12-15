// Service worker del chat web IAGRO (alcance /chat/): notificaciones push y app instalable.
// Lo registra src/app/chat/[tel]/chat.tsx.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const ventanasDelChat = () =>
  self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then((lista) => lista.filter((c) => new URL(c.url).pathname.startsWith('/chat/')));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { texto: e.data ? e.data.text() : '' }; }
  e.waitUntil((async () => {
    // Con el chat abierto y a la vista, la respuesta ya aparece en pantalla: no se avisa.
    // Las difusiones del panel no están en el chat: esas se muestran siempre.
    const abiertas = await ventanasDelChat();
    if ((d.tipo || 'chat') === 'chat' && abiertas.some((c) => c.visibilityState === 'visible' && c.focused)) return;
    const acciones = Array.isArray(d.acciones) ? d.acciones.filter((a) => a && a.accion && a.titulo && a.url) : [];
    const max = (self.Notification && self.Notification.maxActions) || 2;
    await self.registration.showNotification(d.titulo || 'IAGRO Clima', {
      body: d.texto || 'Nuevo mensaje',
      icon: '/img/app-192.png',
      badge: '/img/app-96.png',
      image: d.imagen || undefined,
      tag: d.tipo === 'chat' || !d.tipo ? 'iagro-chat' : `iagro-aviso-${Date.now()}`,
      renotify: true,
      vibrate: d.tipo === 'alerta' ? [120, 80, 120, 80, 120, 200, 400] : undefined,
      requireInteraction: d.tipo === 'alerta',
      actions: acciones.slice(0, max).map((a) => ({ action: a.accion, title: a.titulo })),
      data: { url: d.url || '/', acciones, ref: d.ref || null },
    });
  })());
});

// En Android, wa.me abriría primero una página de WhatsApp en el navegador: se abre la app directo con
// intent:// (si el celular no lo permite o no tiene WhatsApp, se usa wa.me como respaldo).
const ANDROID = /Android/i.test(self.navigator.userAgent);
function alApp(url) {
  try {
    const u = new URL(url, self.location.origin);
    if (!ANDROID || !/^(wa\.me|api\.whatsapp\.com)$/.test(u.hostname)) return null;
    const tel = u.hostname === 'wa.me' ? u.pathname.replace(/\D/g, '') : (u.searchParams.get('phone') || '');
    const texto = u.searchParams.get('text') || '';
    return `intent://send/?phone=${tel}&text=${encodeURIComponent(texto)}#Intent;scheme=whatsapp;S.browser_fallback_url=${encodeURIComponent(url)};end`;
  } catch { return null; }
}
const abrir = (url) => {
  const app = alApp(url);
  if (!app) return self.clients.openWindow(url);
  return self.clients.openWindow(app).catch(() => self.clients.openWindow(url));
};

// Avisa al panel que tocaron la notificación (para saber quién tocó pero no envió el mensaje en WhatsApp)
const avisarToque = (ref, accion) => (ref
  ? fetch('/alertas/toque', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref, accion }), keepalive: true }).catch(() => {})
  : Promise.resolve());

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const datos = e.notification.data || {};
  const accion = e.action && (datos.acciones || []).find((a) => a.accion === e.action);
  const url = (accion && accion.url) || datos.url || '/';
  const toque = avisarToque(datos.ref, e.action || 'cuerpo');
  e.waitUntil((async () => {
    // Las alertas llevan a WhatsApp (otro sitio): se abre directo
    if (new URL(url, self.location.origin).origin !== self.location.origin) return abrir(url);
    const abiertas = await ventanasDelChat();
    if (abiertas.length) return abiertas[0].focus();
    return self.clients.openWindow(url);
  })().then((x) => toque.then(() => x)));
});
