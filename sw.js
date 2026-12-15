// Realm of Ashes service worker: offline play.
// Pages: network-first. Everything else (images, three.js, fonts): cached, refreshed in background.
const V = 'roa-v4';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const OPT = ['world.html', 'hero-poses.webp'];
const EXT = [
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800&family=Cormorant+Garamond:wght@500;700&display=swap'
];
const save = (req, res) => caches.open(V).then(c => c.put(req, res));

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await c.addAll(CORE);
    await Promise.all(OPT.map(u => c.add(u).catch(() => {})));
    await Promise.all(EXT.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !/^https?:/.test(r.url)) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r.url, { cache: 'no-cache' }).then(x => { if (x.ok) save(r.url, x.clone()); return x; })
      .catch(async () => (await caches.match(r.url, { ignoreSearch: true })) || (await caches.match('index.html')) || (await caches.match('./')) || Response.error()));
    return;
  }
  e.respondWith((async () => {
    const m = await caches.match(r);
    const n = fetch(r).then(x => { if (x.ok || x.type === 'opaque') save(r, x.clone()); return x; }).catch(() => null);
    if (m) { e.waitUntil(n); return m; }
    return (await n) || Response.error();
  })());
});
