// Service worker de Mi Biblia: guarda la app para usarla sin conexión
const CACHE = 'mi-biblia-v5';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) {
    // Red primero para recibir actualizaciones; caché si no hay conexión
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com/.test(u.host)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return res; })));
  }
});

// ---- Recordatorio del versículo del día (sincronización periódica) ----
function seenToday() {
  return new Promise(res => {
    const rq = indexedDB.open('mi-biblia');
    rq.onerror = () => res(true);
    rq.onsuccess = () => {
      try {
        const db = rq.result, g = db.transaction('kv').objectStore('kv').get('votdSeen');
        g.onsuccess = () => { const d = new Date(), t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; res(!!g.result && g.result.v === t); };
        g.onerror = () => res(true);
      } catch (e) { res(true); }
    };
  });
}
self.addEventListener('periodicsync', e => {
  if (e.tag !== 'votd') return;
  e.waitUntil(seenToday().then(seen => {
    if (seen) return;
    if (self.navigator.setAppBadge) self.navigator.setAppBadge(1).catch(() => {});
    if (Notification.permission === 'granted')
      return self.registration.showNotification('Mi Biblia', { body: 'Tu versículo del día te está esperando.', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'votd' });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(ws => ws.length ? ws[0].focus() : clients.openWindow('./#/')));
});
