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
      data: { url: d.url || '/', acciones, ref: d.ref || null, abrir: d.abrir || 'pantalla', pagina: d.pagina || null },
    });
  })());
});

// Tocar la notificación o un botón: se abre /alertas/wa/abrir (pantalla verde de WhatsApp), que pide a Android
// abrir la app de WhatsApp personal con el texto escrito. Chrome no deja que una página abra una app sin un toque
// EN la página (el toque en la notificación no cuenta): muestra "¿Quieres continuar a WhatsApp?" o se toca la
// pantalla. Con wa.me directo se veía la página de api.whatsapp.com con "Descargar"; así no.
// El toque se avisa al panel aparte, para la analítica de "tocó pero no envió".
const avisarToque = (ref, accion) => (ref
  ? fetch('/alertas/toque', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref, accion }), keepalive: true }).catch(() => {})
  : Promise.resolve());
// abrir = 'directo' (configuración "Al tocar la notificación"): se abre wa.me tal cual. Si Chrome lo pasa a la app es
// 1 toque; si no, Chrome muestra la página de WhatsApp y pregunta "¿Continuar?".
function aWhatsapp(url, abrir) {
  try {
    if (abrir === 'directo') {
      const d = new URL(url, self.location.origin);
      if (/^(wa\.me|api\.whatsapp\.com)$/.test(d.hostname)) return d.href;
    }
    const u = new URL(url, self.location.origin);
    if (/^(wa\.me|api\.whatsapp\.com)$/.test(u.hostname)) return `/alertas/wa/abrir?t=${encodeURIComponent(u.searchParams.get('text') || '')}`;
    if (u.origin === self.location.origin && u.pathname === '/alertas/wa') return `/alertas/wa/abrir?t=${encodeURIComponent(u.searchParams.get('t') || '')}`;
    return null;
  } catch { return null; }
}

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const datos = e.notification.data || {};
  const accion = e.action && (datos.acciones || []).find((a) => a.accion === e.action);
  const url = (accion && accion.url) || datos.url || '/';
  // Modo 'pagina': la página del pronóstico (abrir una página propia no tiene la pregunta de Chrome)
  const wa = datos.abrir === 'pagina' && datos.pagina ? datos.pagina : aWhatsapp(url, datos.abrir);
  if (wa) {
    const abrir = self.clients.openWindow(wa);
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
