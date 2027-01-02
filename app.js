const APP_VERSION = '4.46';
    // =========================================================================
    // 2. CLASSIFICATION METADATA & MINI OPENING BOOK
    // =========================================================================
    const CLASS_META = {
      brilliant:  { label: 'Brilliant',  symbol: '!!', color: '#26c2a3' },
      great:      { label: 'Great',      symbol: '!',  color: '#5c8bb0' },
      tricky:     { label: 'Tricky',     symbol: '!?', color: '#8a6cf0' },
      best:       { label: 'Best',       symbol: '★',  color: '#81b64c' },
      excellent:  { label: 'Excellent',  symbol: '▲', color: '#96bc4b' },
      good:       { label: 'Good',       symbol: '✓',  color: '#96af8b' },
      book:       { label: 'Book',       symbol: '≡', color: '#a88764' },
      forced:     { label: 'Forced',     symbol: '→', color: '#6f8f98' },
      inaccuracy: { label: 'Inaccuracy', symbol: '?!', color: '#f7c631' },
      mistake:    { label: 'Mistake',    symbol: '?',  color: '#e6912c' },
      miss:       { label: 'Miss',       symbol: '×',  color: '#ff7769' },
      blunder:    { label: 'Blunder',    symbol: '??', color: '#fa412d' },
    };

    // Lines with a name of their own. The whole Lichess list is added when it has loaded (see loadOpenings in extras.js).
    const OPENING_BOOK = {
      'e4': "King's Pawn Game",
      'e4 e5': "King's Pawn Game",
      'e4 e5 Nf3': "King's Knight Opening",
      'e4 e5 Nf3 Nc6': "King's Knight Opening: Normal Variation",
      'e4 e5 Nf3 Nc6 Bb5': "Ruy Lopez",
      'e4 e5 Nf3 Nc6 Bc4': "Italian Game",
      'e4 e5 Nf3 Nc6 Bc4 Bc5': "Italian Game: Giuoco Piano",
      'e4 e5 Nf3 Nc6 Bc4 Nf6': "Italian Game: Two Knights Defense",
      'e4 e5 Nf3 Nc6 d4': "Scotch Game",
      'e4 e5 Nf3 Nf6': "Petrov's Defense",
      'e4 e5 Nf3 d6': "Philidor Defense",
      'e4 e5 Nf3 d6 d4': "Philidor Defense",
      'e4 e5 f4': "King's Gambit",
      'e4 e5 Bc4': "Bishop's Opening",
      'e4 c5': "Sicilian Defense",
      'e4 c5 Nf3': "Sicilian Defense",
      'e4 c5 Nf3 d6': "Sicilian Defense: Modern Variations",
      'e4 c5 Nf3 Nc6': "Sicilian Defense: Old Sicilian",
      'e4 c5 Nf3 e6': "Sicilian Defense: French Variation",
      'e4 c5 c3': "Sicilian Defense: Alapin Variation",
      'e4 e6': "French Defense",
      'e4 e6 d4 d5': "French Defense",
      'e4 c6': "Caro-Kann Defense",
      'e4 c6 d4 d5': "Caro-Kann Defense",
      'e4 d5': "Scandinavian Defense",
      'e4 d5 exd5 Qxd5': "Scandinavian Defense: Mieses-Kotrč Variation",
      'e4 d6': "Pirc Defense",
      'e4 g6': "Modern Defense",
      'd4': "Queen's Pawn Game",
      'd4 d5': "Queen's Pawn Game",
      'd4 d5 c4': "Queen's Gambit",
      'd4 d5 c4 e6': "Queen's Gambit Declined",
      'd4 d5 c4 c6': "Slav Defense",
      'd4 d5 c4 dxc4': "Queen's Gambit Accepted",
      'd4 Nf6': "Indian Defense",
      'd4 Nf6 c4': "Indian Defense: Normal Variation",
      'd4 Nf6 c4 g6': "Indian Defense: West Indian Defense",
      'd4 Nf6 c4 e6': "Indian Defense: Normal Variation",
      'd4 Nf6 c4 e6 Nc3 Bb4': "Nimzo-Indian Defense",
      'd4 Nf6 c4 e6 Nf3 b6': "Queen's Indian Defense",
      'd4 d5 Bf4': "Queen's Pawn Game: Accelerated London System",
      'c4': "English Opening",
      'Nf3': "Zukertort Opening",
    };
    // The same moves in another order lead to the same opening, so lines are kept with each side's moves sorted
    const bookKey = sans => [0, 1].map(side => sans.filter((_, i) => i % 2 === side).map(san => san.replace(/[+#]/g, '')).sort().join(' ')).join('|');
    const BOOK_LINES = new Set(), OPENING_NAMES = new Map(); // every known line, also the ones on the way to a named one; and the named ones
    function addOpening(line, name) {
      const sans = line.split(' ');
      sans.forEach((_, i) => BOOK_LINES.add(bookKey(sans.slice(0, i + 1))));
      if (name) OPENING_NAMES.set(bookKey(sans), name);
    }
    for (const line in OPENING_BOOK) addOpening(line, OPENING_BOOK[line]);

    // How many moves a game follows known openings, and the name of the last named opening it reaches
    function openingOf(sans, startFen) {
      let name = 'Starting Position', plies = 0;
      if (startFen && startFen !== new Chess().fen()) return { name: 'Custom Position', plies };
      for (let n = 1; n <= Math.min(40, sans.length); n++) {
        const key = bookKey(sans.slice(0, n));
        if (plies === n - 1 && BOOK_LINES.has(key)) plies = n;
        name = OPENING_NAMES.get(key) || name;
      }
      return { name, plies };
    }

    // =========================================================================
    // 3. ICONS (Lucide 0.460, ISC License, lucide.dev) & EVAL HELPERS
    // =========================================================================
    const ICONS = {
      'bar-chart-3': '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
      'lightbulb': '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
      'list': '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
      'pause': '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
      'repeat': '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
      'sparkles': '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
      'target': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
      'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
      'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
      'ellipsis': '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>'
    };

    // Swap every <i data-lucide="name"> for its inline SVG
    function renderIcons() {
      document.querySelectorAll('[data-lucide]').forEach(el => {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
        for (const k in base) svg.setAttribute(k, base[k]);
        for (const a of el.attributes) svg.setAttribute(a.name, a.value);
        svg.innerHTML = currentScene().icons?.[el.dataset.lucide] || ICONS[el.dataset.lucide];
        el.replaceWith(svg);
      });
    }

    function cpToWinPct(cp) {
      // Standard Chess.com / Lichess logistic curve (from White's perspective)
      const clamped = Math.max(-1500, Math.min(1500, cp));
      return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
    }

    // How many moves away a forced checkmate is. For scores of 90000 and up, made by scoreToCp in engine.js.
    const mateMoves = cp => Math.max(1, Math.round((99000 - Math.abs(cp)) / 10));

    function formatEval(cp) {
      if (Math.abs(cp) === 99999) return cp > 0 ? '1-0' : '0-1'; // checkmate is on the board
      if (Math.abs(cp) >= 90000) return `${cp > 0 ? '+' : '-'}M${mateMoves(cp)}`;
      const val = (cp / 100);
      return (val > 0 ? '+' : '') + val.toFixed(1);
    }

    // A score that a theme can show on a light or dark plate, for the side that is ahead
    function scoreTag(score) {
      return `<span class="score" data-lead="${/^-|^0-1$/.test(score) ? 'b' : /^\+|^0\.0$|^1-0$/.test(score) ? 'w' : ''}">${score}</span>`;
    }

    // How strong this one game looked: the player's rating, raised or lowered by how far the accuracy was from what is
    // usual at that rating. ELO_TYPICAL is fitted to 145 Chess.com games reviewed here (depth 12, less the 1.3 points that depth 16 finds more); ELO_PER_POINT is our own estimate.
    // Accuracy alone says little about strength, so without a rating, or with only a few moves, there is no number.
    const ELO_TYPICAL = [67.4, 0.0053], ELO_PER_POINT = 20, ELO_MIN_MOVES = 10;
    function estimateElo(accuracy, rating, moves) {
      rating = parseInt(rating, 10);
      if (accuracy === null || !rating || moves < ELO_MIN_MOVES) return null;
      const elo = rating + ELO_PER_POINT * (accuracy - ELO_TYPICAL[0] - ELO_TYPICAL[1] * rating);
      return Math.round(Math.max(100, Math.min(3200, elo)) / 50) * 50;
    }

    // =========================================================================
    // 4. WEB AUDIO SOUND EFFECTS (Zero External Audio Files)
    // =========================================================================
    let audioCtx = null;

    function ensureAudio() {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    }

    function playSound(type) {
      if (state.settings.muted) return;
      ensureAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const notes = currentScene().sounds?.[type];
      if (notes) {
        for (const [wave, from, to, when, length, volume] of notes) {
          const note = audioCtx.createOscillator(), level = audioCtx.createGain(), start = now + when;
          note.connect(level); level.connect(audioCtx.destination);
          note.type = wave;
          note.frequency.setValueAtTime(from, start);
          note.frequency.exponentialRampToValueAtTime(to, start + length);
          level.gain.setValueAtTime(volume, start);
          level.gain.exponentialRampToValueAtTime(0.001, start + length);
          note.start(start); note.stop(start + length + 0.01);
        }
        return;
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'move') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.06);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now); osc.stop(now + 0.08);
      } else if (type === 'capture') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.09);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now); osc.stop(now + 0.11);
      } else if (type === 'check') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(720, now + 0.08);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now); osc.stop(now + 0.15);
      } else if (type === 'brilliant') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.06);
        osc.frequency.setValueAtTime(783.99, now + 0.12);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now); osc.stop(now + 0.32);
      } else if (type === 'error') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now); osc.stop(now + 0.16);
      }
    }

    // =========================================================================
    // 5. APP STATE
    // =========================================================================
    const state = {
      gameMeta: {
        white: 'White', whiteRating: '',
        black: 'Black', blackRating: '',
        result: '*', timeClass: 'rapid',
        opening: 'Starting Position'
      },
      moves: [],        // verbose chess.js move objects
      fens: [],         // fen[0] = start, fen[i] = after moves[i-1]
      analysis: [],     // analysis[i] for moves[i]
      currentPly: 0,    // 0 = start position
      flipped: false,
      showBestArrow: true,
      retryMode: false,
      retrySelectedSq: null,
      retryFeedback: null,
      retryLastSan: null,
      solvedBestFen: null,
      keyMomentFilter: 'all',
      settings: {
        theme: 'green',
        sfDepth: 16,
        depthChosen: true, // settings from before 4.38 lack this (see the start-up code at the end)
        showCoords: true,
        showLines: true,
        numLines: 1,
        animateMoves: true, // pieces glide (see motion.js)
        coachBox: 'side', // or 'clock' (see placeCoach)
        engine: 'lite', // or 'full', on computers that have downloaded it (see full-engine.js)
        engineSpeed: 'fast', // or 'normal', 'max'; used on computers only (see engineCopies)
        muted: false
      },
      friend: null,    // the game with a friend being played right now (see friend.js)
      trainer: null,   // the opening being trained right now (see trainer.js)
      vaultSeen: null, // ids of the Mistake Vault puzzles opened in this practice run
      playReviewMode: false,
      playReviewQueue: [],
      playReviewIdx: 0,
      playReviewSolved: {},
      playReviewHinted: {}, // mistakes where the best move was shown; they don't count as solved
      playReviewAttempts: 0,
      playReviewDone: false,
      autoPlayTimer: null,
      isAnalyzing: false,
      analysisToken: 0,
      fetchedGames: [],
      whiteAccuracy: null,
      blackAccuracy: null,
      charts: { mini: null, full: null },
    };
    resetExploreState();

    // =========================================================================
    // 6. HELPERS & UI UTILITIES
    // =========================================================================
    let toastTimer = null;
    function clean(v) { return String(v ?? '').replace(/[<>&"]/g, ''); }
    function moveNo(i) { return +((state.fens[i] || '').split(' ')[5]) || Math.floor(i / 2) + 1; }
    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
    }

    function setTab(tab) {
      document.body.dataset.tab = tab;
      document.querySelectorAll('.tabs [data-tab]').forEach(btn => {
        if (btn.dataset.tab === tab) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });
      document.getElementById('main').scrollTop = 0;
      document.querySelector('.col-side').scrollTop = 0;
      if (tab === 'stats' || tab === 'practice') renderStats();
      if (tab === 'practice') { renderMistakeVault(); renderTrainerCard(); }
      if (tab === 'stats') { renderWinRate(); renderLosses(); }
      if (tab === 'games') { renderFriendCard(); refreshChessGames(); }
      renderCharts();
      scrollMoveIntoView();
      if (state.friend) pauseIfBoardHidden();
    }

    function setListView(view) {
      document.body.dataset.list = view;
      document.querySelectorAll('[data-list-view]').forEach(b => b.classList.toggle('active', b.dataset.listView === view));
    }

    function squareToCoords(sq, flipped) {
      const file = sq.charCodeAt(0) - 97; // 0..7 (a..h)
      const rank = parseInt(sq[1], 10) - 1; // 0..7 (1..8)
      const col = flipped ? 7 - file : file;
      const row = flipped ? rank : 7 - rank;
      return { col, row };
    }

    function getCapturedSummary(fen) {
      const counts = { wp:0, wn:0, wb:0, wr:0, wq:0, bp:0, bn:0, bb:0, br:0, bq:0 };
      const start = { wp:8, wn:2, wb:2, wr:2, wq:1, bp:8, bn:2, bb:2, br:2, bq:1 };
      const placement = fen.split(' ')[0];
      for (const ch of placement) {
        if (/[pnbrq]/.test(ch)) counts['b' + ch]++;
        else if (/[PNBRQ]/.test(ch)) counts['w' + ch.toLowerCase()]++;
      }
      const wCap = [], bCap = [];
      let wMat = 0, bMat = 0;
      const vals = { p:1, n:3, b:3, r:5, q:9 };
      ['q','r','b','n','p'].forEach(t => {
        const bLost = Math.max(0, start['b' + t] - counts['b' + t]);
        const wLost = Math.max(0, start['w' + t] - counts['w' + t]);
        for (let i = 0; i < bLost; i++) wCap.push(capturedIcon('b' + t));
        for (let i = 0; i < wLost; i++) bCap.push(capturedIcon('w' + t));
        wMat += counts['w' + t] * vals[t];
        bMat += counts['b' + t] * vals[t];
      });
      const diff = wMat - bMat;
      return {
        whiteText: wCap.join('') + (diff > 0 ? `<span class="dim">+${diff}</span>` : ''),
        blackText: bCap.join('') + (diff < 0 ? `<span class="dim">+${Math.abs(diff)}</span>` : '')
      };
    }

    function buildCoachComment(move, info) {
      const cls = info.classification;
      const isWhite = move.color === 'w';
      const san = move.san;
      const bestSan = info.bestMove ? info.bestMove.san : null;

      if (cls === 'book') {
        const { opening } = state.gameMeta;
        return `A known opening move${/ Position$/.test(opening) ? '' : `, from the ${opening}`}.`;
      }
      if (san.includes('#')) {
        return `Checkmate! ${isWhite ? 'White' : 'Black'} seals the victory with ${san}.`;
      }
      // Checkmates come first: they matter more than the grade
      if (info.missedMate && info.mateIn <= 3) {
        const mate = info.mateIn === 1 ? 'was checkmate at once' : `was checkmate in ${info.mateIn}`;
        return info.missedMate === 'slower' ? `${san} still forces checkmate, but ${bestSan} ${mate}.` : `You had a forced win: ${bestSan} ${mate}.`;
      }
      if (info.intoMate) return `${san} lets ${isWhite ? 'Black' : 'White'} force checkmate.${bestSan ? ` ${bestSan} avoided it.` : ''}`;
      const own = currentScene().words?.[cls];
      if (own) return own(san, bestSan);
      if (cls === 'brilliant') {
        return `${san} is brilliant! It gives up material, and it works.`;
      }
      if (cls === 'great') {
        return `Great find! ${san} was the one move that mattered here.`;
      }
      if (cls === 'forced') {
        return `${san} was forced. It was the only legal move.`;
      }
      if (cls === 'tricky') {
        return `Tricky! ${isWhite ? 'Black' : 'White'} has few good answers${bestSan ? `, though ${bestSan} was stronger` : ''}.`;
      }
      if (cls === 'best') {
        if (!info.isTopMove && bestSan) return `${san} is as good as the best move, ${bestSan}.`;
        if (info.recapture) return `${san} is the best move, and takes back.`;
        if (info.wins > 0) return `${san} is the best move, and wins ${info.wins === 1 ? 'a pawn' : 'material'}.`;
        if (san.startsWith('O-O')) return `Castling is the best move here.`;
        return `${san} is the strongest move in this position.`;
      }
      if (cls === 'excellent') {
        return `${san} is very solid and nearly matches the engine's top choice${bestSan ? ` (${bestSan})` : ''}.`;
      }
      if (cls === 'good') {
        return `${san} is a playable move, though ${bestSan || 'another continuation'} was a little better.`;
      }
      if (cls === 'inaccuracy') {
        return `An inaccuracy. ${bestSan ? `${bestSan} was a stronger option here.` : 'A more active move was available.'}`;
      }
      if (cls === 'mistake') {
        return `A mistake that gives away a good part of your chances. Try finding a stronger move!`;
      }
      if (cls === 'miss') {
        return `You missed a big opportunity! ${bestSan ? `${bestSan} would have kept a winning position.` : 'There was a much stronger move.'}`;
      }
      if (cls === 'blunder') {
        return `Oh no, a blunder! This gives away a lot. ${bestSan ? `${bestSan} was much better.` : ''}`;
      }
      return `Played ${san}.`;
    }

    // =========================================================================
    // 7. PGN LOADER & ASYNC ANALYZER
    // =========================================================================
    // One string per game. A new game starts at the first header line after some moves.
    function splitPgn(text) {
      const games = [[]];
      let inMoves = false;
      for (const line of (text || '').split(/\r?\n/)) {
        const isHeader = /^\s*\[\w+\s+"/.test(line);
        if (isHeader && inMoves) { games.push([]); inMoves = false; }
        else if (!isHeader && line.trim()) inMoves = true;
        games[games.length - 1].push(line);
      }
      return games.map(g => g.join('\n').trim()).filter(Boolean);
    }

    function loadGameFromPgn(pgn, metaOverride = {}) {
      stopAutoPlay();
      pgn = splitPgn(pgn)[0] || '';
      const chess = new Chess();
      const ok = chess.load_pgn(pgn);
      if (!ok) {
        const start = chess.header().FEN;
        showToast(start && !Chess.validFen(start) ? 'That game starts from a position that is not valid.' : 'Could not parse that PGN. Please check the format.');
        return false;
      }
      const headers = chess.header() || {};
      if (headers.Variant && !/^(standard|normal|chess|from position)$/i.test(headers.Variant.trim())) {
        showToast(`${headers.Variant} games can't be reviewed, only standard chess.`);
        return false;
      }
      const history = chess.history({ verbose: true });
      if (history.length === 0) {
        showToast('That game has no moves to review.');
        return false;
      }

      // Build FEN sequence
      const replay = new Chess(headers.FEN);
      const fens = [replay.fen()];
      for (let i = 0; i < history.length; i++) {
        replay.move(history[i]);
        fens.push(replay.fen());
      }

      state.moves = history;
      state.pgn = pgn; state.drillId = state.vaultSeen = null;
      const clk = [...pgn.matchAll(/\[%clk (\d+):(\d+):([\d.]+)\]/g)].map(m => m[1] * 3600 + m[2] * 60 + +m[3]);
      const [base, inc = 0] = String(headers.TimeControl || '').split('+').map(Number);
      state.spent = clk.map((t, i) => { const prev = i > 1 ? clk[i - 2] : base; return prev ? Math.max(0, Math.round(prev - t + inc)) : null; });
      state.fens = fens;
      state.analysis = new Array(history.length).fill(null);
      state.currentPly = 0;
      state.retryMode = false;
      clearRetry();
      state.playReviewMode = false;
      state.playReviewQueue = [];
      state.playReviewIdx = 0;
      state.playReviewSolved = {};
      state.playReviewHinted = {};
      state.playReviewAttempts = 0;
      state.playReviewDone = false;
      resetExploreState();
      state.whiteAccuracy = null;
      state.blackAccuracy = null;

      if (state.friend) leaveFriendGame();
      if (state.trainer) leaveTraining();
      state.gameMeta = {
        mySide: headers.ReviewSide || '',
        white: metaOverride.white || headers.White || 'White',
        whiteRating: metaOverride.whiteRating || headers.WhiteElo || '',
        black: metaOverride.black || headers.Black || 'Black',
        blackRating: metaOverride.blackRating || headers.BlackElo || '',
        result: metaOverride.result || headers.Result || '*',
        timeClass: metaOverride.timeClass || headers.TimeControl || 'Standard',
        opening: openingOf(history.map(m => m.san), fens[0]).name
      };

      for (const k in state.gameMeta) state.gameMeta[k] = clean(state.gameMeta[k]);
      state.gameMeta.partial = chess.badToken; // the move where reading stopped, if it did
      // Someone else's game: its mistakes are not the user's
      state.gameMeta.others = !!metaOverride.others || (!!metaOverride.lookup && !!(myName('chess') || myName('lichess')) && !mySide());

      // Put the user's side at the bottom
      state.flipped = !!metaOverride.flipForBlack || mySide() === 'b';

      const saved = !state.gameMeta.partial && loadJsonLS(LS_GAMES_KEY, []).find(g => g.review && g.sig === gameSig());
      if (saved) showSavedReview(saved.review);
      renderAll();
      setTab('review');
      if (!saved) runFullAnalysis();
      return true;
    }

    function getMaterialDiff(fen) {
      const placement = fen.split(' ')[0];
      const v = { p:1, n:3, b:3, r:5, q:9 };
      let diff = 0;
      for (const ch of placement) {
        if (v[ch.toLowerCase()]) {
          diff += ch === ch.toUpperCase() ? v[ch.toLowerCase()] : -v[ch.toLowerCase()];
        }
      }
      return diff;
    }

    // =========================================================================
    // 8. RENDERING FUNCTIONS
    // =========================================================================
    function renderAll() {
      renderBoard();
      renderEvalBar();
      renderPlayerBars();
      renderCoachPanel();
      renderMovesTable();
      renderSummaryTab();
      renderKeyMoments();
      renderCharts();
    }

    // The position on screen: variation, solved puzzle, puzzle start, or the game itself
    function getDisplayFen() {
      if (state.explore.active) return getCurrentExploreFen();
      return state.solvedBestFen
        || state.fens[state.retryMode && state.currentPly > 0 ? state.currentPly - 1 : state.currentPly]
        || new Chess().fen();
    }

    function renderBoard() {
      const boardEl = document.getElementById('chessBoard');
      const arrowEl = document.getElementById('arrowLayer');
      boardEl.innerHTML = '';
      arrowEl.innerHTML = '';
      if (promotionFen && promotionFen !== getDisplayFen()) closePromotionPicker();

      const inExplore = state.explore.active;
      const exploreStep = inExplore && state.explore.idx >= 0 ? state.explore.history[state.explore.idx] : null;
      const usePreMoveFen = !inExplore && state.retryMode && state.currentPly > 0;
      const fen = getDisplayFen();
      const chess = new Chess(fen);
      const boardState = chess.board();
      const lastMove = inExplore
        ? (exploreStep || (state.explore.basePly > 0 ? state.moves[state.explore.basePly - 1] : null))
        : state.solvedBestFen
          ? null
          : (state.moves[state.currentPly - (usePreMoveFen ? 2 : 1)] || null);
      const moveInfo = state.currentPly > 0 ? state.analysis[state.currentPly - 1] : null;

      // Find king square if in check
      let checkSq = null;
      if (chess.in_check()) {
        const turnColor = chess.turn();
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = boardState[r][c];
            if (p && p.type === 'k' && p.color === turnColor) {
              checkSq = 'abcdefgh'[c] + (8 - r);
            }
          }
        }
      }

      // Legal move targets in retry mode OR free exploration mode
      let legalTargets = [];
      const activeSelectedSq = state.retryMode ? state.retrySelectedSq : state.explore.selectedSq;
      if (activeSelectedSq) {
        const targetFen = state.retryMode
          ? state.fens[state.currentPly - 1]
          : getCurrentExploreFen();
        const rChess = new Chess(targetFen);
        legalTargets = rChess.moves({ square: activeSelectedSq, verbose: true }).map(m => ({ to: m.to, capture: !!m.captured }));
      }

      // Render 64 squares
      for (let displayRow = 0; displayRow < 8; displayRow++) {
        for (let displayCol = 0; displayCol < 8; displayCol++) {
          const r = state.flipped ? 7 - displayRow : displayRow;
          const c = state.flipped ? 7 - displayCol : displayCol;
          const sqName = 'abcdefgh'[c] + (8 - r);
          const isLight = (r + c) % 2 === 0;

          const sqEl = document.createElement('div');
          sqEl.className = 'square ' + (isLight ? 'light' : 'dark');
          sqEl.dataset.square = sqName;

          if (lastMove && (sqName === lastMove.from || sqName === lastMove.to)) {
            sqEl.classList.add('last-move');
          }
          if (activeSelectedSq === sqName) {
            sqEl.classList.add('selected');
          }
          if (checkSq === sqName) {
            sqEl.classList.add('in-check');
          }

          // Coordinates
          if (displayCol === 0) {
            const rk = document.createElement('span');
            rk.className = 'coord-rank';
            rk.textContent = 8 - r;
            sqEl.appendChild(rk);
          }
          if (displayRow === 7) {
            const fl = document.createElement('span');
            fl.className = 'coord-file';
            fl.textContent = 'abcdefgh'[c];
            sqEl.appendChild(fl);
          }

          // Piece SVG
          const piece = boardState[r][c];
          if (piece) {
            const wrap = document.createElement('div');
            wrap.className = 'piece';
            wrap.innerHTML = PIECE_SVGS[piece.color + piece.type];
            sqEl.appendChild(wrap);
          }

          // Legal dots in retry mode
          const target = legalTargets.find(t => t.to === sqName);
          if (target) {
            const dot = document.createElement('div');
            dot.className = target.capture ? 'capture-ring' : 'move-dot';
            sqEl.appendChild(dot);
          }

          // Floating classification badge on destination square (hidden pre-move in Retry / Play Review)
          if (!inExplore && !usePreMoveFen && !state.solvedBestFen && lastMove && moveInfo && sqName === lastMove.to) {
            const meta = CLASS_META[moveInfo.classification];
            if (meta) {
              const badge = document.createElement('div');
              badge.className = 'move-badge';
              badge.dataset.cls = moveInfo.classification;
              badge.style.backgroundColor = meta.color;
              badge.textContent = meta.symbol;
              badge.title = meta.label;
              sqEl.appendChild(badge);
            }
          }

          sqEl.addEventListener('click', () => onSquareClick(sqName));
          sqEl.addEventListener('pointerdown', (ev) => startPieceDrag(ev, sqName, piece, chess.turn()));
          boardEl.appendChild(sqEl);
        }
      }

      // Draw engine best-move arrow in Explore mode (respects toggle!)
      if (inExplore && state.showBestArrow && state.explore.bestMove) {
        drawArrow(arrowEl, state.explore.bestMove.from, state.explore.bestMove.to, 'var(--arrow)');
      }

      // Draw Engine Best Move Arrow in Review mode (if enabled and played move wasn't best/book)
      if (!inExplore && state.showBestArrow && moveInfo && moveInfo.bestMove && !state.retryMode) {
        const played = lastMove;
        const best = moveInfo.bestMove;
        const isDifferent = !played || (best.from !== played.from || best.to !== played.to);
        if (isDifferent && moveInfo.classification !== 'book') {
          drawArrow(arrowEl, best.from, best.to, 'var(--arrow)');
        }
      }
      if (!inExplore && ((state.retryFeedback === 'hint' && state.showBestArrow) || state.solvedBestFen) && moveInfo && moveInfo.bestMove) {
        drawArrow(arrowEl, moveInfo.bestMove.from, moveInfo.bestMove.to, 'var(--cool)');
      }
      if (state.trainer) drawTrainerArrow(arrowEl);
      syncHintButtons();
      redrawDrawings(fen);
      animateBoard(fen);
    }

    function drawArrow(svgEl, fromSq, toSq, color) {
      const f = squareToCoords(fromSq, state.flipped);
      const t = squareToCoords(toSq, state.flipped);
      const x1 = f.col * 100 + 50;
      const y1 = f.row * 100 + 50;
      const x2 = t.col * 100 + 50;
      const y2 = t.row * 100 + 50;

      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLen = 30;
      const endX = x2 - Math.cos(angle) * 20;
      const endY = y2 - Math.sin(angle) * 20;

      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      const markerId = 'arrow-' + color.replace(/\W/g, '');
      defs.innerHTML = `<marker id="${markerId}" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 Z" style="fill:${color}"/></marker>`;
      svgEl.appendChild(defs);

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', x1);
      line.setAttribute('y1', y1);
      line.setAttribute('x2', endX);
      line.setAttribute('y2', endY);
      line.style.stroke = color;
      line.setAttribute('stroke-width', '18');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('opacity', 0.92);
      line.setAttribute('marker-end', `url(#${markerId})`);
      const stripe = line.cloneNode();
      stripe.removeAttribute('marker-end');
      stripe.removeAttribute('stroke-linecap');
      stripe.setAttribute('stroke-dasharray', '13 13');
      stripe.style.stroke = 'var(--arrow-stripe)';
      svgEl.append(line, stripe);
    }

    function renderEvalBar() {
      let cp = 0;
      if (state.explore.active && state.explore.evalCp !== null) {
        cp = state.explore.evalCp;
      } else if (state.currentPly > 0 && state.analysis[state.currentPly - 1]) {
        cp = state.analysis[state.currentPly - 1].evalAfter;
      } else if (state.fens[state.currentPly]) {
        cp = getMaterialDiff(state.fens[state.currentPly]) * 100; // placeholder until Stockfish scores it
      }

      const wp = cpToWinPct(cp);
      const topPct = state.flipped ? wp : (100 - wp);

      const fillTop = document.getElementById('evalFillTop');
      const fillBot = document.getElementById('evalFillBottom');
      fillTop.style.height = `${Math.max(4, Math.min(96, topPct))}%`;
      const white = 'var(--eval-white)', black = 'var(--eval-black)';
      fillTop.style.background = state.flipped ? white : black;
      fillBot.style.background = state.flipped ? black : white;

      const scoreText = formatEval(cp).replace(/^[+-]M/, 'M'); // the bar is narrow, and its color shows who mates
      const topEl = document.getElementById('evalScoreTop');
      const botEl = document.getElementById('evalScoreBottom');

      if (cp >= 0) {
        botEl.textContent = state.flipped ? '' : scoreText;
        topEl.textContent = state.flipped ? scoreText : '';
      } else {
        topEl.textContent = state.flipped ? '' : scoreText;
        botEl.textContent = state.flipped ? scoreText : '';
      }
      botEl.style.color = state.flipped ? white : black;
      topEl.style.color = state.flipped ? black : white;
    }

    function renderPlayerBars() {
      const fen = getDisplayFen();
      const cap = getCapturedSummary(fen);
      const wAcc = state.whiteAccuracy !== null ? `${state.whiteAccuracy.toFixed(1)}%` : '--%';
      const bAcc = state.blackAccuracy !== null ? `${state.blackAccuracy.toFixed(1)}%` : '--%';

      const whiteInfo = { side: 'w', name: state.gameMeta.white, rating: state.gameMeta.whiteRating, acc: wAcc, cap: cap.whiteText };
      const blackInfo = { side: 'b', name: state.gameMeta.black, rating: state.gameMeta.blackRating, acc: bAcc, cap: cap.blackText };

      [['top', state.flipped ? whiteInfo : blackInfo], ['bottom', state.flipped ? blackInfo : whiteInfo]].forEach(([pos, p]) => {
        document.getElementById(pos + 'PlayerBar').dataset.side = p.side;
        document.getElementById(pos + 'PlayerName').textContent = p.name;
        document.getElementById(pos + 'PlayerRating').textContent = p.rating;
        document.getElementById(pos + 'AccuracyBadge').textContent = p.acc;
        document.getElementById(pos + 'Captured').innerHTML = p.cap;
      });
      if (state.friend) renderFriendClocks();
      if (state.trainer) ['top', 'bottom'].forEach(pos => { document.getElementById(pos + 'AccuracyBadge').textContent = ''; });

      document.getElementById('openingNameLabel').textContent = state.gameMeta.opening;
      document.getElementById('gameResultBadge').textContent = state.gameMeta.result === '*' ? '' : state.gameMeta.result;

      document.getElementById('revWhiteAcc').textContent = state.whiteAccuracy !== null ? state.whiteAccuracy.toFixed(1) : '--';
      document.getElementById('revBlackAcc').textContent = state.blackAccuracy !== null ? state.blackAccuracy.toFixed(1) : '--';
      document.getElementById('revWhiteName').textContent = state.gameMeta.white;
      document.getElementById('revBlackName').textContent = state.gameMeta.black;
      document.getElementById('revEloPair').textContent =
        [['w', state.whiteAccuracy, state.gameMeta.whiteRating], ['b', state.blackAccuracy, state.gameMeta.blackRating]]
          .map(([color, acc, rating]) => estimateElo(acc, rating, state.moves.filter(m => m.color === color).length) ?? '--').join(' / ');
    }

    // The user's own account names. Looking up another player doesn't change them.
    const ME_KEYS = { chess: 'kr_last_user', lichess: 'kr_lichess_user' };
    function myName(site) {
      try { return (localStorage.getItem(ME_KEYS[site]) || '').toLowerCase(); } catch (_) { return ''; }
    }
    function setMyName(site, name) {
      try { localStorage.setItem(ME_KEYS[site], name); } catch (_) {}
    }

    // Which side the user played ('w' or 'b'), or null if neither name is theirs
    function mySide() {
      if (state.gameMeta.mySide) return state.gameMeta.mySide; // a game with a friend
      const mine = [myName('chess'), myName('lichess')].filter(Boolean);
      if (mine.includes(state.gameMeta.white.toLowerCase())) return 'w';
      if (mine.includes(state.gameMeta.black.toLowerCase())) return 'b';
      return null;
    }
    // Skips the opponent's moves. If we can't tell who the user is, both sides count.
    function isMyMove(i) {
      const side = mySide();
      return !side || state.moves[i].color === side;
    }

    function getMistakePlies() {
      const list = [];
      for (let i = 0; i < state.analysis.length; i++) {
        const info = state.analysis[i];
        if (info && info.bestMove && ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(info.classification) && isMyMove(i)) {
          list.push(i + 1);
        }
      }
      return list;
    }

    function updatePlayReviewCard() {
      const btn = document.getElementById('btnStartPlayReview');
      const badge = document.getElementById('playReviewBadge');
      const sub = document.getElementById('playReviewSubtitle');
      if (!btn || !badge || !sub) return;

      const mistakes = state.playReviewMode ? state.playReviewQueue : getMistakePlies();
      const total = mistakes.length;
      const solvedCount = mistakes.filter(p => state.playReviewSolved[p]).length;

      if (total > 0) {
        badge.textContent = `${solvedCount}/${total}`;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }

      if (state.playReviewMode) {
        btn.textContent = state.playReviewDone ? 'Replay' : 'Exit';
        sub.textContent = state.playReviewDone
          ? `Session complete — ${solvedCount}/${total} solved!`
          : `Mistake ${Math.min(state.playReviewIdx + 1, total)} of ${total} • Tap a piece to move.`;
      } else {
        btn.textContent = 'Start';
        sub.textContent = total > 0
          ? `${total} mistake${total === 1 ? '' : 's'} to practice finding the best move.`
          : 'Practice finding the best move at each mistake.';
      }
    }

    // =========================================================================
    // TACTICAL MOTIF DETECTOR (Plain-English Callouts)
    // =========================================================================
    const PIECE_VALS = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
    const PIECE_NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

    function getAttackedSquaresBy(chessObj, color) {
      const attacked = {};
      const board = chessObj.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (!p || p.color !== color) continue;
          const from = 'abcdefgh'[c] + (8 - r);
          const moves = chessObj.moves({ square: from, verbose: true });
          moves.forEach(m => {
            if (!attacked[m.to]) attacked[m.to] = [];
            attacked[m.to].push({ from, piece: p.type });
          });
        }
      }
      return attacked;
    }

    function detectTacticalMotifs(fenBefore, move, info) {
      const motifs = [];
      if (!info || !move) return motifs;
      try {
        const cAfter = new Chess(new Chess(fenBefore).fen());
        const mv = cAfter.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });
        if (!mv) return motifs;

        const evAfter = info.evalAfter || 0;
        const evBefore = info.evalBefore || 0;
        const isWeak = ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(info.classification);
        const opp = mv.color === 'w' ? 'b' : 'w';

        // 1. Mate motifs
        const before = mv.color === 'w' ? evBefore : -evBefore; // for the player who moved
        if (info.missedMate === 'lost' && (info.mateIn <= 3 || isWeak)) {
          motifs.push({ label: 'Missed mate', kind: 'danger' });
        }
        if (Math.abs(evAfter) >= 90000) {
          const winnerIsMover = (mv.color === 'w' && evAfter > 0) || (mv.color === 'b' && evAfter < 0);
          if (winnerIsMover) motifs.push({ label: mv.san.includes('#') ? 'Checkmate!' : `Mate in ${mateMoves(evAfter)}`, kind: 'win' });
          else if (before > -90000) motifs.push({ label: 'Allows mate', kind: 'danger' }); // not if it was coming anyway
        }

        // 2. Promotion
        if (mv.promotion) {
          motifs.push({ label: `Promotes to ${PIECE_NAMES[mv.promotion] || 'queen'}`, kind: 'win' });
        }

        // 3. Check & back-rank check
        if (cAfter.in_check()) {
          const rank = mv.to[1];
          const isBackRank = (mv.color === 'w' && rank === '8') || (mv.color === 'b' && rank === '1');
          motifs.push({ label: isBackRank ? 'Back-rank check' : 'Check', kind: 'tactic' });
        }

        // 4. Fork detection (piece moved attacks 2+ valuable enemy pieces or king + piece)
        const board = cAfter.board();
        const attackMoves = [];
        try {
          const tmpFen = cAfter.fen().split(' ');
          tmpFen[1] = mv.color;
          const tmpC = new Chess(tmpFen.join(' '));
          if (!tmpC.in_check()) {
            const raw = tmpC.moves({ square: mv.to, verbose: true });
            raw.forEach(rm => {
              const target = cAfter.get(rm.to);
              if (target && target.color === opp) {
                if (PIECE_VALS[target.type] >= PIECE_VALS[mv.piece] || target.type === 'k' || target.type === 'r' || target.type === 'q') {
                  attackMoves.push(target);
                }
              }
            });
          }
        } catch (_) {}
        if (attackMoves.length >= 2) {
          const names = [...new Set(attackMoves.slice(0, 2).map(t => PIECE_NAMES[t.type]))];
          motifs.push({ label: `Fork (${names.join(' + ')})`, kind: isWeak ? 'danger' : 'tactic' });
        }

        // 5. A piece the opponent can win, counting what takes back and what this move took. An even trade is not a hanging piece.
        if (isWeak && info.afterLine && info.afterLine[0] && info.afterLine[0].san && info.afterLine[0].san.includes('x')) {
          const capSq = info.afterLine[0].to;
          const victim = cAfter.get(capSq);
          if (victim && victim.color === mv.color && PIECE_VALS[victim.type] >= 3 && exchange(cAfter, capSq) - (PIECE_VALS[mv.captured] || 0) >= 2) {
            motifs.push({ label: `Hangs ${PIECE_NAMES[victim.type]}`, kind: 'danger' });
          }
        } else if (isWeak && (info.cpLoss || 0) >= 250 && motifs.length === 0) {
          motifs.push({ label: `Drops ${(info.cpLoss / 100).toFixed(1)} eval`, kind: 'danger' });
        }

        // 6. Big gain / tactic found
        if (!isWeak && info.classification === 'brilliant') {
          motifs.push({ label: 'Sacrifice', kind: 'win' });
        } else if (!isWeak && info.classification === 'great') {
          motifs.push({ label: 'Only good move', kind: 'win' });
        }
      } catch (_) {}
      return motifs.slice(0, 3);
    }

    // =========================================================================
    // CLIPBOARD & ANNOTATED PGN EXPORT
    // =========================================================================
    function copyTextSafe(text, okMsg) {
      const done = () => showToast(okMsg);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, okMsg));
      } else {
        fallbackCopy(text, okMsg);
      }
    }
    function fallbackCopy(text, okMsg) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(okMsg);
      } catch (_) {
        showToast('Could not copy to clipboard');
      }
    }

    function buildExportPgn() {
      const m = state.gameMeta || {};
      const headers = [
        `[Event "${m.event || 'KnightReview Analysis'}"]`,
        `[White "${m.white || 'White'}"]`,
        `[Black "${m.black || 'Black'}"]`,
        `[Result "${m.result || '*'}"]`
      ];
      let body = '';
      const start = state.fens[0];
      if (start !== new Chess().fen()) headers.push('[SetUp "1"]', `[FEN "${start}"]`);
      for (let i = 0; i < state.moves.length; i++) {
        const mv = state.moves[i];
        if (mv.color === 'w') body += `${moveNo(i)}. `;
        else if (i === 0) body += `${moveNo(i)}... `;
        body += mv.san;
        const a = state.analysis[i];
        if (a) body += ({ brilliant: '!!', great: '!', tricky: '!?', inaccuracy: '?!', mistake: '?', miss: '?', blunder: '??' }[a.classification] || '') + ` { ${formatEval(a.evalAfter)} }`;
        if (state.explore.active && state.explore.basePly === i && state.explore.history.length > 0) {
          const varStr = state.explore.history.map((s, k) => {
            const pfx = s.color === 'w' ? `${s.moveNum}. ` : (k === 0 ? `${s.moveNum}... ` : '');
            return pfx + s.san;
          }).join(' ');
          body += ` (${varStr})`;
        }
        body += ' ';
      }
      body += (m.result || '*');
      return headers.join('\n') + '\n\n' + body.trim();
    }

    // =========================================================================
    // SAVED GAMES LIBRARY & MISTAKE VAULT (localStorage)
    // =========================================================================
    const LS_GAMES_KEY = 'kr_saved_games_v1';
    const LS_VAULT_KEY = 'kr_mistake_vault_v1';
    const LS_REMOVED_KEY = 'kr_vault_removed_v1'; // ids of mistakes the user took out of the vault, so they don't come back
    const LS_SETTINGS_KEY = 'kr_settings_v1';

    function loadJsonLS(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (_) { return fallback; }
    }
    function saveJsonLS(key, val) {
      // When storage is full, the oldest saved games lose their engine results and are reviewed again when opened
      const text = JSON.stringify(val), games = key === LS_GAMES_KEY ? val : null;
      for (;;) {
        try { localStorage.setItem(key, games ? JSON.stringify(games) : text); return true; } catch (_) {}
        const all = games || loadJsonLS(LS_GAMES_KEY, []), oldest = all.findLast(g => g.review);
        if (!oldest) return false;
        delete oldest.review;
        if (!games) try { localStorage.setItem(LS_GAMES_KEY, JSON.stringify(all)); } catch (_) { return false; }
      }
    }

    function saveGames(games) {
      const ok = saveJsonLS(LS_GAMES_KEY, games.slice(0, 100));
      if (!ok) showToast('Storage is full, so this could not be saved.');
      return ok;
    }

    const gameSig = () => `${state.gameMeta.white}|${state.gameMeta.black}|${state.moves.map(m => m.san).join('')}`;

    // gameSig for a game that isn't open, read from its text. Checks are left out, because some sites don't write them.
    const plainSig = sig => sig.replace(/[+#]/g, '');
    function pgnMoves(pgn) {
      let moves = pgn.replace(/^\s*\[\w+\s+".*$/gm, '').replace(/\{[^}]*\}|;.*$/gm, ' ');
      for (let before; before !== moves;) { before = moves; moves = moves.replace(/\([^()]*\)/g, ' '); } // variations, inner ones first
      return moves.replace(/\$\d+|\d+\.+|1-0|0-1|1\/2-1\/2|[*!?]/g, ' ').trim().split(/\s+/);
    }
    const pgnSig = (pgn, white, black) => plainSig(`${clean(white)}|${clean(black)}|${pgnMoves(pgn).join('')}`);
    // A side that made no moves has no accuracy
    const isReviewed = g => g.whiteAcc !== null || g.blackAcc !== null;
    // Puts a tick on the listed games that have been reviewed. Rows carry their game's signature in data-sig.
    function markReviewedGames() {
      const done = new Set(loadJsonLS(LS_GAMES_KEY, []).filter(isReviewed).map(g => plainSig(g.sig)));
      document.querySelectorAll('#tab-games .item[data-sig]').forEach(row => row.classList.toggle('is-reviewed', done.has(row.dataset.sig)));
    }

    // review: the engine's results (see packReview in engine.js), or nothing if the game isn't reviewed yet
    function saveCurrentGameToLibrary(review) {
      if (!state.moves.length || !state.pgn || state.gameMeta.partial) return;
      const games = loadJsonLS(LS_GAMES_KEY, []);
      const sig = gameSig(), others = state.gameMeta.others, reviewed = state.whiteAccuracy !== null || state.blackAccuracy !== null;
      if (!reviewed && games.some(g => g.sig === sig && isReviewed(g))) return; // keep the reviewed one
      const filtered = games.filter(g => g.sig !== sig);
      filtered.unshift({
        sig,
        white: state.gameMeta.white || 'White',
        black: state.gameMeta.black || 'Black',
        result: state.gameMeta.result || '*',
        whiteAcc: state.whiteAccuracy,
        blackAcc: state.blackAccuracy,
        pgn: state.pgn,
        savedAt: Date.now(), opening: state.gameMeta.opening,
        ...(others && { others }), ...(review && { review }),
        ...(reviewed && !others && { phases: phaseCounts(), tactics: tacticCounts() }) // only once it is reviewed
      });
      const side = savedGameSide(filtered[0]);
      if (review && !others && side && isLostGame(filtered[0], side)) filtered[0].why = lossOf(filtered[0], side) || undefined;
      saveGames(filtered);
      renderSavedLibrary();
    }

    // Only the first move of each engine line is needed to accept near-equal answers
    function vaultTopLines(topLines) {
      return (topLines || []).map(t => ({ cp: t.cp, line: t.line.slice(0, 1) }));
    }

    function saveMistakesToVault() {
      if (!state.moves.length || state.gameMeta.others || state.gameMeta.partial) return;
      const vault = loadJsonLS(LS_VAULT_KEY, []);
      const existingIds = new Set([...vault.map(v => v.id), ...loadJsonLS(LS_REMOVED_KEY, [])]);
      let added = 0;
      state.analysis.forEach((info, idx) => {
        if (!info || !info.bestMove) return;
        if (!['mistake', 'blunder', 'miss'].includes(info.classification) || !isMyMove(idx)) return;
        const fenBefore = state.fens[idx];
        const mv = state.moves[idx];
        const id = `${fenBefore.split(' ').slice(0, 2).join('_')}_${mv.from}${mv.to}`;
        if (existingIds.has(id)) return;
        vault.unshift({
          id,
          title: `${state.gameMeta.white} vs ${state.gameMeta.black}`,
          ply: idx + 1,
          moveNum: moveNo(idx),
          color: mv.color,
          playedSan: mv.san,
          classification: info.classification,
          bestMove: info.bestMove,
          evalBefore: info.evalBefore,
          topLines: vaultTopLines(info.topLines),
          fenBefore, box: 0, due: Date.now()
        });
        existingIds.add(id);
        added++;
      });
      if (added > 0) {
        saveJsonLS(LS_VAULT_KEY, vault.slice(0, 500));
        renderMistakeVault();
      }
    }

    function forgetMistakes(ids) {
      saveJsonLS(LS_VAULT_KEY, loadJsonLS(LS_VAULT_KEY, []).filter(v => !ids.includes(v.id)));
      saveJsonLS(LS_REMOVED_KEY, [...new Set([...ids, ...loadJsonLS(LS_REMOVED_KEY, [])])].slice(0, 2000));
      renderMistakeVault();
    }

    function renderSavedLibrary() {
      markReviewedGames();
      const list = document.getElementById('savedGamesList');
      const count = document.getElementById('savedGamesCount');
      if (!list) return;
      const games = loadJsonLS(LS_GAMES_KEY, []);
      if (count) count.textContent = `${games.length} saved`;
      if (!games.length) {
        list.innerHTML = '<div class="empty">Games you review are saved here.</div>';
        return;
      }
      list.innerHTML = '';
      games.forEach(g => {
        const row = document.createElement('div');
        row.className = 'item';
        const accTxt = isReviewed(g) ? [g.whiteAcc, g.blackAcc].map(a => a ? `${a.toFixed(0)}%` : '--').join(' / ') : 'Not reviewed yet';
        row.innerHTML = `
          <button type="button">
            <span>${g.white} vs ${g.black}</span><span class="end">${g.result === '*' ? '' : g.result}</span>
            <span class="dim">${isReviewed(g) ? '<i class="tick" role="img" aria-label="Reviewed"></i> ' : ''}${g.opening || ''}</span><span class="end dim">${accTxt}</span>
          </button>
          <button type="button" class="remove" aria-label="Remove ${g.white} vs ${g.black}">&times;</button>
        `;
        row.children[0].addEventListener('click', () => {
          loadGameFromPgn(g.pgn, { white: g.white, black: g.black, result: g.result, others: g.others });
        });
        row.children[1].addEventListener('click', () => {
          const all = loadJsonLS(LS_GAMES_KEY, []);
          saveJsonLS(LS_GAMES_KEY, all.filter(x => x.sig !== g.sig));
          renderSavedLibrary();
        });
        list.appendChild(row);
      });
    }

    function dueLabel(due) {
      const days = Math.ceil(((due || 0) - Date.now()) / 864e5);
      return days <= 0 ? 'Due now' : days === 1 ? 'Due tomorrow' : `Due in ${days} days`;
    }

    function renderMistakeVault() {
      const list = document.getElementById('mistakeVaultList');
      const count = document.getElementById('vaultCountLabel');
      if (!list) return;
      const vault = loadJsonLS(LS_VAULT_KEY, []);
      if (count) count.textContent = `${vault.length} saved`;
      if (!vault.length) {
        list.innerHTML = '<div class="empty">Your mistakes from reviewed games are saved here.</div>';
        return;
      }
      list.innerHTML = '';
      vault.forEach(v => {
        const meta = CLASS_META[v.classification] || CLASS_META.mistake;
        const row = document.createElement('div');
        row.className = 'item';
        row.innerHTML = `
          <button type="button">
            <span>${v.moveNum}${v.color === 'b' ? '...' : '.'} ${clean(v.playedSan)}</span><span class="end q" data-cls="${v.classification}">${meta.label}</span>
            <span class="dim">${clean(v.title)}</span><span class="end dim">${dueLabel(v.due)}</span>
          </button>
          <button type="button" class="remove" aria-label="Remove this mistake">&times;</button>
        `;
        row.children[0].addEventListener('click', () => {
          startVaultPractice(v);
        });
        row.children[1].addEventListener('click', () => {
          forgetMistakes([v.id]);
        });
        list.appendChild(row);
      });
    }

    // =========================================================================
    // SETTINGS & THEME APPLICATION
    // =========================================================================
    // Phones and tablets always run one copy of Stockfish. An iPad calls itself a Mac, but has a touch screen.
    function isComputer() {
      const ua = navigator.userAgent;
      return matchMedia('(pointer: fine)').matches && !/iPhone|iPad|iPod|Android|Mobile/.test(ua)
        && !(ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
    }

    // How many copies of Stockfish share a review
    function engineCopies() {
      const speed = state.settings.engineSpeed;
      if (speed === 'normal' || !isComputer()) return 1;
      const cores = navigator.hardwareConcurrency || 4;
      const copies = speed === 'max' ? Math.min(15, cores - 1) : Math.min(8, Math.floor(cores / 2));
      return Math.max(1, copies);
    }

    function applySettings() {
      const s = state.settings;
      document.body.classList.toggle('hide-coords', !s.showCoords);
      document.getElementById('btnToggleMute').textContent = `Sound: ${s.muted ? 'off' : 'on'}`;
      s.sfDepth = parseInt(s.sfDepth, 10) || 16;

      const slider = document.getElementById('sfDepthSlider');
      const depthVal = document.getElementById('sfDepthValue');
      const coords = document.getElementById('toggleCoords');
      const showLines = document.getElementById('toggleShowLines');
      if (slider) slider.value = s.sfDepth;
      if (depthVal) depthVal.textContent = `d${s.sfDepth}`;
      if (coords) coords.checked = !!s.showCoords;
      if (showLines) showLines.checked = !!s.showLines;
      document.getElementById('toggleAnimate').checked = s.animateMoves !== false;
      document.querySelectorAll('#numLinesButtons [data-num-lines]').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.numLines, 10) === (s.numLines || 1));
      });
      document.querySelectorAll('#themeSwatches .btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === s.theme);
      });
      // The coach's box grows with the number of engine lines (see --more in styles.css)
      if (s.showLines && s.numLines > 1) document.documentElement.dataset.lines = Math.min(3, s.numLines);
      else delete document.documentElement.dataset.lines;
      document.getElementById('engineSpeedSetting').classList.toggle('hidden', !isComputer());
      document.querySelectorAll('#engineSpeedButtons [data-speed]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.speed === (['normal', 'max'].includes(s.engineSpeed) ? s.engineSpeed : 'fast'));
      });
      document.querySelectorAll('#coachBoxButtons [data-coach-box]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.coachBox === (s.coachBox === 'clock' ? 'clock' : 'side'));
      });
      fullEngine.render();
      placeCoach();
      renderEngineLines();
    }

    // Upright on a big screen, the coach's box is either split in two (side) or moved up next to the clock (clock).
    // Also called by checkClock in index.html, because only some screens have room next to the clock.
    function placeCoach() {
      const d = document.documentElement;
      d.dataset.coach = state.settings.coachBox === 'clock' && d.classList.contains('clock-room') ? 'clock' : 'side';
    }

    // =========================================================================
    // PROMOTION PICKER
    // =========================================================================
    let promotionFen = null; // the position the picker was opened on
    function closePromotionPicker() {
      const overlay = document.getElementById('promoOverlay');
      overlay.classList.add('hidden');
      overlay.innerHTML = '';
      promotionFen = null;
    }

    // Tapping beside the pieces, pressing Escape, or going to another position (see renderBoard) cancels
    function showPromotionPicker(color, onPick) {
      const overlay = document.getElementById('promoOverlay');
      overlay.innerHTML = `<div class="promo-card">${['q', 'r', 'b', 'n'].map(p => `<button type="button" class="promo-btn" data-promo="${p}" aria-label="Promote to ${PIECE_NAMES[p]}">${PIECE_SVGS[color + p]}</button>`).join('')}</div>`;
      overlay.classList.remove('hidden');
      promotionFen = getDisplayFen();
      overlay.onclick = closePromotionPicker;
      overlay.querySelectorAll('[data-promo]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          closePromotionPicker();
          onPick(btn.dataset.promo);
        });
      });
    }

    function needsPromotion(chessObj, from, to) {
      return chessObj.moves({ square: from, verbose: true }).some(m => m.to === to && m.promotion);
    }

    function renderCoachPanel() {
      if (state.friend) return renderFriendPanel();
      if (state.trainer) return renderTrainerPanel();
      let quality = '', grade = '';
      let headline = state.moves.length ? 'Ready to review' : 'No game loaded';
      let text = state.moves.length
        ? (state.gameMeta.partial ? `Only the first ${state.moves.length} move${state.moves.length === 1 ? '' : 's'} could be read. Reading stopped at "${state.gameMeta.partial}", so this review won't be saved.` : 'Tap Next or pick any move to see engine insights.')
        : 'Open Games to load one, or move the pieces to explore.';
      let evalStr = '0.0';
      let showActions = false;
      let showRetryBtn = true;
      let showHintBtn = true;
      let showNextBtn = false;
      let showExitBtn = false;
      let nextBtnLabel = 'Next mistake';

      if (state.explore.active) {
        const step = state.explore.idx >= 0 ? state.explore.history[state.explore.idx] : null;
        headline = step ? `Exploring ${step.san}` : 'Analysis Board';
        if (state.explore.analyzing) {
          text = 'Analyzing your variation with Stockfish...';
          evalStr = '...';
        } else if (state.explore.evalCp !== null) {
          const baseInfo = state.explore.basePly > 0 ? state.analysis[state.explore.basePly - 1] : null;
          const baseCp = baseInfo ? baseInfo.evalAfter : null;
          evalStr = formatEval(state.explore.evalCp);
          const diffStr = baseCp !== null
            ? ` (game was ${formatEval(baseCp)})`
            : '';
          const bestTxt = state.explore.bestMove ? ` Best reply: ${state.explore.bestMove.san}.` : '';
          text = `Eval: ${evalStr}${diffStr}.${bestTxt} Keep tapping pieces to explore deeper.`;
        } else {
          text = 'Tap any piece to make moves and explore variations.';
        }
        showActions = true;
        showRetryBtn = false;
        showHintBtn = false;
        showNextBtn = true;
        nextBtnLabel = 'Back to game';
        showExitBtn = state.explore.idx >= 0;
      } else if (state.playReviewMode && state.playReviewDone) {
        const total = state.playReviewQueue.length;
        const solved = state.playReviewQueue.filter(p => state.playReviewSolved[p]).length;
        const hinted = state.playReviewQueue.some(p => state.playReviewHinted[p]);
        headline = `Practice Complete (${solved}/${total})`;
        text = solved === total && total > 0
          ? 'Perfect run! You found every stronger move in this game.'
          : `You solved ${solved} of ${total} mistakes${hinted ? ' without seeing the best move' : ''}. Tap Replay to run through them again!`;
        evalStr = `${solved}/${total}`;
        showActions = true;
        showRetryBtn = false;
        showHintBtn = false;
        showNextBtn = true;
        nextBtnLabel = 'Replay';
        showExitBtn = true;
      } else if (state.currentPly > 0) {
        const move = state.moves[state.currentPly - 1];
        const info = state.analysis[state.currentPly - 1];
        if (info) {
          const meta = CLASS_META[info.classification] || CLASS_META.good;
          const sideToMove = move.color === 'w' ? 'White' : 'Black';
          if (state.playReviewMode) {
            const total = state.playReviewQueue.length;
            const posLabel = `${state.playReviewIdx + 1}/${total}`;
            if (state.retryFeedback === 'correct') {
              headline = `Found it! (${posLabel})`;
              text = `${info.bestMove ? info.bestMove.san : 'That'} is the engine's top move instead of ${move.san}.`;
              showRetryBtn = false;
              showHintBtn = false;
              nextBtnLabel = state.playReviewIdx + 1 < total ? 'Next' : 'Finish';
            } else {
              headline = `Play ${sideToMove} (${posLabel})`;
              if (state.retryFeedback === 'game_mistake') {
                text = `That's the ${meta.label.toLowerCase()} played in the game (${move.san}). Try finding a stronger move!`;
              } else if (state.retryFeedback === 'wrong') {
                const hintNudge = state.playReviewAttempts >= 2 ? ' Need a nudge? Show the best move.' : '';
                text = `${state.retryLastSan || 'That move'} isn't the best move. Try again!${hintNudge}`;
              } else if (state.retryFeedback === 'hint') {
                text = 'The arrow shows the best move. Play it on the board!';
              } else {
                text = `Move ${Math.ceil(state.currentPly / 2)} was a ${meta.label.toLowerCase()} (${move.san}). Tap a piece on the board to find the better move!`;
              }
              showRetryBtn = false;
              showHintBtn = true;
              nextBtnLabel = state.playReviewIdx + 1 < total ? 'Skip' : 'Finish';
            }
            evalStr = formatEval(info.evalBefore);
            showActions = true;
            showNextBtn = true;
            showExitBtn = true;
          } else {
            headline = `${moveNo(state.currentPly - 1)}${move.color === 'b' ? '...' : '.'} ${move.san}`;
            quality = info.classification;
            if (state.retryFeedback === 'correct') {
              text = `Awesome! ${info.bestMove ? info.bestMove.san : 'That move'} beats ${move.san} here!`;
            } else if (state.retryMode) {
              text = state.retryFeedback === 'wrong'
                ? `${state.retryLastSan || 'Not quite!'} isn't best — try a stronger move.`
                : state.retryFeedback === 'game_mistake'
                  ? `That's the ${meta.label.toLowerCase()} played in the game. Try something stronger!`
                  : 'Your turn! Tap a piece on the board to find a better move.';
            } else {
              text = buildCoachComment(move, info);
            }
            evalStr = formatEval(info.evalAfter);
            grade = meta.label;
            showActions = ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(info.classification);
            if (inVaultPuzzle()) {
              const solved = state.retryFeedback === 'correct';
              showRetryBtn = false;
              showHintBtn = !solved;
              showNextBtn = true;
              nextBtnLabel = !nextVaultPuzzle() ? 'Finish' : solved ? 'Next mistake' : 'Skip';
            }
          }
        } else {
          headline = `Move ${Math.ceil(state.currentPly / 2)}: ${move.san}`;
          text = state.isAnalyzing ? 'Analyzing this move...' : 'Tap Re-analyze to evaluate this game.';
        }
      }

      const show = (id, on) => document.getElementById(id).classList.toggle('hidden', !on);
      document.getElementById('coachHeadline').textContent = headline;
      document.getElementById('coachText').textContent = text;
      const chip = document.getElementById('coachEvalChip');
      chip.innerHTML = (grade ? `<span class="grade">${grade}<span class="comma">, </span></span>` : '') + scoreTag(evalStr);
      // The same badge as on the board (hidden in themes with scenery)
      const badge = document.getElementById('coachBadge'), mark = CLASS_META[quality];
      badge.classList.toggle('hidden', !mark);
      if (mark) {
        badge.textContent = mark.symbol;
        badge.style.background = mark.color;
        badge.style.color = contrast('#ffffff', mark.color) >= 3 ? '#ffffff' : '#1b1b1b';
      }
      chip.dataset.cls = quality;
      document.getElementById('coachActionRow').inert = !showActions;
      show('coachActionRow', showActions);
      show('btnOpenGames', !state.moves.length && !state.explore.active);
      show('btnRetryMove', showRetryBtn);
      show('btnShowBestLine', showHintBtn);
      show('btnNextMistake', showNextBtn);
      show('btnExitPlayReview', showExitBtn);
      document.getElementById('btnNextMistake').textContent = nextBtnLabel;
      document.getElementById('btnExitPlayReview').textContent = state.explore.active ? 'Undo' : 'Exit';

      // Plain-English tactical motif tags (hidden during pre-move retry)
      const motifs = state.currentPly > 0 && !state.retryMode && !state.explore.active && state.analysis[state.currentPly - 1]
        ? detectTacticalMotifs(state.fens[state.currentPly - 1], state.moves[state.currentPly - 1], state.analysis[state.currentPly - 1]) : [];
      document.getElementById('coachMotifs').innerHTML = motifs.map(m => `<span class="motif ${m.kind}">${m.label}</span>`).join('');
      show('coachMotifs', motifs.length > 0);

      // Render interactive engine PV lines (hidden during pre-move retry so we don't spoil puzzles)
      renderEngineLines();
      updatePlayReviewCard();
    }

    // Tapping an engine-line move opens that position in the lab
    function toggleLinePreview(kind, idx) {
      const inLab = state.explore.active;
      const k = kind.startsWith('top') ? parseInt(kind.slice(3), 10) : 0;
      const info = inLab ? state.explore : state.analysis[state.currentPly - 1];
      if (!info) return;
      const top = info.topLines && info.topLines[k];
      const line = kind === 'after' ? info.afterLine : top ? top.line : (inLab ? info.pvLine : info.bestLine);
      if (!line || !line[idx] || !line[idx].fenAfter) return;
      const steps = line.slice(0, idx + 1).map(x => ({ ...x }));
      const returnPly = inLab ? state.explore.returnPly : state.currentPly;
      const basePly = inLab ? state.explore.basePly : (kind === 'after' ? state.currentPly : state.currentPly - 1);
      const history = inLab ? state.explore.history.slice(0, state.explore.idx + 1).concat(steps) : steps;
      resetExploreState();
      state.retryMode = false;
      Object.assign(state.explore, { active: true, basePly, returnPly, history, idx: history.length - 1 });
      playSound('move');
      renderBoard(); renderPlayerBars(); renderCoachPanel(); renderMovesTable();
      evaluateExplorePosition();
    }

    function renderEngineLines() {
      const box = document.getElementById('coachLines');

      const info = state.currentPly > 0 ? state.analysis[state.currentPly - 1] : null;
      const move = state.currentPly > 0 ? state.moves[state.currentPly - 1] : null;
      if (state.explore.active) {
        const ex = state.explore;
        const pv = Array.isArray(ex.pvLine) ? ex.pvLine : [];
        const topLines = Array.isArray(ex.topLines) ? ex.topLines : [];
        const hasHistory = ex.history && ex.history.length > 0;
        if (!state.settings.showLines || (!hasHistory && !pv.length && !topLines.length)) {
          box.classList.add('hidden');
          return;
        }
        let markup = '';
        if (hasHistory) {
          markup += `<div class="line"><span class="line-tag">Your line</span><div>`;
          ex.history.forEach((step, idx) => {
            const activeCls = idx === ex.idx ? 'active' : '';
            const prefix = step.color === 'w' ? `${step.moveNum}.` : (idx === 0 ? `${step.moveNum}...` : '');
            markup += `<button type="button" class="${activeCls}" data-ex-idx="${idx}"><span class="no">${prefix}</span>${step.san}</button>`;
          });
          markup += `</div></div>`;
        }
        const displayLines = topLines.length ? topLines : (pv.length ? [{ cp: ex.evalCp, line: pv }] : []);
        displayLines.slice(0, state.settings.numLines || 1).forEach((tl, li) => {
          const lineArr = tl.line || [];
          if (!lineArr.length) return;
          const tagTxt = `Line ${li + 1}`;
          markup += `<div class="line"><span class="line-tag${li === 0 ? ' best' : ' other'}"><span class="tag-name">${li === 0 ? 'Best' : tagTxt} </span>${tl.cp != null ? scoreTag(formatEval(tl.cp)) : ''}</span><div>`;
          lineArr.slice(0, 5).forEach((step, idx) => {
            const prefix = step.color === 'w' ? `${step.moveNum}.` : (idx === 0 ? `${step.moveNum}...` : '');
            markup += `<button type="button" ${ex.analyzing ? 'disabled ' : ''}data-ex-line="${li}" data-ex-play="${idx}" title="Play this move in your line"><span class="no">${prefix}</span>${step.san}</button>`;
          });
          markup += `</div></div>`;
        });
        box.innerHTML = markup;
        box.classList.remove('hidden');
        const current = box.querySelector('[data-ex-idx].active');
        if (current) current.parentElement.scrollTop = current.offsetTop - current.parentElement.offsetTop; // a long line scrolls in the coach's box
        box.querySelectorAll('[data-ex-idx]').forEach(btn => {
          btn.addEventListener('click', () => {
            const targetIdx = parseInt(btn.dataset.exIdx, 10);
            state.explore.idx = targetIdx;
            state.explore.selectedSq = null;
            renderBoard();
            evaluateExplorePosition();
          });
        });
        box.querySelectorAll('[data-ex-play]').forEach(btn => {
          btn.addEventListener('click', () => {
            const lineIdx = parseInt(btn.dataset.exLine || '0', 10);
            const pvIdx = parseInt(btn.dataset.exPlay, 10);
            const sourceLine = (state.explore.topLines && state.explore.topLines[lineIdx] && state.explore.topLines[lineIdx].line)
              ? state.explore.topLines[lineIdx].line
              : (state.explore.pvLine || []);
            const slice = sourceLine.slice(0, pvIdx + 1);
            if (!slice.length) return;
            state.explore.history = state.explore.history.slice(0, state.explore.idx + 1);
            slice.forEach(s => {
              state.explore.history.push(s);
            });
            state.explore.idx = state.explore.history.length - 1;
            state.explore.selectedSq = null;
            playSound('move');
            renderBoard();
            evaluateExplorePosition();
          });
        });
        return;
      }

      const hideLines = !state.settings.showLines || !info || !move || state.retryMode || (state.playReviewMode && state.playReviewDone);

      if (hideLines) {
        box.classList.add('hidden');
        return;
      }

      const isWeak = ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(info.classification);
      const afterLine = Array.isArray(info.afterLine) ? info.afterLine : [];
      const bestLine = Array.isArray(info.bestLine) ? info.bestLine : (info.bestMove ? [{ from: info.bestMove.from, to: info.bestMove.to, san: info.bestMove.san, moveNum: Math.ceil(state.currentPly / 2), color: move.color, fenAfter: null }] : []);

      const rows = [];
      const limit = Math.max(1, Math.min(3, parseInt(state.settings.numLines, 10) || 1));
      if (isWeak && afterLine.length > 0) {
        rows.push({ kind: 'after', tag: 'Played', evalStr: formatEval(info.evalAfter), line: afterLine });
      }
      const reviewTopLines = Array.isArray(info.topLines) && info.topLines.length ? info.topLines : (bestLine.length ? [{ cp: info.evalBefore, line: bestLine }] : []);
      reviewTopLines.slice(0, limit).forEach((tl, li) => {
        if (!tl.line || !tl.line.length) return;
        const tag = li === 0 ? 'Best' : `Line ${li + 1}`;
        rows.push({ kind: 'best', lineKey: `top${li}`, tag, evalStr: formatEval(tl.cp !== undefined ? tl.cp : info.evalBefore), line: tl.line });
      });

      if (!rows.length) {
        box.classList.add('hidden');
        return;
      }

      const buildHtml = () => {
        let out = '';
        rows.forEach(row => {
          out += `<div class="line"><span class="line-tag ${row.kind}${row.tag.startsWith('Line') ? ' other' : ''}"><span class="tag-name">${row.tag} </span>${scoreTag(row.evalStr)}</span><div>`;
          const key = row.lineKey || row.kind;
          row.line.forEach((step, idx) => {
            const prefix = step.color === 'w' ? `${step.moveNum}.` : (idx === 0 ? `${step.moveNum}...` : '');
            const disabledAttr = step.fenAfter ? '' : 'disabled style="cursor:default;opacity:0.85;"';
            out += `<button type="button" data-pv-kind="${key}" data-pv-idx="${idx}" ${disabledAttr}><span class="no">${prefix}</span>${step.san}</button>`;
          });
          out += `</div></div>`;
        });
        return out;
      };

      box.innerHTML = buildHtml();
      box.classList.remove('hidden');
      box.querySelectorAll('[data-pv-kind]').forEach(btn => {
        btn.addEventListener('click', () => toggleLinePreview(btn.dataset.pvKind, parseInt(btn.dataset.pvIdx, 10)));
      });
    }

    function renderMovesTable() {
      const container = document.getElementById('movesTable');
      container.innerHTML = '';
      document.getElementById('moveCountLabel').textContent = state.moves.length ? `${Math.ceil(state.moves.length / 2)} moves` : '';

      const off = state.fens[0] && state.fens[0].split(' ')[1] === 'b' ? 1 : 0;
      for (let i = -off; i < state.moves.length; i += 2) {
        const row = document.createElement('div');
        row.className = 'move-row';

        const num = document.createElement('span');
        num.className = 'dim';
        num.textContent = `${moveNo(Math.max(0, i))}.`;
        row.appendChild(num);

        // White move
        row.appendChild(i < 0 ? document.createElement('div') : makeMoveCell(i));
        // Black move
        if (i + 1 < state.moves.length) {
          row.appendChild(makeMoveCell(i + 1));
        } else {
          row.appendChild(document.createElement('div'));
        }
        container.appendChild(row);
      }
      scrollMoveIntoView();
    }

    // Keep the current move visible when the list has its own scroll area
    function scrollMoveIntoView() {
      const box = document.getElementById('listScroll'), cell = box.querySelector('.move-cell.active');
      const stepped = box.dataset.ply !== String(state.currentPly);
      box.dataset.ply = state.currentPly;
      if (!cell || box.scrollHeight <= box.clientHeight) return;
      const b = box.getBoundingClientRect(), c = cell.getBoundingClientRect();
      // Follow every step, but leave the list where it is when the same move is drawn again
      if (stepped || c.top < b.top || c.bottom > b.bottom) {
        box.scrollTo({ top: box.scrollTop + c.top - b.top - b.height / 3, behavior: motionOn() ? 'smooth' : 'auto' });
      }
    }

    function makeMoveCell(idx) {
      const move = state.moves[idx];
      const info = state.analysis[idx];
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'move-cell' + (state.currentPly === idx + 1 ? ' active' : '');
      if (info) cell.dataset.cls = info.classification;
      const meta = info ? CLASS_META[info.classification] : null;
      cell.innerHTML = `<span>${move.san}</span>${state.spent && state.spent[idx] != null ? `<small>${state.spent[idx]}s</small>` : ''}${meta ? `<span class="sym" title="${meta.label}">${meta.symbol}</span>` : ''}`;
      cell.addEventListener('click', () => { goToPly(idx + 1); document.getElementById('main').scrollTop = 0; });
      return cell;
    }

    function renderKeyMoments() {
      const list = document.getElementById('keyMomentsList');
      list.innerHTML = '';
      const moments = [];
      const filter = state.keyMomentFilter || 'all';
      state.analysis.forEach((info, i) => {
        if (!info) return;
        const c = info.classification;
        if (filter === 'all') {
          if (['brilliant', 'great', 'tricky', 'miss', 'blunder', 'mistake'].includes(c)) {
            moments.push({ idx: i, move: state.moves[i], info });
          }
        } else if (filter === 'mistake') {
          if (c === 'mistake' || c === 'miss') moments.push({ idx: i, move: state.moves[i], info });
        } else if (c === filter) {
          moments.push({ idx: i, move: state.moves[i], info });
        }
      });

      if (moments.length === 0) {
        list.innerHTML = `<div class="empty">${state.isAnalyzing ? 'Finding key moments...' : 'No major blunders or brilliancies detected.'}</div>`;
        return;
      }

      moments.forEach(({ idx, move, info }) => {
        const row = document.createElement('div');
        row.className = 'item';
        row.innerHTML = `<button type="button">
          <span>${moveNo(idx)}${move.color === 'b' ? '...' : '.'} ${move.san}</span><span class="end q" data-cls="${info.classification}">${CLASS_META[info.classification].label}</span>
          <span class="dim">${move.color === 'w' ? state.gameMeta.white : state.gameMeta.black}</span><span class="end dim">${formatEval(info.evalAfter)}</span>
        </button>`;
        row.firstElementChild.addEventListener('click', () => { goToPly(idx + 1); document.getElementById('main').scrollTop = 0; });
        list.appendChild(row);
      });
    }

    function renderSummaryTab() {
      const box = document.getElementById('classificationBreakdown');
      box.innerHTML = '';

      const order = ['brilliant', 'great', 'tricky', 'best', 'excellent', 'good', 'book', 'forced', 'inaccuracy', 'mistake', 'miss', 'blunder'];
      const wCounts = {}, bCounts = {};
      order.forEach(k => { wCounts[k] = 0; bCounts[k] = 0; });

      state.analysis.forEach((info, i) => {
        if (!info) return;
        if (state.moves[i].color === 'w') wCounts[info.classification]++;
        else bCounts[info.classification]++;
      });

      order.forEach(key => {
        const meta = CLASS_META[key];
        const row = document.createElement('div');
        row.className = 'break-row';
        row.dataset.cls = key;
        row.innerHTML = `<span class="q">${meta.symbol}</span><span>${meta.label}</span><span>${wCounts[key]}</span><span class="dim">${bCounts[key]}</span>`;
        box.appendChild(row);
      });

      document.getElementById('statTimeControl').textContent = (state.gameMeta.timeClass || '--').toUpperCase();
      document.getElementById('statTotalMoves').textContent = Math.ceil(state.moves.length / 2);
      document.getElementById('statElo').textContent = `${state.gameMeta.whiteRating || '--'} / ${state.gameMeta.blackRating || '--'}`;
    }

    function renderCharts() {
      const css = getComputedStyle(document.documentElement), color = v => css.getPropertyValue('--' + v).trim();
      const labels = ['0'];
      const data = [0];
      for (let i = 0; i < state.moves.length; i++) {
        const info = state.analysis[i];
        labels.push(`${moveNo(i)}${state.moves[i].color === 'b' ? '...' : '.'}${state.moves[i].san}`);
        const cp = info ? info.evalAfter : 0;
        const val = Math.max(-10, Math.min(10, cp / 100));
        data.push(val);
      }

      // Build live variation overlay dataset when exploring
      const exploreOverlay = new Array(labels.length).fill(null);
      if (state.explore.active && state.explore.evalCp !== null) {
        const baseIdx = Math.max(0, Math.min(labels.length - 1, state.explore.basePly));
        const varIdx = Math.max(0, Math.min(labels.length - 1, baseIdx + Math.max(0, state.explore.idx + 1)));
        exploreOverlay[baseIdx] = data[baseIdx];
        exploreOverlay[varIdx] = Math.max(-10, Math.min(10, state.explore.evalCp / 100));
      }

      ['mini', 'full'].forEach(mode => {
        const canvasId = mode === 'mini' ? 'evalChartMini' : 'evalChartFull';
        const canvas = document.getElementById(canvasId);
        if (typeof Chart === 'undefined' || !canvas.parentNode.clientWidth) return; // hidden right now

        if (state.charts[mode]) {
          state.charts[mode].data.labels = labels;
          state.charts[mode].data.datasets[0].data = data;
          if (state.charts[mode].data.datasets[1]) {
            state.charts[mode].data.datasets[1].data = exploreOverlay;
          }
          state.charts[mode].update('none');
          return;
        }

        state.charts[mode] = new Chart(canvas, {
          type: 'line',
          plugins: [{
            id: 'currentMove',
            afterDraw: ch => {
              const pt = ch.getDatasetMeta(0).data[state.currentPly], a = ch.chartArea;
              if (!pt || !state.moves.length) return;
              ch.ctx.fillStyle = color('text');
              ch.ctx.fillRect(pt.x - 1, a.top, 2, a.bottom - a.top);
            }
          }],
          data: {
            labels,
            datasets: [{
              label: 'Eval',
              data,
              borderColor: color('graph'),
              borderWidth: 2,
              pointRadius: mode === 'full' ? 2.5 : 0,
              pointHoverRadius: 5,
              tension: 0.25,
              fill: {
                target: 'origin',
                above: color('graph') + '73',
                below: color('active')
              }
            }, {
              label: 'Your line',
              data: exploreOverlay,
              borderColor: color('cool'),
              borderWidth: 2.5,
              borderDash: [4, 3],
              pointRadius: 4,
              pointBackgroundColor: color('cool'),
              spanGaps: true,
              fill: false
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            interaction: { intersect: false, mode: 'index' },
            onClick: (_, elements) => {
              if (elements && elements.length > 0) {
                goToPly(elements[0].index);
              }
            },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: ctx => `Eval: ${ctx.parsed.y > 0 ? '+' : ''}${ctx.parsed.y.toFixed(1)}`
                }
              }
            },
            scales: {
              x: { display: false },
              y: {
                min: -10,
                max: 10,
                grid: { color: color('line') + '80' },
                ticks: { display: mode === 'full', color: color('dim'), font: { size: 10 } }
              }
            }
          }
        });
      });
    }

    // =========================================================================
    // 9. NAVIGATION, RETRY MODE & INTERACTIONS
    // =========================================================================
    // Practice hides the best-move arrow; put the user's own setting back
    function restoreArrow() {
      if (state.arrowPref !== undefined) { state.showBestArrow = state.arrowPref; state.arrowPref = undefined; }
    }

    function goToPly(ply) {
      restoreArrow();
      const clamped = Math.max(0, Math.min(state.moves.length, ply));
      if (clamped === state.currentPly && !state.retryMode && !state.playReviewMode && !state.explore.active && !state.solvedBestFen) return;
      // Going to a move ends practice
      if (state.playReviewMode && !state.playReviewDone) showToast('Practice stopped.');
      state.playReviewMode = state.playReviewDone = false;
      clearDragGhosts();
      state.retryMode = false;
      clearRetry();
      resetExploreState();
      state.currentPly = clamped;

      if (clamped > 0) {
        gradeVault(false); // leaving a vault puzzle this way shows its answer
        const m = state.moves[clamped - 1];
        const info = state.analysis[clamped - 1];
        if (info && info.classification === 'brilliant') playSound('brilliant');
        else if (m.san.includes('+') || m.san.includes('#')) playSound('check');
        else if (m.captured) playSound('capture');
        else playSound('move');
      }

      renderBoard();
      renderEvalBar();
      renderPlayerBars();
      renderCoachPanel();
      renderMovesTable();
      if (state.charts.mini) state.charts.mini.draw();
    }

    function stepBack() {
      if (state.explore.active) undoExploreMove();
      else if (state.playReviewMode && !state.playReviewDone) goToPlayReviewIndex(Math.max(0, state.playReviewIdx - 1));
      else goToPly(state.currentPly - 1);
    }

    function stepForward() {
      if (state.autoPlayTimer) stopAutoPlay();
      else if (state.explore.active) stepExploreForward();
      else if (state.playReviewMode && !state.playReviewDone) advancePlayReview();
      else if (inVaultPuzzle()) advanceVault();
      else goToPly(state.currentPly + 1);
    }

    function flipBoard() {
      state.flipped = !state.flipped;
      renderBoard(); renderEvalBar(); renderPlayerBars();
    }

    function stopAutoPlay() {
      if (state.autoPlayTimer) {
        clearInterval(state.autoPlayTimer);
        state.autoPlayTimer = null;
        setNextIcon('arrow-right', 'Next move');
      }
    }

    // While auto-play runs, the Next button becomes Pause
    function setNextIcon(icon, label) {
      const btn = document.getElementById('btnNext');
      btn.innerHTML = `<i data-lucide="${icon}"></i>`;
      btn.setAttribute('aria-label', label);
      btn.title = label;
      renderIcons();
    }

    function toggleAutoPlay() {
      if (state.friend || state.trainer) return;
      if (state.autoPlayTimer) {
        stopAutoPlay();
        return;
      }
      setTab('review');
      setNextIcon('pause', 'Pause auto-play');
      state.autoPlayTimer = setInterval(() => {
        if (state.currentPly < state.moves.length) {
          goToPly(state.currentPly + 1);
        } else {
          stopAutoPlay();
        }
      }, 950);
    }

    function clearRetry() {
      state.retrySelectedSq = state.retryFeedback = state.retryLastSan = state.solvedBestFen = null;
    }

    function startRetryMode() {
      if (state.currentPly === 0) return;
      stopAutoPlay();
      resetExploreState();
      state.retryMode = true;
      clearRetry();
      state.arrowPref ??= state.showBestArrow; state.showBestArrow = false;
      clearDragGhosts();
      renderBoard();
      renderPlayerBars();
      renderCoachPanel();
      showToast('Tap a piece to find the better move!');
    }

    function startPlayReview() {
      if (state.friend) return showToast('Finish your game first, then review it.');
      if (state.trainer) closeTraining();
      if (state.isAnalyzing) return showToast('Wait for the review to finish first.');
      stopAutoPlay();
      const mistakes = getMistakePlies();
      if (!mistakes.length) {
        showToast('Clean game — no mistakes to practice!');
        return;
      }
      setTab('review');
      resetExploreState();
      state.playReviewMode = true;
      state.playReviewQueue = mistakes;
      state.playReviewSolved = {};
      state.playReviewHinted = {};
      state.playReviewDone = false;
      goToPlayReviewIndex(0);
    }

    function stopPlayReview() {
      gradeVault(false); // the coach shows the answer once practice stops
      state.playReviewMode = false;
      state.playReviewDone = false;
      state.retryMode = false;
      clearRetry();
      restoreArrow();
      renderBoard();
      renderEvalBar();
      renderPlayerBars();
      renderCoachPanel();
      renderMovesTable();
    }

    function goToPlayReviewIndex(idx) {
      if (!state.playReviewQueue.length) return;
      if (idx >= state.playReviewQueue.length) {
        state.playReviewDone = true;
        state.retryMode = false;
        state.retrySelectedSq = null;
        state.solvedBestFen = null;
        renderBoard();
        renderCoachPanel();
        playSound('brilliant');
        return;
      }
      state.playReviewIdx = idx;
      state.playReviewAttempts = 0;
      state.playReviewDone = false;
      const ply = state.playReviewQueue[idx];
      state.currentPly = ply;
      state.retryMode = true;
      clearRetry();
      state.arrowPref ??= state.showBestArrow; state.showBestArrow = false;
      renderBoard();
      renderEvalBar();
      renderPlayerBars();
      renderCoachPanel();
      renderMovesTable();
      showToast(`Mistake ${idx + 1}/${state.playReviewQueue.length}: find the better move!`);
    }

    function advancePlayReview() {
      if (state.playReviewDone) {
        startPlayReview();
        return;
      }
      goToPlayReviewIndex(state.playReviewIdx + 1);
    }

    function resetExploreState() {
      state.vsEngine = null;
      state.explore = {
        active: false,
        basePly: state.currentPly || 0,
        history: [],
        idx: -1,
        selectedSq: null,
        evalCp: null,
        bestMove: null,
        pvLine: [],
        topLines: [],
        engineLabel: '',
        analyzing: false,
        token: (state.explore ? state.explore.token + 1 : 1)
      };
    }

    function getCurrentExploreFen() {
      if (state.explore.active && state.explore.idx >= 0 && state.explore.history[state.explore.idx]) {
        return state.explore.history[state.explore.idx].fenAfter;
      }
      if (!state.explore.active && state.solvedBestFen) return state.solvedBestFen;
      return state.fens[state.explore.active ? state.explore.basePly : state.currentPly] || new Chess().fen();
    }

    function exitExploreMode() {
      const targetPly = state.explore.active ? (state.explore.returnPly ?? state.explore.basePly) : state.currentPly;
      resetExploreState();
      state.currentPly = targetPly;
      renderBoard();
      renderEvalBar();
      renderPlayerBars();
      renderCharts();
      renderCoachPanel();
      renderMovesTable();
    }

    function undoExploreMove() {
      if (!state.explore.active) return;
      if (state.explore.idx > 0) {
        state.explore.idx -= 1;
        state.explore.selectedSq = null;
        renderBoard();
        evaluateExplorePosition();
      } else {
        const engineSide = state.vsEngine; // taking back the first move doesn't end a game against the engine
        exitExploreMode();
        state.vsEngine = engineSide;
      }
    }

    function stepExploreForward() {
      if (!state.explore.active) return;
      if (state.explore.idx + 1 < state.explore.history.length) {
        state.explore.idx += 1;
        state.explore.selectedSq = null;
        playSound('move');
        renderBoard();
        evaluateExplorePosition();
      }
    }

    async function evaluateExplorePosition() {
      if (!state.explore.active) return;
      const token = ++state.explore.token;
      const fen = getCurrentExploreFen();
      const c = new Chess(fen);
      state.explore.bestMove = null;
      if (c.in_checkmate()) {
        state.explore.evalCp = c.turn() === 'w' ? -99999 : 99999;
        state.explore.pvLine = state.explore.topLines = [];
        state.explore.analyzing = false;
        state.explore.engineLabel = 'Mate';
        renderEvalBar(); renderBoard(); renderCoachPanel();
        return;
      }
      if (c.in_draw() || c.in_stalemate()) {
        state.explore.evalCp = 0;
        state.explore.pvLine = state.explore.topLines = [];
        state.explore.analyzing = false;
        state.explore.engineLabel = 'Draw';
        renderEvalBar(); renderBoard(); renderCoachPanel();
        return;
      }

      state.explore.analyzing = true;
      renderCoachPanel();

      let res;
      try { res = await window.evaluateCustomPosition(fen); }
      catch (err) { console.warn('Could not analyze this position:', err); }
      if (token !== state.explore.token || !state.explore.active) return;
      state.explore.analyzing = false;
      if (!res) {
        state.explore.evalCp = state.explore.bestMove = null;
        state.explore.pvLine = state.explore.topLines = [];
        renderEvalBar(); renderBoard(); renderCoachPanel();
        showToast('Stockfish is not available right now.');
        return;
      }
      state.explore.evalCp = res.cp;
      state.explore.bestMove = res.bestMove;
      state.explore.pvLine = res.pvLine;
      state.explore.topLines = res.topLines;
      state.explore.engineLabel = `Stockfish d${res.depth}`;
      renderEvalBar(); renderBoard(); renderPlayerBars(); renderCoachPanel(); renderCharts();
      engineReply();
    }

    function onSquareClick(sqName, promo) {
      // Free Explore / Analysis Board mode whenever NOT in Retry / Play the Review
      if (!state.retryMode) {
        if (state.friend && !friendCanMove()) return;
        if (state.trainer && !trainerCanMove()) return;
        const curFen = getCurrentExploreFen();
        const chess = new Chess(curFen);
        const sel = state.explore.selectedSq;

        if (!sel) {
          const piece = chess.get(sqName);
          if (piece && piece.color === chess.turn()) {
            state.explore.selectedSq = sqName;
            renderBoard();
          }
          return;
        }

        if (sel === sqName) {
          state.explore.selectedSq = null;
          renderBoard();
          return;
        }

        const moveNum = parseInt(chess.fen().split(' ')[5], 10) || 1;
        const turnColor = chess.turn();
        const commitExploreMove = (promo) => {
          const c2 = new Chess(curFen);
          const attempt = c2.move({ from: sel, to: sqName, promotion: promo || 'q' });
          if (!attempt) {
            const p = c2.get(sqName);
            state.explore.selectedSq = (p && p.color === c2.turn()) ? sqName : null;
            renderBoard();
            return;
          }
          if (state.friend) return playFriendMove({ from: sel, to: sqName, promotion: promo });
          if (state.trainer) return playTrainingMove({ from: sel, to: sqName, promotion: promo });
          stopAutoPlay();
          if (!state.explore.active) {
            state.explore.active = true;
            state.explore.basePly = state.currentPly;
            state.explore.history = [];
            if (state.solvedBestFen) { // carry on from the solved puzzle, not from the move played in the game
              state.explore.returnPly = state.currentPly;
              state.explore.basePly = state.currentPly - 1;
              state.explore.history = [{ ...state.solvedStep }];
            }
          } else {
            state.explore.history = state.explore.history.slice(0, state.explore.idx + 1);
          }
          state.explore.history.push({
            from: attempt.from,
            to: attempt.to,
            san: attempt.san,
            fenAfter: c2.fen(),
            moveNum,
            color: turnColor
          });
          state.explore.idx = state.explore.history.length - 1;
          state.explore.selectedSq = null;
          if (attempt.san.includes('+') || attempt.san.includes('#')) playSound('check');
          else if (attempt.captured) playSound('capture');
          else playSound('move');
          renderBoard();
          evaluateExplorePosition();
        };
        if (needsPromotion(chess, sel, sqName)) {
          showPromotionPicker(turnColor, commitExploreMove);
          return;
        }
        commitExploreMove('q');
        return;
      }

      if (state.currentPly === 0) return;

      const fenBefore = state.fens[state.currentPly - 1];
      const info = state.analysis[state.currentPly - 1];
      const gameMove = state.moves[state.currentPly - 1];
      const chess = new Chess(fenBefore);

      if (!state.retrySelectedSq) {
        const piece = chess.get(sqName);
        if (piece && piece.color === chess.turn()) {
          state.retrySelectedSq = sqName;
          renderBoard();
        }
        return;
      }

      if (state.retrySelectedSq === sqName) {
        state.retrySelectedSq = null;
        renderBoard();
        return;
      }

      if (!promo && needsPromotion(chess, state.retrySelectedSq, sqName)) {
        showPromotionPicker(chess.turn(), p => onSquareClick(sqName, p));
        return;
      }
      const attempt = chess.move({ from: state.retrySelectedSq, to: sqName, promotion: promo || 'q' });
      if (!attempt) {
        const p = chess.get(sqName);
        state.retrySelectedSq = (p && p.color === chess.turn()) ? sqName : null;
        renderBoard();
        return;
      }

      const win = cp => gameMove.color === 'w' ? cpToWinPct(cp) : 100 - cpToWinPct(cp);
      const isBest = !!info && ((info.bestMove && attempt.san === info.bestMove.san) ||
        (info.topLines || []).some(t => t.line[0].san === attempt.san && win(info.evalBefore) - win(t.cp) <= 2));
      gradeVault(isBest);
      const isGameMistake = gameMove && attempt.from === gameMove.from && attempt.to === gameMove.to;

      if (isBest) {
        playSound('brilliant');
        state.retryFeedback = 'correct';
        state.retryMode = false;
        state.retrySelectedSq = null;
        state.solvedBestFen = chess.fen();
        state.solvedStep = { from: attempt.from, to: attempt.to, san: attempt.san, fenAfter: chess.fen(), color: attempt.color, moveNum: +fenBefore.split(' ')[5] || 1 };
        if (state.playReviewMode) {
          state.playReviewSolved[state.currentPly] = !state.playReviewHinted[state.currentPly];
        }
        showToast(`Great find! ${attempt.san} is a top move.`);
      } else {
        playSound('error');
        state.retryLastSan = attempt.san;
        state.retryFeedback = isGameMistake ? 'game_mistake' : 'wrong';
        state.retrySelectedSq = null;
        if (state.playReviewMode) state.playReviewAttempts++;
        showToast(isGameMistake
          ? `${attempt.san} was the mistake in the game. Try again!`
          : `${attempt.san} isn't best. Try again!`);
      }
      renderBoard();
      renderPlayerBars();
      renderCoachPanel();
    }

    // =========================================================================
    // 10. CHESS.COM PUBLIC API IMPORT
    // =========================================================================
    // Games already fetched are kept on the device: the user's last list, shown right away the next time, and finished
    // months, which no longer change. Not in localStorage, where saved reviews need the room.
    const CHESS_STORE = 'chesscom-games', CHESS_SHOWN = 30;
    // Seconds between checks for a game that isn't there yet. Chess.com hands out copies that can be many minutes old.
    const CHESS_CHECKS = [60, 60, 60, 120, 120, 180, 300, 300, 300, 300];
    const chessCom = { run: 0, busy: false, manual: false, user: '', at: 0, timer: null, abort: null };

    async function chessKept(key, value) {
      try {
        const store = await caches.open(CHESS_STORE), at = 'kept?' + encodeURIComponent(key);
        if (value === undefined) return await (await store.match(at))?.json();
        await store.delete(at); // so that keys() lists the newest last
        await store.put(at, new Response(JSON.stringify(value)));
        const months = (await store.keys()).filter(r => r.url.includes('kept?http'));
        await Promise.all(months.slice(0, -4).map(r => store.delete(r)));
      } catch (_) {}
    }

    async function chessJson(url) {
      const abort = chessCom.abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 30000);
      try {
        const res = await fetch(url, { cache: 'no-cache', signal: abort.signal }); // ask, even if the browser has a copy
        if (!res.ok) throw Object.assign(new Error(`Chess.com returned error ${res.status}. Try again in a minute.`), { status: res.status });
        return await res.json();
      } catch (e) {
        if (e.status) throw e;
        throw new Error(abort.signal.aborted ? 'Chess.com is taking too long to answer.' : 'Could not reach Chess.com.');
      } finally {
        clearTimeout(timer);
      }
    }

    async function chessMonth(url) {
      const [year, month] = url.split('/').slice(-2).map(Number);
      const finished = Date.now() > Date.UTC(year, month, 3); // the 3rd of the month after, so late games are in
      const kept = finished && await chessKept(url);
      if (kept) return kept;
      const games = (await chessJson(url)).games || [];
      if (finished) await chessKept(url, games);
      return games;
    }

    async function chessGames(user) {
      const player = `https://api.chess.com/pub/player/${encodeURIComponent(user)}/games/`;
      let months;
      try {
        months = (await chessJson(player + 'archives')).archives || [];
      } catch (e) {
        throw e.status === 404 ? new Error(`Player "${user}" not found on Chess.com.`) : e;
      }
      if (!months.length) throw new Error(`No public games found for "${user}".`);
      let all = [];
      // The list of months can be old too, and miss a month that has just begun
      const now = new Date().toISOString().slice(0, 7).replace('-', '/');
      if (!months[months.length - 1].endsWith(now)) all = await chessMonth(player + now).catch(() => []);
      // The latest 1-2 months, so there are plenty of games
      for (const url of months.slice(-2).reverse()) {
        if (all.length >= 25) break;
        all = all.concat(await chessMonth(url));
      }
      return all
        .filter(g => g.pgn && (g.rules || 'chess') === 'chess') // no Chess960, Crazyhouse and the like
        .sort((a, b) => (b.end_time || 0) - (a.end_time || 0));
    }

    function showChessGames(user, games) {
      state.fetchedGames = games.slice(0, CHESS_SHOWN).map(g => ({ ...g, _user: user }));
      document.getElementById('fetchedGamesWrap').classList.remove('hidden');
      renderFetchedGamesList();
    }

    // The list from last time. It is only kept for the user's own account.
    async function showKeptChessGames(user) {
      const kept = await chessKept('last');
      if (!kept || kept.user !== user || state.fetchedGames[0]?._user === user) return;
      showChessGames(user, kept.games);
    }

    // check: 0 when the user asks or comes back to the app, then 1, 2... for the checks that follow by themselves
    async function fetchChessComGames(username, { quiet = false, check = 0 } = {}) {
      const user = username.trim().toLowerCase();
      if (!user) return;

      const status = document.getElementById('fetchStatusMsg');
      const btn = document.getElementById('btnFetchGames');
      const run = ++chessCom.run;
      chessCom.abort?.abort();
      clearTimeout(chessCom.timer);
      Object.assign(chessCom, { busy: true, manual: !quiet, user, at: Date.now() });
      // Screen readers read out every change, so the checks that follow stay silent unless there is news
      const say = (cls, text) => { status.className = 'status' + cls; status.textContent = text; };
      const checkAgain = () => {
        chessCom.timer = setTimeout(() => {
          if (chessListVisible()) fetchChessComGames(user, { quiet: true, check: check + 1 });
        }, CHESS_CHECKS[check] * 1000);
      };
      btn.disabled = !quiet;

      try {
        if (!check) say('', quiet ? 'Checking for new games...' : `Looking up "${user}" on Chess.com...`);
        if (!quiet) await showKeptChessGames(user);
        if (run !== chessCom.run) return;
        const shown = state.fetchedGames.filter(g => g._user === user);
        let games = await chessGames(user);
        if (run !== chessCom.run) return;
        // An older copy than last time must not take games away
        const newest = games[0]?.end_time || 0;
        games = shown.filter(g => g.end_time > newest).concat(games);
        if (!games.length) throw new Error(`No standard chess games found for "${user}" lately.`);

        const fresh = games.filter(g => g.end_time > (shown[0]?.end_time || 0)).length;
        if (fresh || !shown.length) showChessGames(user, games);
        const more = shown.length > 0 && check < CHESS_CHECKS.length;
        const loaded = `Loaded ${state.fetchedGames.length} recent games for ${user}.`;
        const said = !shown.length ? loaded
          : fresh ? `${fresh} new game${fresh === 1 ? '' : 's'}.${more ? ' Checking for more.' : ''}`
          : !more ? `${loaded} Tap Get games to check again.`
          : check ? '' : 'No new games yet. Chess.com can take a while to list a game, so this keeps checking.';
        if (said) {
          say(' ok', said);
          askWhose(status, 'chess', user, () => {
            saveWinRate(user, games);
            chessKept('last', { user, games: games.slice(0, CHESS_SHOWN) });
          });
        }
        if (more) checkAgain();
      } catch (err) {
        if (run !== chessCom.run) return;
        if (check && check < CHESS_CHECKS.length) return checkAgain(); // one failed check is no news
        const have = state.fetchedGames[0]?._user === user;
        say(' error', err.message + (have ? ' This list may be out of date.' : ''));
        if (!have) {
          state.fetchedGames = [];
          document.getElementById('fetchedGamesWrap').classList.add('hidden');
        }
      } finally {
        if (run === chessCom.run) {
          chessCom.busy = false;
          btn.disabled = false;
        }
      }
    }

    const chessListVisible = () => !document.hidden && document.body.dataset.tab === 'games';

    // Back in the app or on the Games tab, perhaps after a game on Chess.com: look for new ones
    async function refreshChessGames() {
      if (!chessListVisible()) return;
      if (!chessCom.user) {
        const mine = myName('chess');
        if (!mine) return;
        await showKeptChessGames(mine);
        if (chessCom.user || !state.fetchedGames.length) return;
        chessCom.user = mine;
      }
      if (Date.now() - chessCom.at < 20000) return;
      // A request from before the app was left can be dead, so it is made again
      fetchChessComGames(chessCom.user, { quiet: !(chessCom.busy && chessCom.manual) });
    }

    // Whose account is this? The first one looked up is taken to be the user's own. After that, another player's
    // games stay out of the user's mistakes and win rate, unless the user says the account is theirs.
    function askWhose(status, site, user, whenMine = () => {}) {
      if (!myName(site)) setMyName(site, user);
      if (myName(site) === user.toLowerCase()) return whenMine();
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn';
      btn.textContent = 'This is me';
      btn.onclick = () => {
        setMyName(site, user);
        status.textContent = `Your account is now ${user}.`;
        whenMine();
      };
      status.append(` Your own account is ${myName(site)}. `, btn);
    }

    // Folded, a fetched list is only the button that brings it back
    function foldList(wrapId, folded, count) {
      const wrap = document.getElementById(wrapId);
      wrap.classList.toggle('folded', !!folded);
      wrap.querySelector('.fold').textContent = folded ? `Show ${count} game${count === 1 ? '' : 's'}` : 'Hide games';
    }
    // Remembered, because the Chess.com list comes back by itself when the app is opened
    function foldChessGames(folded) {
      state.settings.chessFolded = folded;
      saveJsonLS(LS_SETTINGS_KEY, state.settings);
      foldList('fetchedGamesWrap', folded, state.fetchedGames.length);
    }

    function renderFetchedGamesList() {
      const list = document.getElementById('fetchedGamesList');
      const filter = document.getElementById('timeClassFilter').value;
      foldList('fetchedGamesWrap', state.settings.chessFolded, state.fetchedGames.length);
      list.innerHTML = '';

      const filtered = state.fetchedGames.filter(g => filter === 'all' || g.time_class === filter);
      if (filtered.length === 0) {
        list.innerHTML = `<div class="empty">No ${filter} games in this batch.</div>`;
        return;
      }

      filtered.forEach(g => {
        const userLower = g._user;
        const isWhite = g.white.username.toLowerCase() === userLower;
        const me = isWhite ? g.white : g.black;
        const opp = isWhite ? g.black : g.white;

        const [resLabel, resCls] = { w: ['Won', 'best'], d: ['Draw', 'book'], l: ['Lost', 'blunder'] }[gameOutcome(me.result)];

        const dateStr = g.end_time ? new Date(g.end_time * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';

        const row = document.createElement('div');
        row.className = 'item';
        row.dataset.sig = pgnSig(g.pgn || '', g.white.username, g.black.username);
        row.innerHTML = `<button type="button">
          <span>${opp.username} <span class="dim">${opp.rating}</span></span><span class="end q" data-cls="${resCls}">${resLabel}</span>
          <span class="dim">${isWhite ? 'White' : 'Black'}, ${g.time_class || 'game'}<span class="reviewed"><i class="tick"></i> Reviewed</span></span><span class="end dim">${dateStr}</span>
        </button>`;
        const btn = row.firstElementChild;
        btn.addEventListener('click', () => {
          loadGameFromPgn(g.pgn, {
            white: g.white.username,
            whiteRating: String(g.white.rating || ''),
            black: g.black.username,
            blackRating: String(g.black.rating || ''),
            timeClass: g.time_class || 'rapid',
            flipForBlack: !isWhite,
            lookup: true
          });
        });
        list.appendChild(row);
      });
      markReviewedGames();
    }


    // =========================================================================
    // 11. EVENT LISTENERS & INIT
    // =========================================================================
    // Touch- & Mouse-friendly Drag-and-Drop
    let dragState = null;
    // Calls off the drag, if there is one, and takes away the piece that follows the finger
    function clearDragGhosts() {
      if (dragState) dragState.end();
    }
    // Whatever happened to the last drag, a new touch anywhere never leaves its piece on screen
    window.addEventListener('pointerdown', clearDragGhosts, true);

    function startPieceDrag(ev, fromSq, piece, turnColor) {
      if (ev.button && ev.button !== 0) return;
      if (!piece || piece.color !== turnColor) return;
      if (state.friend && !friendIsLive()) return;
      if (state.trainer && !trainerCanMove()) return;
      const pointerId = ev.pointerId, pressed = ev.currentTarget, listening = new AbortController();
      const cleanup = () => {
        listening.abort();
        dragState?.ghost?.remove();
        dragState = null;
      };
      dragState = { from: fromSq, piece, pointerId, startX: ev.clientX, startY: ev.clientY, ghost: null, moved: false, end: cleanup };
      const onCancel = (ce) => {
        if (ce.pointerId === undefined || ce.pointerId === pointerId) cleanup();
      };
      const onMove = (me) => {
        if (!dragState || (pointerId !== undefined && me.pointerId !== pointerId)) return;
        const dx = me.clientX - dragState.startX;
        const dy = me.clientY - dragState.startY;
        if (!dragState.moved && Math.hypot(dx, dy) < 10) return;
        if (!dragState.moved) {
          dragState.moved = true;
          const g = document.createElement('div');
          g.className = 'drag-ghost';
          g.innerHTML = PIECE_SVGS[piece.color + piece.type];
          g.style.left = me.clientX + 'px';
          g.style.top = me.clientY + 'px';
          document.body.appendChild(g);
          dragState.ghost = g;
          if (state.retryMode) state.retrySelectedSq = fromSq;
          else state.explore.selectedSq = fromSq;
          renderBoard();
        }
        if (dragState.ghost) {
          dragState.ghost.style.left = me.clientX + 'px';
          dragState.ghost.style.top = me.clientY + 'px';
        }
      };
      const onUp = (ue) => {
        if (!dragState || (pointerId !== undefined && ue.pointerId !== pointerId)) return;
        const wasMoved = dragState.moved;
        const from = dragState.from;
        cleanup();
        if (!wasMoved) return;
        const targetEl = document.elementFromPoint(ue.clientX, ue.clientY);
        const sqEl = targetEl ? targetEl.closest('.square') : null;
        const toSq = sqEl ? sqEl.dataset.square : null;
        if (toSq && toSq !== from) {
          droppedOn = toSq;
          onSquareClick(toSq);
          droppedOn = null;
        }
      };
      // renderBoard replaces the pressed square, but a touch keeps reporting to the old one, where window
      // no longer hears it. So the square itself listens too, or the piece would stay under a lifted finger.
      const { signal } = listening;
      for (const target of [window, pressed]) {
        target.addEventListener('pointermove', onMove, { signal });
        target.addEventListener('pointerup', onUp, { signal });
        target.addEventListener('pointercancel', onCancel, { signal });
      }
      for (const type of ['touchend', 'touchcancel']) pressed.addEventListener(type, onCancel, { signal }); // after pointerup
      window.addEventListener('blur', onCancel, { signal });
      document.addEventListener('scroll', onCancel, { signal, capture: true });
    }

    function syncHintButtons() {
      document.querySelectorAll('[data-action="hint"]').forEach(btn => {
        btn.classList.toggle('hint-on', !!state.showBestArrow);
        btn.setAttribute('aria-pressed', state.showBestArrow ? 'true' : 'false');
      });
    }

    // A solve after seeing the best move is not a clean solve
    function markHinted() {
      gradeVault(false);
      if (state.playReviewMode) state.playReviewHinted[state.currentPly] = true;
    }

    function toggleHintArrow() {
      if (state.friend) return; // no engine help while two people play
      if (state.trainer) return trainerHint();
      state.showBestArrow = !state.showBestArrow;
      if (state.retryMode) {
        state.retryFeedback = state.showBestArrow ? 'hint' : null;
        if (state.showBestArrow) markHinted();
        renderCoachPanel();
      }
      syncHintButtons();
      renderBoard();
      showToast(state.showBestArrow ? 'Best-move arrow ON' : 'Best-move arrow OFF');
    }

    function bindEvents() {
      document.querySelectorAll('.tabs [data-tab]').forEach(btn => btn.addEventListener('click', () => setTab(btn.dataset.tab)));
      document.querySelectorAll('[data-list-view]').forEach(btn => btn.addEventListener('click', () => setListView(btn.dataset.listView)));
      document.getElementById('btnShowDetails').addEventListener('click', () => {
        document.getElementById(state.friend || state.trainer ? 'moves' : 'graph').scrollIntoView({ block: 'start' });
      });

      document.getElementById('btnOpenGames').addEventListener('click', () => setTab('games'));

      // More menu: any choice closes it
      const menu = document.getElementById('moreMenu');
      document.getElementById('btnMore').addEventListener('click', () => {
        menu.classList.remove('hidden');
        menu.querySelector('button').focus();
      });
      menu.addEventListener('click', () => menu.classList.add('hidden'));

      const muteBtn = document.getElementById('btnToggleMute');
      muteBtn.addEventListener('click', () => {
        state.settings.muted = !state.settings.muted;
        saveJsonLS(LS_SETTINGS_KEY, state.settings);
        applySettings();
        showToast(state.settings.muted ? 'Sound muted' : 'Sound on');
      });

      // Upright on a big screen, the coach's buttons sit next to the arrows
      const upright = matchMedia('(orientation: portrait) and (min-height: 741px) and (min-width: 560px)');
      const placeActions = () => document.getElementById(upright.matches ? 'actionSlot' : 'coach').append(document.getElementById('coachActionRow'));
      upright.addEventListener('change', placeActions);
      placeActions();

      // Playback & board controls
      document.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.action;
          if (act === 'first') goToPly(0);
          else if (act === 'prev') stepBack();
          else if (act === 'next') stepForward();
          else if (act === 'last') goToPly(state.moves.length);
          else if (act === 'flip') flipBoard();
          else if (act === 'hint') toggleHintArrow();
          else if (act === 'play') toggleAutoPlay();
        });
      });

      // Play the Review controls
      const startPrBtn = document.getElementById('btnStartPlayReview');
      if (startPrBtn) {
        startPrBtn.addEventListener('click', () => {
          if (state.playReviewMode && !state.playReviewDone) stopPlayReview();
          else startPlayReview();
        });
      }
      ['btnNextMistake'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => {
          if (state.explore.active) exitExploreMode();
          else if (inVaultPuzzle()) advanceVault();
          else advancePlayReview();
        });
      });
      ['btnExitPlayReview'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => {
          if (state.explore.active) undoExploreMove();
          else stopPlayReview();
        });
      });

      // Retry & Show Best buttons (mobile + desktop)
      ['btnRetryMove'].forEach(id => {
        document.getElementById(id).addEventListener('click', startRetryMode);
      });
      ['btnShowBestLine'].forEach(id => {
        document.getElementById(id).addEventListener('click', () => {
          state.showBestArrow = true;
          state.retryFeedback = 'hint';
          markHinted();
          renderBoard();
          renderCoachPanel();
          const info = state.analysis[state.currentPly - 1];
          if (info && info.bestMove) {
            showToast(`Best move: ${info.bestMove.san}`);
          }
        });
      });

      document.getElementById('btnReanalyze').addEventListener('click', () => state.pgn ? runFullAnalysis() : showToast('Open a game first.'));

      // Settings modal & persistence
      const openSettings = () => document.getElementById('settingsModal').classList.remove('hidden');
      const closeSettings = () => document.getElementById('settingsModal').classList.add('hidden');
      document.getElementById('btnOpenSettings').addEventListener('click', openSettings);
      document.getElementById('btnCloseSettings').addEventListener('click', closeSettings);
      document.getElementById('settingsModal').addEventListener('click', e => {
        if (e.target.id === 'settingsModal') closeSettings();
      });
      document.querySelectorAll('#themeSwatches .btn').forEach(btn => {
        btn.addEventListener('click', () => {
          state.settings.theme = btn.dataset.theme;
          saveJsonLS(LS_SETTINGS_KEY, state.settings);
          applyTheme();
          applySettings();
        });
      });
      document.getElementById('sfDepthSlider').addEventListener('input', e => {
        state.settings.sfDepth = parseInt(e.target.value, 10) || 16;
        saveJsonLS(LS_SETTINGS_KEY, state.settings);
        applySettings();
      });
      document.getElementById('toggleCoords').addEventListener('change', e => {
        state.settings.showCoords = e.target.checked;
        saveJsonLS(LS_SETTINGS_KEY, state.settings);
        applySettings();
      });
      document.getElementById('toggleShowLines').addEventListener('change', e => {
        state.settings.showLines = e.target.checked;
        saveJsonLS(LS_SETTINGS_KEY, state.settings);
        applySettings();
      });
      document.getElementById('toggleAnimate').addEventListener('change', e => {
        state.settings.animateMoves = e.target.checked;
        saveJsonLS(LS_SETTINGS_KEY, state.settings);
        if (!e.target.checked) stopGlide();
      });
      document.querySelectorAll('#numLinesButtons [data-num-lines]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.settings.numLines = parseInt(btn.dataset.numLines, 10) || 1;
          saveJsonLS(LS_SETTINGS_KEY, state.settings);
          applySettings();
          showToast(`Showing up to ${state.settings.numLines} engine line${state.settings.numLines === 1 ? '' : 's'}`);
        });
      });

      document.querySelectorAll('#engineSpeedButtons [data-speed]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.settings.engineSpeed = btn.dataset.speed;
          saveJsonLS(LS_SETTINGS_KEY, state.settings);
          applySettings();
        });
      });
      document.querySelectorAll('#coachBoxButtons [data-coach-box]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.settings.coachBox = btn.dataset.coachBox;
          saveJsonLS(LS_SETTINGS_KEY, state.settings);
          applySettings();
        });
      });

      // Key Moments filter pills
      document.querySelectorAll('#keyMomentsFilters .pill').forEach(btn => {
        btn.addEventListener('click', () => {
          state.keyMomentFilter = btn.dataset.kmFilter;
          document.querySelectorAll('#keyMomentsFilters .pill').forEach(b => b.classList.toggle('active', b === btn));
          renderKeyMoments();
        });
      });

      // Copy FEN & Export PGN
      document.getElementById('btnCopyFen').addEventListener('click', () => {
        const fen = state.explore.active ? getCurrentExploreFen() : (state.fens[state.currentPly] || new Chess().fen());
        copyTextSafe(fen, 'FEN copied to clipboard!');
      });
      document.getElementById('btnExportPgn').addEventListener('click', () => {
        copyTextSafe(buildExportPgn(), 'Annotated PGN copied!');
      });

      // Clear Mistake Vault
      const clearVaultBtn = document.getElementById('btnClearVault');
      if (clearVaultBtn) {
        clearVaultBtn.addEventListener('click', () => {
          const ids = loadJsonLS(LS_VAULT_KEY, []).map(v => v.id), n = ids.length;
          if (!n || !confirm(`Delete all ${n} saved mistake${n === 1 ? '' : 's'}? This can't be undone.`)) return;
          forgetMistakes(ids);
          showToast('Mistake Vault cleared');
        });
      }

      // Keyboard shortcuts (desktop / unfolded iPad / external keyboard)
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && promotionFen) return closePromotionPicker();
        const open = document.querySelector('.backdrop:not(.hidden)');
        if (open) { if (e.key === 'Escape') open.classList.add('hidden'); return; }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (['input', 'textarea', 'select'].includes(tag)) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault(); stepBack();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault(); stepForward();
        } else if (e.key === 'Home') {
          e.preventDefault(); goToPly(0);
        } else if (e.key === 'End') {
          e.preventDefault(); goToPly(state.moves.length);
        } else if (e.key === 'f' || e.key === 'F') {
          flipBoard();
        } else if (e.key === 'h' || e.key === 'H') {
          toggleHintArrow();
        } else if (e.key === 'm' || e.key === 'M') {
          document.getElementById('btnToggleMute').click();
        } else if (e.key === 'e' || e.key === 'E') {
          if (state.explore.active) exitExploreMode();
          else if (state.playReviewMode) stopPlayReview();
        } else if (e.key === ' ') {
          if (e.target.matches(':focus-visible') && e.target.closest('button, a, summary, label')) return; // Space presses it
          e.preventDefault();
          toggleAutoPlay();
        }
      });

      // Chess.com import form
      document.getElementById('chessComForm').addEventListener('submit', e => {
        e.preventDefault();
        foldChessGames(false);
        fetchChessComGames(document.getElementById('chessComUsername').value);
      });
      document.addEventListener('visibilitychange', refreshChessGames);
      window.addEventListener('online', refreshChessGames);
      document.getElementById('timeClassFilter').addEventListener('change', renderFetchedGamesList);
      document.getElementById('btnFoldChess').addEventListener('click', () => foldChessGames(!state.settings.chessFolded));

      // PGN import button
      document.getElementById('btnLoadPgn').addEventListener('click', () => {
        const raw = document.getElementById('pgnInput').value.trim();
        if (!raw) {
          showToast('Paste a PGN first.');
          return;
        }
        const games = splitPgn(raw);
        if (games.length > 1) {
          listGames(games);
          showToast(`Found ${games.length} games. Pick one to review.`);
        } else loadGameFromPgn(raw);
      });
      const pgnInput = document.getElementById('pgnInput'), clearPgn = document.getElementById('btnClearPgn');
      const syncClearPgn = () => { clearPgn.disabled = !pgnInput.value; };
      pgnInput.addEventListener('input', syncClearPgn);
      window.addEventListener('pageshow', syncClearPgn); // some browsers put the text back after a reload
      clearPgn.addEventListener('click', () => {
        pgnInput.value = '';
        document.getElementById('extraGames').innerHTML = ''; // the games found in the pasted text go with it
        pgnInput.focus(); // ready for the next paste
        syncClearPgn();
      });

    }

    window.addEventListener('load', () => {
      renderIcons();
      bindEvents();

      // Restore last searched Chess.com username if available
      try {
        const saved = localStorage.getItem('kr_last_user');
        if (saved) document.getElementById('chessComUsername').value = saved;
      } catch (_) {}

      // Restore saved settings, game library & mistake vault
      const savedSet = loadJsonLS(LS_SETTINGS_KEY, null);
      // The old standard depth graded a third of the moves differently from full Stockfish. Move to the new one, once.
      if (savedSet && !savedSet.depthChosen) {
        if (savedSet.sfDepth === 12) savedSet.sfDepth = 16;
        savedSet.depthChosen = true;
        saveJsonLS(LS_SETTINGS_KEY, savedSet);
      }
      if (savedSet) state.settings = Object.assign({}, state.settings, savedSet);
      applySettings();
      renderSavedLibrary();
      renderMistakeVault();

      // Folding or rotating: drop any half-finished drag and redraw the graphs at the new size
      let resizeTimer = null;
      window.addEventListener('resize', () => {
        clearDragGhosts();
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => { scrollMoveIntoView(); renderCharts(); Object.values(state.charts).forEach(ch => ch && ch.resize()); }, 220);
      });

      // Start with a clean starting board ready for Import or free exploration
      state.fens = [new Chess().fen()];
      renderAll();
    });
  