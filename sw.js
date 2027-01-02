// The app's files are stored on the device, and the app always opens from there, so a slow or dead connection can't hold it up.
// A new version is downloaded in the background. It replaces the old one only once every file has arrived, so what is
// stored always works offline. The page then loads it (see watchForUpdates in extras.js).
//
// For a new version, change VERSION here, APP_VERSION in app.js, and every ?v= in index.html and theme-maker.html.
const VERSION = '4.48';
const CACHE_NAME = 'knightreview-' + VERSION;
const OUTSIDE = 'knightreview-outside'; // fonts, the graph library and opening names, kept across versions
// The full Stockfish, kept across versions too. Only full-engine.js fills it, on computers, when the user asks.
// Never add its files to APP_SHELL: every phone would download 95 MB.
const FULL_ENGINE = 'knightreview-full-19.0.2';
const APP_SHELL = [
  './',
  './stockfish-19-lite-single.js',
  './stockfish-19-lite-single.wasm',
  './styles.css',
  './themes.js',
  './theme-maker.html',
  './scene-snow.css',
  './pieces-toys.webp',
  './scene-kingdom.css',
  './pieces-kingdom.webp',
  './kingdom-sky.png',
  './kingdom-stars.png',
  './kingdom-clouds.png',
  './kingdom-moon.png',
  './kingdom-hill.png',
  './kingdom-castle.png',
  './kingdom-woods.png',
  './kingdom-planks.png',
  './scene-desktop95.css',
  './pieces-desktop95.webp',
  './desktop95-hill.webp',
  './desktop95-hill-wide.webp',
  './desktop95-icons.png',
  './desktop95-buttons.png',
  './desktop95-shortcuts.png',
  './desktop95-tray.png',
  './desktop95-strip.svg',
  './desktop95-sans.woff2',
  './desktop95-sans-bold.woff2',
  './chess.js',
  './motion.js',
  './draw.js',
  './app.js',
  './full-engine.js',
  './engine.js',
  './extras.js',
  './losses.js',
  './openings.js',
  './trainer.js',
  './friend-game.js',
  './friend.js',
  './friend-online.js',
  './friend-over.js',
  './friend-link.js',
  './trystero-0.27.0.js',
  './qrcode.js',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './icon.svg'
];

const CDN = ['https://fonts.googleapis.com/css2?family=VT323&family=Jacquard+24&display=swap', 'https://fonts.googleapis.com/css2?family=VT323&display=swap', 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;800&family=Grandstander:wght@800&display=swap', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap', 'https://fonts.googleapis.com/css2?family=Arimo:wght@400;700&display=swap', 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js'];

// The trainer's openings, one file each
importScripts('./openings.js?v=' + VERSION);
const OPENING_FILES = OPENING_IDS.map((id) => `./opening-${id}.json`);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      // 'no-cache' asks the server instead of using the browser's own copy, which can be from the last version
      await Promise.all(APP_SHELL.map((u) => cache.add(new Request(u, { cache: 'no-cache' }))));
      // An opening that isn't on the server must not hold up the whole update. Without a connection, all of it waits as usual
      await Promise.all(OPENING_FILES.map(async (u) => {
        const res = await fetch(new Request(u, { cache: 'no-cache' }));
        if (res.ok) await cache.put(u, res);
        else if (res.status !== 404) throw new Error(`${u}: ${res.status}`);
      }));
      // A server that has only just been updated can still hand out a file from the last version
      for (const u of ['./index.html', './app.js']) {
        if (!(await (await cache.match(u)).text()).includes(VERSION)) throw new Error('Files from two versions');
      }
    } catch (e) {
      await caches.delete(CACHE_NAME);
      throw e; // the version in use stays, and the next time the app opens it tries again
    }
    await self.skipWaiting();
    // Nice to have, so nothing waits for these
    const outside = await caches.open(OUTSIDE);
    const missing = async (u, get) => { if (!await outside.match(u)) await outside.put(u, await get()); };
    Promise.allSettled([
      ...[...'abcde'].map((f) => `https://cdn.jsdelivr.net/gh/lichess-org/chess-openings@master/${f}.tsv`)
        .map((u) => missing(u, async () => { const r = await fetch(u); if (!r.ok) throw r.status; return r; })),
      ...CDN.map((u) => missing(u, () => fetch(u, { mode: 'no-cors' })))
    ]);
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Other apps on the same address keep theirs
    const old = (await caches.keys()).filter((k) => k.startsWith('knightreview') && ![CACHE_NAME, OUTSIDE, FULL_ENGINE].includes(k));
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// The page asks which version it is talking to
self.addEventListener('message', (event) => { if (event.data === 'version') event.ports[0]?.postMessage(VERSION); });

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // The app itself: from the device. What isn't stored comes from the network
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return await cache.match(req, { ignoreSearch: true }) || fetch(req);
    })());
    return;
  }

  // Chess.com: app.js keeps its own copies, and says so when it can't get anything newer
  if (url.hostname.endsWith('chess.com')) return;

  // Lichess: the newest games, or the last answer when offline
  if (url.hostname === 'lichess.org') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      } catch (e) {
        const last = await cache.match(req);
        if (last) return last;
        throw e;
      }
    })());
    return;
  }

  // Libraries, fonts and openings: the stored copy right away, refreshed for next time
  event.respondWith((async () => {
    const cache = await caches.open(OUTSIDE), cached = await cache.match(req);
    const fresh = fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') cache.put(req, res.clone()).catch(() => {});
      return res;
    });
    if (!cached) return fresh;
    fresh.catch(() => {});
    return cached;
  })());
});
