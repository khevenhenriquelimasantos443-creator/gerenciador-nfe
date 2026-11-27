// Service worker mínimo do NutriLens: só exibe notificações (lembrete de água)
// e abre o app ao tocar nelas. Não faz cache.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abertas) => {
      for (const c of abertas) if ('focus' in c) return c.focus();
      return self.clients.openWindow('/');
    }),
  );
});
