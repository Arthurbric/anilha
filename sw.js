// Faz o aplicativo abrir sem internet. Com internet, busca sempre a versão mais nova.
const CACHE = 'anilha-v5';
const SHELL = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'js/app.js', 'js/coach.js', 'js/programs.js', 'js/store.js', 'js/charts.js', 'js/report.js', 'js/figures.js', 'js/bodymap.js', 'js/mascot.js', 'js/sync.js', 'js/firebase-config.js',
  'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2', 'fonts/barlow-latin-600-normal.woff2',
  'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-180.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('anilha-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  const mine = url.origin === location.origin;
  const sdk = url.href.startsWith('https://www.gstatic.com/firebasejs/');
  if (request.method !== 'GET' || (!mine && !sdk)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request, { ignoreSearch: mine });
    if (sdk && hit) return hit; // versão fixa, nunca muda
    const net = fetch(request).then((r) => { if (r.ok) cache.put(request, r.clone()); return r; });
    if (!hit) return net;
    // Sinal ruim na academia: depois de 2,5 s usa a cópia guardada.
    return Promise.race([net, new Promise((r) => setTimeout(() => r(hit), 2500))]).catch(() => hit);
  })());
});
