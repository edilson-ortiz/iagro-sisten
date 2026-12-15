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

// Tocar la notificación o un botón abre el enlace wa.me DIRECTO: Android lo entrega a la app de WhatsApp.
// (No usar intent:// ni redirecciones: Chrome las bloquea sin un toque en la página y muestra api.whatsapp.com.)
// Las notificaciones de la versión anterior traían /alertas/wa?t=…: se abre esa ruta tal cual.
// El toque se avisa al panel aparte, DESPUÉS de abrir WhatsApp, para no demorar nada.
const avisarToque = (ref, accion) => (ref
  ? fetch('/alertas/toque', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref, accion }), keepalive: true }).catch(() => {})
  : Promise.resolve());
const esWhatsapp = (url) => {
  try { const u = new URL(url, self.location.origin); return /^(wa\.me|api\.whatsapp\.com)$/.test(u.hostname) || u.pathname === '/alertas/wa'; } catch { return false; }
};

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const datos = e.notification.data || {};
  const accion = e.action && (datos.acciones || []).find((a) => a.accion === e.action);
  const url = (accion && accion.url) || datos.url || '/';
  if (esWhatsapp(url)) {
    const abrir = self.clients.openWindow(url);   // primero WhatsApp, sin esperar nada
    e.waitUntil(Promise.all([abrir.catch(() => null), avisarToque(datos.ref, e.action || 'cuerpo')]));
    return;
  }
  e.waitUntil((async () => {
    if (new URL(url, self.location.origin).origin !== self.location.origin) return self.clients.openWindow(url);
    const abiertas = await ventanasDelChat();
    if (abiertas.length) return abiertas[0].focus();
    return self.clients.openWindow(url);
  })());
});
