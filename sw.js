const CACHE_NAME = 'knightreview-pwa-v16';
const APP_SHELL = [
  './',
  './theme.css?v=2.7',
  './stockfish-19-lite-single.js',
  './stockfish-19-lite-single.wasm',
  ...['./styles.css?v=2.7', './chess.js?v=2.7', './app.js?v=2.7', './engine.js?v=2.7', './extras.js?v=2.7'],
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './icon.svg'
];

const CDN = ['https://fonts.googleapis.com/css2?family=Silkscreen&family=VT323&display=swap', 'https://cdn.tailwindcss.com/3.4.17', 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js', 'https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => Promise.allSettled([
    ...APP_SHELL.map((u) => cache.add(u)),
    ...['https://cdn.jsdelivr.net/gh/lichess-org/chess-openings@master/a.tsv', 'https://cdn.jsdelivr.net/gh/lichess-org/chess-openings@master/b.tsv', 'https://cdn.jsdelivr.net/gh/lichess-org/chess-openings@master/c.tsv', 'https://cdn.jsdelivr.net/gh/lichess-org/chess-openings@master/d.tsv', 'https://cdn.jsdelivr.net/gh/lichess-org/chess-openings@master/e.tsv'].map((u) => cache.add(u)),
    ...CDN.map((u) => fetch(u, { mode: 'no-cors' }).then((r) => cache.put(u, r)))
  ])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Network-first for HTML navigation & Chess.com API so updates always show immediately
  const isHtml = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname === '/';
  if (isHtml || url.origin === self.location.origin || url.hostname.includes('chess.com') || url.hostname === 'lichess.org') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Stale-while-revalidate for CDN libs (incl. Stockfish) & icons
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
