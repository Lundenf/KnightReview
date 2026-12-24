# KnightReview — Installable PWA

Everything needed to host KnightReview on HTTPS and install it on your iPhone, iPhone Duo, or Android home screen.

## Files Included
- `index.html` — Complete KnightReview app with iOS/Android PWA meta tags & service worker registration
- `manifest.webmanifest` — Web App Manifest (standalone fullscreen, icons, dark theme colors)
- `app.js`, `chess.js`, `engine.js`, `extras.js` — App, chess rules, Stockfish analysis, and vault/stats/theme extras
- `styles.css`, `theme.css`, `tailwind.css` — Styles (`tailwind.css` is generated, see below)
- `stockfish-19-lite-single.js` / `.wasm` — Stockfish engine
- `sw.js` — Service worker (caches app shell & CDN assets including Stockfish; network-first for Chess.com API)
- `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `icon.svg` — App icons

## Quick Deploy (30 seconds, free HTTPS)
- **Netlify Drop:** Drag this unzipped folder onto `https://app.netlify.com/drop`.
- **GitHub Pages:** Push these files to a repo and enable **Settings → Pages → Deploy from branch**.
- **Vercel / Cloudflare Pages:** Upload the folder as a static site (no build step needed).

## Install on iPhone / iPhone Duo
1. Open your deployed `https://` URL in **Safari**.
2. Tap the **Share** button.
3. Tap **Add to Home Screen** → **Add**.
4. Launch **KnightReview** from your home screen—it opens standalone with no browser bars and remembers your settings, saved games, and Mistake Vault.

## Changing Tailwind classes
`tailwind.css` holds only the Tailwind classes the app uses. If you add a new class in `index.html` or a `.js` file, rebuild it:

```
npx tailwindcss@3.4.17 -o tailwind.css --content "./index.html,./app.js,./engine.js,./extras.js" --minify
```
