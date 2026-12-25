// Service Worker: die App läuft nach dem ersten Aufruf auch ohne Internet.
// CACHE wird beim Bauen (bau.py) auf den Stand der index.html gesetzt.
const CACHE = 'murmelwerk-efa2043b1c';
const DATEIEN = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './fonts/barlow.css',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Schriften einzeln, damit ein fehlendes Stück die Installation nicht kippt
    await c.addAll(DATEIEN);
    const css = await (await caches.match('./fonts/barlow.css'))?.clone().text().catch(() => '');
    if (css) {
      const namen = [...css.matchAll(/url\(([^)]+\.woff2)\)/g)].map(m => './fonts/' + m[1]);
      await Promise.all(namen.map(n => c.add(n).catch(() => {})));
    }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // Seitenaufruf: erst Netz (neue Fassung), sonst der gespeicherte Stand
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const kopie = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('./index.html', kopie))); }
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
    if (res.ok) { const kopie = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, kopie))); }
    return res;
  })));
});
