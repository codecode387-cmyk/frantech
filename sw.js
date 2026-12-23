/* Frantech Ajo service worker: install + offline page + phone notifications.
   It never touches /api or Supabase requests, so payments and data are always live. */
const V = 'frantech-v2';
const SHELL = ['/', '/offline.html', '/logo.png', '/icons/icon-192.png', '/manifest.webmanifest'];
const CDN = ['cdn.tailwindcss.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (url.pathname.startsWith('/api/')) return;
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('/offline.html') : Response.error())))
    );
    return;
  }
  if (CDN.includes(url.hostname)) {
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req).then(res => {
          if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});

// A push arrives (app closed or phone locked): show it
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Frantech Ajo', {
    body: d.body || 'You have a new update.',
    icon: '/icons/icon-192.png',
    vibrate: [200, 100, 200],
    tag: d.id || 'frantech',
    renotify: true,
    requireInteraction: true,
    data: { link: d.link || '/' }
  }));
});

// Tapping it opens the right page
self.addEventListener('notificationclick', e => {
  e.notification.close();
  let url = new URL(e.notification.data.link, self.location.origin);
  if (url.origin !== self.location.origin) url = new URL('/', self.location.origin);
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list[0];
    return w ? w.focus().then(() => w.navigate(url.href)).catch(() => clients.openWindow(url.href)) : clients.openWindow(url.href);
  }));
});
