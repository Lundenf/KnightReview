# KnightReview — Installable PWA

Everything needed to host KnightReview on HTTPS and install it on your iPhone, iPhone Duo, or Android home screen.

## Files Included
- `index.html` — Complete KnightReview app with iOS/Android PWA meta tags & service worker registration
- `manifest.webmanifest` — Web App Manifest (standalone fullscreen, icons, dark theme colors)
- `app.js`, `chess.js`, `engine.js`, `extras.js` — App, chess rules, Stockfish analysis, and vault/stats/theme extras
- `themes.js` — Every theme: colors, fonts and pieces
- `theme-maker.html` — The theme maker opened from Settings
- `styles.css` — All styles and the three layouts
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

## Making a theme
**In the app:** Settings → Make a theme. Start from an existing theme, change what you like, and tap Save. It checks that everything is readable and previews it live. The theme is stored on that device and included in backups.

**Built in, for every device:** in the theme maker tap Copy theme code, then paste it into `THEMES` in `themes.js`.

Rules that keep themes from causing bugs:
1. Only `themes.js` knows about themes. `styles.css` and the other scripts use `var(--accent)` and friends, never a color or a rule for one theme.
2. A theme picks 12 colors. The rest are worked out from them, and anything missing or mistyped falls back to Retro.
3. Fonts come from the `FONTS` list, because their sizes are tuned to fit every screen.
4. New pieces go in `PIECE_SETS`: copy `pixel` and move the `#` marks (13 x 13 per piece).
