// Service worker: l'app funziona offline dopo la prima apertura.
// Quando pubblichi una nuova versione, cambia VERSION.
const VERSION = 'soffione-v3';
const CORE = [
  './', './index.html', './css/style.css', './manifest.webmanifest',
  './js/app.js', './js/audio.js', './js/curriculum.js', './js/dandelion.js', './js/exercises.js',
  './js/music.js', './js/staff.js', './js/store.js', './js/ui.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];
const CDN = ['https://cdn.jsdelivr.net/npm/vexflow@4.2.5/build/cjs/vexflow.js'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })));
    await Promise.all(CDN.map(async (u) => { try { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await c.put(u, r); } catch { /* riprova al prossimo avvio */ } }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Prima la cache, poi aggiorna in background (stale-while-revalidate)
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req, { ignoreSearch: true });
    const same = new URL(req.url).origin === self.location.origin;
    const net = fetch(same ? new Request(req.mode === 'navigate' ? req.url : req, { cache: 'no-cache' }) : req).then((r) => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const r = await net;
    if (r) return r;
    if (req.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
    return Response.error();
  })());
});
