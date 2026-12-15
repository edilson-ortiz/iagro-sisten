// Service worker de las alertas IAGRO (alcance /alertas/): notificaciones push con imagen y botones.
// Lo registra src/app/alertas/[tel]/activar.tsx. Tocar la notificación o un botón abre WhatsApp
// (wa.me) con el texto ya escrito; las de otro tipo abren la página que traigan.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Vibración tipo "gotas": tres toques cortos y uno largo
const VIBRAR = [120, 80, 120, 80, 120, 200, 400];

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { texto: e.data ? e.data.text() : '' }; }
  const acciones = Array.isArray(d.acciones) ? d.acciones.filter((a) => a && a.accion && a.titulo && a.url) : [];
  const max = (self.Notification && self.Notification.maxActions) || 2;
  e.waitUntil(self.registration.showNotification(d.titulo || 'IAGRO Clima', {
    body: d.texto || '',
    icon: '/img/app-192.png',
    badge: '/img/app-96.png',
    image: d.imagen || undefined,
    tag: `iagro-${d.tipo || 'aviso'}-${Date.now()}`,
    renotify: true,
    vibrate: VIBRAR,
    requireInteraction: d.tipo === 'alerta',
    actions: acciones.slice(0, max).map((a) => ({ action: a.accion, title: a.titulo })),
    data: { url: d.url || '/', acciones },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const datos = e.notification.data || {};
  const accion = e.action && (datos.acciones || []).find((a) => a.accion === e.action);
  const url = (accion && accion.url) || datos.url || '/';
  e.waitUntil(self.clients.openWindow(url));
});
