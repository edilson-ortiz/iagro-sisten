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

// Tocar la notificación o un botón abre /alertas/wa, que redirige a la app de WhatsApp (intent://) con el texto
// escrito. El service worker no puede abrir intent:// directo (Chrome solo deja http/https). Las notificaciones
// viejas traían wa.me: se pasan por la misma ruta. La ruta también registra el toque.
function aWhatsapp(url) {
  try {
    const u = new URL(url, self.location.origin);
    if (/^(wa\.me|api\.whatsapp\.com)$/.test(u.hostname)) return `/alertas/wa?t=${encodeURIComponent(u.searchParams.get('text') || '')}`;
    return u.origin === self.location.origin && u.pathname === '/alertas/wa' ? u.pathname + u.search : null;
  } catch { return null; }
}

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const datos = e.notification.data || {};
  const accion = e.action && (datos.acciones || []).find((a) => a.accion === e.action);
  const url = (accion && accion.url) || datos.url || '/';
  const wa = aWhatsapp(url);
  if (wa) { e.waitUntil(self.clients.openWindow(wa)); return; }
  e.waitUntil((async () => {
    if (new URL(url, self.location.origin).origin !== self.location.origin) return self.clients.openWindow(url);
    const abiertas = await ventanasDelChat();
    if (abiertas.length) return abiertas[0].focus();
    return self.clients.openWindow(url);
  })());
});
