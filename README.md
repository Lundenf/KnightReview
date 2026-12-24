# KnightReview — Installable PWA

Everything needed to host KnightReview on HTTPS and install it on your iPhone, iPhone Duo, or Android home screen.

## Files Included
- `index.html` — Complete KnightReview app with iOS/Android PWA meta tags & service worker registration
- `manifest.webmanifest` — Web App Manifest (standalone fullscreen, icons, dark theme colors)
- `app.js`, `chess.js`, `engine.js`, `extras.js` — App, chess rules, Stockfish analysis, and vault/stats/theme extras
- `styles.css` — All styles, including the Retro and Classic themes and the three layouts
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

## Layouts
Section 7 of `styles.css` holds all three:
- **Portrait** (iPhone Duo unfolded upright, and regular phones): coach on top, large board, controls and tabs at the bottom
- **Closed** (iPhone Duo outer display): board, then coach, with controls and tabs in a rail on the right
- **Wide** (iPhone Duo unfolded sideways, tablets, computers): board on the left half, coach and moves on the right half, nothing on the fold
