# KnightReview — Installable PWA

Everything needed to host KnightReview on HTTPS and install it on your iPhone, iPhone Duo, or Android home screen.

## Files Included
- `index.html` — Complete KnightReview app with iOS/Android PWA meta tags & service worker registration
- `manifest.webmanifest` — Web App Manifest (standalone fullscreen, icons, dark theme colors)
- `app.js`, `chess.js`, `engine.js`, `extras.js` — App, chess rules, Stockfish analysis, and vault/stats/theme extras
- `losses.js` — What costs you games: the cause of each lost game, on the Stats tab
- `motion.js` — Move animations: gliding pieces
- `draw.js` — Marks and arrows drawn on the board with the right mouse button
- `trainer.js` — The opening trainer on the Practice tab
- `openings.js`, `opening-*.json` — The menu of its openings, and one file for each (made from rated Lichess games, CC0). `openings.js` says how to add one
- `check-openings.js` — Checks every opening: `node check-openings.js`. GitHub runs it on every push
- `friend-game.js`, `friend.js` — Two people playing on one device: the game itself (turns, clocks, draws), and its screen
- `themes.js` — Every theme: colors, fonts and pieces
- `scene-snow.css`, `pieces-toys.webp` — Scenery and pieces for the Snow day theme (loaded only when it is used)
- `scene-kingdom.css`, `kingdom-*.png`, `pieces-kingdom.webp` — Scenery and pieces for the Pixel kingdom theme (loaded only when it is used)
- `scene-desktop95.css`, `desktop95-*`, `pieces-desktop95.webp` — Scenery, fonts and pieces for the Desktop 95 theme (loaded only when it is used). The two `.woff2` fonts are "MS Sans Serif" and "MS Sans Serif Bold" by lou, made with [FontStruct](https://fontstruct.com/fontstructions/show/1384746/ms-sans-serif), under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- `theme-maker.html` — The theme maker opened from Settings
- `styles.css` — All styles and the three layouts
- `stockfish-19-lite-single.js` / `.wasm` — Stockfish engine
- `stockfish-19-single.js` / `.wasm` — The full Stockfish (95 MB), downloaded only on computers where the user asks for it
- `full-engine.js` — That download, its setting, and its storage
- `connect-test.html` — Checks whether two devices can connect directly. Not linked from the app
- `friend-online.js` — Play a friend on two devices: inviting, joining, and keeping both boards the same
- `friend-link.js` — The direct connection between two devices (uses `trystero-0.27.0.js`; `qrcode.js` draws the QR code)
- `friend-over.js` — The screen at the end of a game with a friend: victory, defeat, or a draw
- `sw.js` — Service worker (keeps a complete copy of one version for offline use, and swaps it only when every file of the next one has arrived; network-first for Lichess)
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

## Review speed on computers
Settings > Review speed appears on computers only. Several copies of Stockfish share the positions of a review: Normal runs one, Fast half as many as the processor has cores (up to 8), Max all but one (up to 15). The extra copies close when the review ends. Phones and tablets always run one copy (`engineCopies` in `app.js`).

## The full Stockfish on computers
Settings > Engine appears on computers only. Lite is the standard. Choosing Full downloads `stockfish-19-single.wasm` once (95 MB), checks it against its SHA-256, and stores it in a cache of its own, which `sw.js` keeps when the app is updated. Nothing is stored until the whole file has arrived, and Lite is used until then, or if the full engine can't start.

A review made with it is labelled "Stockfish Full d16". In the cloud, on three games with three copies, it took 23% longer than Lite at depth 16 and 34% longer at depth 20, and about 330 MB of memory per copy instead of 90. 72% of the grades were the same.

The files come from the npm package `stockfish` 19.0.2, unchanged. For a newer one, change the names, size and SHA-256 in `full-engine.js` and the cache name there and in `sw.js`. GitHub refuses files over 100 MiB (this one is 94.6), so a bigger one has to be split.

## Chess.com games
Chess.com hands out copies of its game lists that can be many minutes old, so a game that has just ended can be missing. The app can't make Chess.com faster. Instead (`fetchChessComGames` in `app.js`):
- The user's last list is kept on the device and shown right away. Finished months are kept too
- Coming back to the app or the Games tab looks for new games, and keeps looking for about half an hour while the list is on screen
- A request that gets no answer in 30 seconds is given up
- The list can be hidden, and stays hidden (`chessFolded` in the settings) until the user shows it or taps Get games

## How moves are graded
`gradeMove` in `engine.js` follows Chess.com's published rules ([How are moves classified?](https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc)). A grade is the share of the expected result a move gives away: Excellent up to 2%, Good 5%, Inaccuracy 10%, Mistake 20%, then Blunder.
- **Brilliant**: a best or nearly best move that gives up a piece without winning it straight back, when you aren't in a bad position after it and weren't completely winning without it. Giving it up must be a choice: not when every other move loses as much, nor when a trade is just being finished (`byChoice`)
- **Great**: the only good move, or the only one that turns the game
- **Tricky**: a Good move or Inaccuracy with a sacrifice, fork or mate threat that leaves few good answers, and doesn't leave you losing
- **Forced**: the only legal move
- **Miss**: the opponent went wrong and the winning chance was not taken
- Walking into a forced mate is always at least a Mistake (our own rule)
- Missing a checkmate in 3 or less is never better than Good, or Excellent if the move still forces a slower one (our own rule)

Chess.com doesn't publish how much a rating changes the result, or what counts as "completely winning". Those numbers are our estimates.

The engine gets the whole game, not only the position, so it sees repetitions. A game that ends on a position's third appearance counts as drawn. The accuracy percentage is Lichess's formula, not Chess.com's, so the two sites' numbers can differ by several points.

**Est. Elo** is the player's rating, moved by 20 for each point the accuracy is above or below what is usual at that rating (`estimateElo` in `app.js`). The 20 is our estimate. Without a rating, or with fewer than 10 moves, it shows "--".

**Openings** are named from the Lichess list by position, whatever the move order (`openingOf` in `app.js`).

The standard depth is 16. On 196 test positions, 74% of the grades were the same as with full Stockfish at depth 20, against 66% at depth 12. A position gets 8 seconds at most (20 when several copies run), so the label shows the depths really reached, such as d14-16.

## What costs you games
`lossOf` in `losses.js` gives each reviewed game the user lost one cause, from the engine's saved results:
1. **Running out of time**: lost on the clock with a position that still held 20% of the points or more. **Giving up too soon**: resigned or left with 40% or more
2. Otherwise it finds the move that lost the game: the most costly one since the user last held 40% or more. If it allowed a checkmate in 5 or less: **Letting in checkmate**. If the opponent's best reply takes a piece at a profit, or the user didn't take a piece back: **Leaving pieces to be taken**. If the engine's line wins 2 points of material or more later on: **Falling for tactics**. If the user could have won that much, or forced checkmate: **Missing your own chances**. Anything else: **Being outplayed**

These limits are our own. The user's side comes from their usernames, so games between others don't count, and nor do games that aren't reviewed. The cause is stored with the saved game (`why`); raise `LOSS_VERSION` when the rules change. No cause is called the costliest before there are 5 lost games.

## Releasing a new version
Change the version number in all of these together, or people keep the old version or lose themes offline:
- `VERSION` in `sw.js` and `APP_VERSION` in `app.js`
- every `?v=` in `index.html`, `theme-maker.html` and `themes.js` (the icon keeps its own)

## Making a theme
**In the app:** Settings → Make a theme. Start from an existing theme, change what you like, and tap Save. It checks that everything is readable and previews it live. The theme is stored on that device and included in backups.

**Built in, for every device:** in the theme maker tap Copy theme code, then paste it into `THEMES` in `themes.js`.

Rules that keep themes from causing bugs:
1. Only `themes.js` knows about themes. `styles.css` and the other scripts use `var(--accent)` and friends, never a color or a rule for one theme.
2. A theme picks 12 colors. The rest are worked out from them, and anything missing or mistyped falls back to Retro.
3. Fonts come from the `FONTS` list, because their sizes are tuned to fit every screen.
4. New pieces go in `PIECE_SETS`: copy `pixel` and move the `#` marks (13 x 13 per piece).
5. Special themes with scenery (like Snow day, Pixel kingdom and Desktop 95) name a scene from `SCENES`. The scenery lives in its own `scene-<name>.css`, where every rule starts with `[data-scene=<name>]`, so it can't leak into other themes. It can also replace the tab icons, the coach's wording and the sounds.
6. Picture pieces are one image: 6 columns (king, queen, bishop, knight, rook, pawn) and 2 rows (White, Black).
7. A new file must also be added to `APP_SHELL` in `sw.js`, or it won't work offline.
