const CACHE_NAME = 'knightreview-pwa-v45';
const APP_SHELL = [
  './',
  './stockfish-19-lite-single.js',
  './stockfish-19-lite-single.wasm',
  './styles.css?v=4.22',
  './themes.js?v=4.22',
  './theme-maker.html',
  './scene-snow.css?v=4.22',
  './pieces-toys.webp',
  './scene-kingdom.css?v=4.22',
  './pieces-kingdom.webp',
  './kingdom-sky.png',
  './kingdom-stars.png',
  './kingdom-clouds.png',
  './kingdom-moon.png',
  './kingdom-hill.png',
  './kingdom-castle.png',
  './kingdom-woods.png',
  './kingdom-planks.png',
  './chess.js?v=4.22',
  './app.js?v=4.22',
  './engine.js?v=4.22',
  './extras.js?v=4.22',
  './friend-game.js?v=4.22',
  './friend.js?v=4.22',
  './friend-online.js?v=4.22',
  './friend-over.js?v=4.22',
  './friend-link.js?v=4.22',
  './trystero-0.27.0.js',
  './qrcode.js',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png?v=4.15',
  './icon-512.png?v=4.15',
  './apple-touch-icon.png?v=4.15',
  './icon.svg?v=4.15'
];

const CDN = ['https://fonts.googleapis.com/css2?family=VT323&family=Jacquard+24&display=swap', 'https://fonts.googleapis.com/css2?family=VT323&display=swap', 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;800&family=Grandstander:wght@800&display=swap', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap', 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => Promise.allSettled([
    ...APP_SHELL.map((u) => cache.add(u)),
    ...[...'abcde'].map((f) => cache.add(`https://cdn.jsdelivr.net/gh/lichess-org/chess-openings@master/${f}.tsv`)),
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

  // Stale-while-revalidate for CDN libraries, fonts & openings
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
