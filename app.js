const APP_VERSION = '3.1';
// =========================================================================
    // 1. INLINE SVG CHESS PIECES (Staunton/Neo-inspired crisp vectors)
    // =========================================================================
    const PIECE_SVGS = {
      wp: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#fff" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round"/></svg>`,
      bp: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#232323" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round"/><path d="M18 14c1-1.5 3-2 4.5-2" fill="none" stroke="#666" stroke-width="1.2" stroke-linecap="round"/></svg>`,
      wr: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#fff" fill-rule="evenodd" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" stroke-linecap="butt"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke-linejoin="miter"/></g></svg>`,
      br: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#232323" fill-rule="evenodd" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z" stroke-linecap="butt"/><path d="M14 29.5v-13h17v13H14z" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z" stroke-linecap="butt"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke="#888" stroke-width="1" stroke-linejoin="miter"/></g></svg>`,
      wn: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="#fff"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="#fff"/><circle cx="15" cy="15.5" r="0.8" fill="#1a1a1a"/><path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0z" fill="#1a1a1a"/></g></svg>`,
      bn: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="#232323"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="#232323"/><path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0z" fill="#d4d4d4" stroke="#d4d4d4"/><path d="M15 15.5a.5 1.5 30 1 1-.866-.5.5 1.5 30 0 1 .866.5z" fill="#d4d4d4" stroke="#d4d4d4"/><path d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z" fill="#7a7a7a" stroke="none"/></g></svg>`,
      wb: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><g fill="#fff" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-linejoin="miter"/></g></svg>`,
      bb: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#232323" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#c0c0c0" stroke-linejoin="miter"/></g></svg>`,
      wq: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#fff" fill-rule="evenodd" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0zm12.5-4.5a2 2 0 1 1 4 0 2 2 0 1 1-4 0zM33 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0zM14 9a2 2 0 1 1 4 0 2 2 0 1 1-4 0zm13 0a2 2 0 1 1 4 0 2 2 0 1 1-4 0z"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/></g></svg>`,
      bq: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#232323" fill-rule="evenodd" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#232323" stroke="#0f0f0f"><circle cx="6" cy="12" r="2.75"/><circle cx="14" cy="9" r="2.75"/><circle cx="22.5" cy="8" r="2.75"/><circle cx="31" cy="9" r="2.75"/><circle cx="39" cy="12" r="2.75"/></g><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11 38.5a35 35 1 0 0 23 0" fill="none" stroke-linecap="butt"/><path d="M11 29a35 35 1 0 1 23 0m-21.5 2.5h20m-21 3a35 35 1 0 0 22 0m-23 3a35 35 1 0 0 24 0" fill="none" stroke="#999" stroke-width="1"/></g></svg>`,
      wk: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#fff" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#fff"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g></svg>`,
      bk: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#232323" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#232323"/><path d="M20 8h5" stroke-linejoin="miter"/><path d="M32 29.5s8.5-4 6.03-9.65C34.15 14 25 18 22.5 24.5l.01 2.1-.01-2.1C20 18 9.906 14 6.997 19.85c-2.497 5.65 4.853 9 4.853 9M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#999" stroke-width="1"/></g></svg>`
    };

    // =========================================================================
    // 2. CLASSIFICATION METADATA & MINI OPENING BOOK
    // =========================================================================
    const CLASS_META = {
      brilliant:  { label: 'Brilliant',  symbol: '!!', color: '#26c2a3', bg: 'rgba(38,194,163,0.16)' },
      great:      { label: 'Great',      symbol: '!',  color: '#5c8bb0', bg: 'rgba(92,139,176,0.16)' },
      best:       { label: 'Best',       symbol: '★',  color: '#81b64c', bg: 'rgba(129,182,76,0.16)' },
      excellent:  { label: 'Excellent',  symbol: '▲', color: '#96bc4b', bg: 'rgba(150,188,75,0.14)' },
      good:       { label: 'Good',       symbol: '✓',  color: '#96af8b', bg: 'rgba(150,175,139,0.14)' },
      book:       { label: 'Book',       symbol: '≡', color: '#a88764', bg: 'rgba(168,135,100,0.18)' },
      inaccuracy: { label: 'Inaccuracy', symbol: '?!', color: '#f7c631', bg: 'rgba(247,198,49,0.16)' },
      mistake:    { label: 'Mistake',    symbol: '?',  color: '#e6912c', bg: 'rgba(230,145,44,0.16)' },
      miss:       { label: 'Miss',       symbol: '×',  color: '#ff7769', bg: 'rgba(255,119,105,0.18)' },
      blunder:    { label: 'Blunder',    symbol: '??', color: '#fa412d', bg: 'rgba(250,65,45,0.18)' },
    };

    const OPENING_BOOK = {
      'e4': "King's Pawn Opening",
      'e4 e5': "Open Game",
      'e4 e5 Nf3': "King's Knight Opening",
      'e4 e5 Nf3 Nc6': "King's Knight Game",
      'e4 e5 Nf3 Nc6 Bb5': "Ruy López (Spanish Opening)",
      'e4 e5 Nf3 Nc6 Bc4': "Italian Game",
      'e4 e5 Nf3 Nc6 Bc4 Bc5': "Giuoco Piano",
      'e4 e5 Nf3 Nc6 Bc4 Nf6': "Two Knights Defense",
      'e4 e5 Nf3 Nc6 d4': "Scotch Game",
      'e4 e5 Nf3 Nf6': "Petrov's Defense",
      'e4 e5 Nf3 d6': "Philidor Defense",
      'e4 e5 Nf3 d6 d4': "Philidor Defense: Hanham/Exchange",
      'e4 e5 f4': "King's Gambit",
      'e4 e5 Bc4': "Bishop's Opening",
      'e4 c5': "Sicilian Defense",
      'e4 c5 Nf3': "Open Sicilian",
      'e4 c5 Nf3 d6': "Sicilian: Najdorf / Dragon Setup",
      'e4 c5 Nf3 Nc6': "Sicilian: Classical / Sveshnikov Setup",
      'e4 c5 Nf3 e6': "Sicilian: Taimanov / Kan Setup",
      'e4 c5 c3': "Sicilian: Alapin Variation",
      'e4 e6': "French Defense",
      'e4 e6 d4 d5': "French Defense",
      'e4 c6': "Caro-Kann Defense",
      'e4 c6 d4 d5': "Caro-Kann Defense",
      'e4 d5': "Scandinavian Defense",
      'e4 d5 exd5 Qxd5': "Scandinavian Defense: Main Line",
      'e4 d6': "Pirc Defense",
      'e4 g6': "Modern Defense",
      'd4': "Queen's Pawn Opening",
      'd4 d5': "Closed Game",
      'd4 d5 c4': "Queen's Gambit",
      'd4 d5 c4 e6': "Queen's Gambit Declined",
      'd4 d5 c4 c6': "Slav Defense",
      'd4 d5 c4 dxc4': "Queen's Gambit Accepted",
      'd4 Nf6': "Indian Defense",
      'd4 Nf6 c4': "Indian Game",
      'd4 Nf6 c4 g6': "King's Indian / Grünfeld Setup",
      'd4 Nf6 c4 e6': "Nimzo/Queen's Indian Setup",
      'd4 Nf6 c4 e6 Nc3 Bb4': "Nimzo-Indian Defense",
      'd4 Nf6 c4 e6 Nf3 b6': "Queen's Indian Defense",
      'd4 d5 Bf4': "London System",
      'c4': "English Opening",
      'Nf3': "Réti Opening",
    };

    // =========================================================================
    // 3. FAST CLIENT-SIDE CHESS ENGINE (Alpha-Beta + PST)
    // =========================================================================
    const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

    const PST = {
      p: [
        0,  0,  0,  0,  0,  0,  0,  0,
        50, 50, 50, 50, 50, 50, 50, 50,
        10, 10, 20, 30, 30, 20, 10, 10,
        5,  5, 10, 27, 27, 10,  5,  5,
        0,  0,  0, 24, 24,  0,  0,  0,
        5, -5,-10,  0,  0,-10, -5,  5,
        5, 10, 10,-20,-20, 10, 10,  5,
        0,  0,  0,  0,  0,  0,  0,  0
      ],
      n: [
        -50,-40,-30,-30,-30,-30,-40,-50,
        -40,-20,  0,  0,  0,  0,-20,-40,
        -30,  0, 10, 15, 15, 10,  0,-30,
        -30,  5, 15, 20, 20, 15,  5,-30,
        -30,  0, 15, 20, 20, 15,  0,-30,
        -30,  5, 10, 15, 15, 10,  5,-30,
        -40,-20,  0,  5,  5,  0,-20,-40,
        -50,-40,-30,-30,-30,-30,-40,-50
      ],
      b: [
        -20,-10,-10,-10,-10,-10,-10,-20,
        -10,  0,  0,  0,  0,  0,  0,-10,
        -10,  0,  5, 10, 10,  5,  0,-10,
        -10,  5,  5, 10, 10,  5,  5,-10,
        -10,  0, 10, 10, 10, 10,  0,-10,
        -10, 10, 10, 10, 10, 10, 10,-10,
        -10,  5,  0,  0,  0,  0,  5,-10,
        -20,-10,-10,-10,-10,-10,-10,-20
      ],
      r: [
        0,  0,  0,  0,  0,  0,  0,  0,
        5, 10, 10, 10, 10, 10, 10,  5,
       -5,  0,  0,  0,  0,  0,  0, -5,
       -5,  0,  0,  0,  0,  0,  0, -5,
       -5,  0,  0,  0,  0,  0,  0, -5,
       -5,  0,  0,  0,  0,  0,  0, -5,
       -5,  0,  0,  0,  0,  0,  0, -5,
        0,  0,  0,  5,  5,  0,  0,  0
      ],
      q: [
        -20,-10,-10, -5, -5,-10,-10,-20,
        -10,  0,  0,  0,  0,  0,  0,-10,
        -10,  0,  5,  5,  5,  5,  0,-10,
         -5,  0,  5,  5,  5,  5,  0, -5,
          0,  0,  5,  5,  5,  5,  0, -5,
        -10,  5,  5,  5,  5,  5,  0,-10,
        -10,  0,  5,  0,  0,  0,  0,-10,
        -20,-10,-10, -5, -5,-10,-10,-20
      ],
      k: [
        -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30,
        -20,-30,-30,-40,-40,-30,-30,-20,
        -10,-20,-20,-20,-20,-20,-20,-10,
         20, 20,  0,  0,  0,  0, 20, 20,
         20, 30, 10,  0,  0, 10, 30, 20
      ]
    };

    function evaluateBoard(chess) {
      if (chess.in_checkmate()) {
        return chess.turn() === 'w' ? -99999 : 99999;
      }
      if (chess.in_draw() || chess.in_stalemate() || chess.in_threefold_repetition()) {
        return 0;
      }
      const board = chess.board();
      let score = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (!p) continue;
          const val = PIECE_VALUES[p.type];
          const idx = p.color === 'w' ? (r * 8 + c) : ((7 - r) * 8 + c);
          const posBonus = PST[p.type][idx] || 0;
          score += p.color === 'w' ? (val + posBonus) : -(val + posBonus);
        }
      }
      return score;
    }

    function orderMoves(moves) {
      return moves.sort((a, b) => {
        const scoreA = (a.captured ? PIECE_VALUES[a.captured] * 10 - PIECE_VALUES[a.piece] : 0)
          + (a.promotion ? 800 : 0)
          + (a.san.includes('+') ? 40 : 0)
          + (a.flags.includes('k') || a.flags.includes('q') ? 35 : 0);
        const scoreB = (b.captured ? PIECE_VALUES[b.captured] * 10 - PIECE_VALUES[b.piece] : 0)
          + (b.promotion ? 800 : 0)
          + (b.san.includes('+') ? 40 : 0)
          + (b.flags.includes('k') || b.flags.includes('q') ? 35 : 0);
        return scoreB - scoreA;
      });
    }

    function alphaBeta(chess, depth, alpha, beta, maximizing) {
      if (depth === 0 || chess.game_over()) {
        return evaluateBoard(chess);
      }
      const moves = orderMoves(chess.moves({ verbose: true }));
      if (maximizing) {
        let maxEval = -Infinity;
        for (let i = 0; i < moves.length; i++) {
          chess.move(moves[i]);
          const ev = alphaBeta(chess, depth - 1, alpha, beta, false);
          chess.undo();
          if (ev > maxEval) maxEval = ev;
          if (ev > alpha) alpha = ev;
          if (beta <= alpha) break;
        }
        return maxEval;
      } else {
        let minEval = Infinity;
        for (let i = 0; i < moves.length; i++) {
          chess.move(moves[i]);
          const ev = alphaBeta(chess, depth - 1, alpha, beta, true);
          chess.undo();
          if (ev < minEval) minEval = ev;
          if (ev < beta) beta = ev;
          if (beta <= alpha) break;
        }
        return minEval;
      }
    }

    function findBestMoves(fen, depth = 2) {
      const chess = new Chess(fen);
      if (chess.game_over()) {
        return { bestMove: null, bestEval: evaluateBoard(chess), secondEval: null };
      }
      const maximizing = chess.turn() === 'w';
      const moves = orderMoves(chess.moves({ verbose: true }));
      const scored = [];

      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        chess.move(m);
        const ev = alphaBeta(chess, depth - 1, -Infinity, Infinity, !maximizing);
        chess.undo();
        scored.push({ move: m, eval: ev });
      }
      scored.sort((a, b) => maximizing ? b.eval - a.eval : a.eval - b.eval);
      return {
        bestMove: scored[0] ? scored[0].move : null,
        bestEval: scored[0] ? scored[0].eval : 0,
        secondEval: scored[1] ? scored[1].eval : null,
        allScored: scored
      };
    }

    function cpToWinPct(cp) {
      // Standard Chess.com / Lichess logistic curve (from White's perspective)
      const clamped = Math.max(-1500, Math.min(1500, cp));
      return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
    }

    function moveAccuracyFromLoss(wpLoss) {
      const loss = Math.max(0, wpLoss);
      return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
    }

    function formatEval(cp) {
      if (cp >= 90000) return '+M';
      if (cp <= -90000) return '-M';
      const val = (cp / 100);
      return (val > 0 ? '+' : '') + val.toFixed(1);
    }

    function estimateElo(accuracy) {
      // Rough friendly estimate mapped from move accuracy
      if (accuracy >= 96) return 2400;
      if (accuracy >= 90) return 2000;
      if (accuracy >= 84) return 1700;
      if (accuracy >= 77) return 1450;
      if (accuracy >= 70) return 1200;
      if (accuracy >= 62) return 950;
      if (accuracy >= 52) return 750;
      return 600;
    }

    // =========================================================================
    // 4. WEB AUDIO SOUND EFFECTS (Zero External Audio Files)
    // =========================================================================
    let audioCtx = null;
    let isMuted = false;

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
      if (isMuted) return;
      ensureAudio();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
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
      linePreview: null,
      keyMomentFilter: 'all',
      pendingPromo: null,
      vaultDrill: null,
      settings: {
        theme: 'green',
        sfDepth: 12,
        showCoords: true,
        showLines: true,
        numLines: 1
      },
      playReviewMode: false,
      playReviewQueue: [],
      playReviewIdx: 0,
      playReviewSolved: {},
      playReviewAttempts: 0,
      playReviewDone: false,
      explore: {
        active: false,
        basePly: 0,
        history: [],
        idx: -1,
        selectedSq: null,
        evalCp: null,
        bestMove: null,
        pvLine: [],
        topLines: [],
        engineLabel: '',
        analyzing: false,
        token: 0
      },
      autoPlayTimer: null,
      isAnalyzing: false,
      analysisToken: 0,
      fetchedGames: [],
      whiteAccuracy: null,
      blackAccuracy: null,
      engineMode: 'stockfish',
      engineLabel: 'Stockfish',
      charts: { mini: null, full: null },
    };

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

    function setTab(tabName) {
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
      });
      document.querySelectorAll('.duo-rail-tab').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.railTab === tabName);
      });
      ['review', 'moves', 'summary', 'import'].forEach(t => {
        const el = document.getElementById('tab-' + t);
        if (!el) return;
        if (t === tabName) {
          el.classList.remove('hidden');
          el.classList.add('flex');
        } else {
          el.classList.add('hidden');
          el.classList.remove('flex');
        }
      });
      if (tabName === 'summary') {
        setTimeout(() => renderCharts(), 50);
      }
    }

    function squareToCoords(sq, flipped) {
      const file = sq.charCodeAt(0) - 97; // 0..7 (a..h)
      const rank = parseInt(sq[1], 10) - 1; // 0..7 (1..8)
      const col = flipped ? 7 - file : file;
      const row = flipped ? rank : 7 - rank;
      return { col, row };
    }

    // Retro: solid silhouettes of the board pieces. Classic: the classic pieces.
    function capturedIcon(code) {
      const color = code[0];
      if (document.documentElement.classList.contains('retro') && typeof WIRE_SHAPES !== 'undefined') {
        const fill = color === 'w' ? '#ffc266' : '#5dff92';
        return `<svg viewBox="0 0 45 45" class="cap-icon" fill="${fill}" stroke="${fill}" stroke-width="2.6" stroke-linejoin="round"><path d="${WIRE_SHAPES[code[1]][0]}M10 39H35L32 35H13Z"/></svg>`;
      }
      return PIECE_SVGS[code].replace('class="piece-svg"', `class="cap-icon cap-${color}"`);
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
        whiteText: wCap.join('') + (diff > 0 ? `<span class="ml-1">+${diff}</span>` : ''),
        blackText: bCap.join('') + (diff < 0 ? `<span class="ml-1">+${Math.abs(diff)}</span>` : '')
      };
    }

    function buildCoachComment(move, info, prevInfo) {
      const cls = info.classification;
      const isWhite = move.color === 'w';
      const san = move.san;
      const bestSan = info.bestMove ? info.bestMove.san : null;

      if (cls === 'book') {
        return `A standard theory move in the ${state.gameMeta.opening}. Solid opening development.`;
      }
      if (san.includes('#')) {
        return `Checkmate! ${isWhite ? 'White' : 'Black'} seals the victory with ${san}.`;
      }
      if (cls === 'brilliant') {
        return `${san} is brilliant! A bold tactical shot that keeps maximum pressure on the opponent.`;
      }
      if (cls === 'great') {
        return `Great find! ${san} was the only critical move to keep the upper hand.`;
      }
      if (cls === 'best') {
        if (move.captured) return `${san} is the best move, winning key material cleanly.`;
        if (san === 'O-O' || san === 'O-O-O') return `Great timing to castle and bring your king to safety.`;
        return `${san} is the strongest move in this position.`;
      }
      if (cls === 'excellent') {
        return `${san} is very solid and nearly matches the engine's top choice${bestSan ? ` (${bestSan})` : ''}.`;
      }
      if (cls === 'good') {
        return `${san} is a playable move, though ${bestSan || 'another continuation'} was slightly sharper.`;
      }
      if (cls === 'inaccuracy') {
        return `An inaccuracy. ${bestSan ? `${bestSan} was a stronger option here.` : 'A more active move was available.'}`;
      }
      if (cls === 'mistake') {
        return `A mistake that swings the evaluation. Try finding ${bestSan ? 'a stronger move' : 'the best reply'} instead!`;
      }
      if (cls === 'miss') {
        return `You missed a big opportunity! ${bestSan ? `${bestSan} would have won a strong advantage.` : 'There was a much stronger tactical shot.'}`;
      }
      if (cls === 'blunder') {
        return `Oh no, a blunder! This gives away significant ground. ${bestSan ? `${bestSan} kept things together.` : ''}`;
      }
      return `Played ${san}.`;
    }

    // =========================================================================
    // 7. PGN LOADER & ASYNC ANALYZER
    // =========================================================================
    function loadGameFromPgn(pgn, metaOverride = {}) {
      stopAutoPlay();
      const chess = new Chess();
      const ok = chess.load_pgn(pgn, { sloppy: true });
      if (!ok) {
        showToast('Could not parse that PGN. Please check the format.');
        return false;
      }
      const headers = chess.header() || {};
      const history = chess.history({ verbose: true });
      if (history.length === 0) {
        showToast('That game has no moves to review.');
        return false;
      }

      // Build FEN sequence
      const replay = new Chess(headers.FEN);
      const fens = [replay.fen()];
      let detectedOpening = 'Starting Position';
      const sanPrefix = [];
      for (let i = 0; i < history.length; i++) {
        replay.move(history[i]);
        fens.push(replay.fen());
        if (i < 10) {
          sanPrefix.push(history[i].san);
          const key = sanPrefix.join(' ');
          if (OPENING_BOOK[key]) detectedOpening = OPENING_BOOK[key];
        }
      }

      state.moves = history;
      state.pgn = pgn; state.drillId = null;
      const clk = [...pgn.matchAll(/\[%clk (\d+):(\d+):([\d.]+)\]/g)].map(m => m[1] * 3600 + m[2] * 60 + +m[3]);
      const [base, inc = 0] = String(headers.TimeControl || '').split('+').map(Number);
      state.spent = clk.map((t, i) => { const prev = i > 1 ? clk[i - 2] : base; return prev ? Math.max(0, Math.round(prev - t + inc)) : null; });
      if (chess.badToken) setTimeout(() => showToast(`Stopped at unreadable move: ${chess.badToken}`), 2800);
      state.fens = fens;
      state.analysis = new Array(history.length).fill(null);
      state.currentPly = 0;
      state.retryMode = false;
      state.retrySelectedSq = null;
      state.retryFeedback = null;
      state.retryLastSan = null;
      state.solvedBestFen = null;
      state.linePreview = null;
      state.playReviewMode = false;
      state.playReviewQueue = [];
      state.playReviewIdx = 0;
      state.playReviewSolved = {};
      state.playReviewAttempts = 0;
      state.playReviewDone = false;
      resetExploreState();
      state.whiteAccuracy = null;
      state.blackAccuracy = null;

      state.gameMeta = {
        white: metaOverride.white || headers.White || 'White',
        whiteRating: metaOverride.whiteRating || headers.WhiteElo || '',
        black: metaOverride.black || headers.Black || 'Black',
        blackRating: metaOverride.blackRating || headers.BlackElo || '',
        result: metaOverride.result || headers.Result || '*',
        timeClass: metaOverride.timeClass || headers.TimeControl || 'Standard',
        opening: detectedOpening
      };

      for (const k in state.gameMeta) state.gameMeta[k] = clean(state.gameMeta[k]);

      // Flip board automatically if user imported their own game as Black
      if (metaOverride.flipForBlack) {
        state.flipped = true;
      } else {
        state.flipped = false;
      }

      document.getElementById('headerSubtitle').textContent =
        `${state.gameMeta.white} vs ${state.gameMeta.black}`;

      renderAll();
      setTab('review');
      runFullAnalysis();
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

    function renderBoard() {
      updateReturnButton();
      const boardEl = document.getElementById('chessBoard');
      const arrowEl = document.getElementById('arrowLayer');
      boardEl.innerHTML = '';
      arrowEl.innerHTML = '';

      const preview = state.linePreview;
      const inExplore = !preview && state.explore && state.explore.active;
      const exploreStep = inExplore && state.explore.idx >= 0 ? state.explore.history[state.explore.idx] : null;
      const usePreMoveFen = !preview && !inExplore && state.retryMode && state.currentPly > 0;
      const fen = (preview
        ? preview.fen
        : (inExplore
            ? (exploreStep ? exploreStep.fenAfter : (state.fens[state.explore.basePly] || new Chess().fen()))
            : (state.solvedBestFen ? state.solvedBestFen : (usePreMoveFen ? state.fens[state.currentPly - 1] : state.fens[state.currentPly])))) || new Chess().fen();
      const chess = new Chess(fen);
      const boardState = chess.board();
      const lastMove = preview
        ? { from: preview.from, to: preview.to }
        : (inExplore
            ? (exploreStep ? { from: exploreStep.from, to: exploreStep.to } : (state.explore.basePly > 0 ? state.moves[state.explore.basePly - 1] : null))
            : (state.solvedBestFen
                ? null
                : (usePreMoveFen
                    ? (state.currentPly > 1 ? state.moves[state.currentPly - 2] : null)
                    : (state.currentPly > 0 ? state.moves[state.currentPly - 1] : null))));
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
      const activeSelectedSq = state.retryMode ? state.retrySelectedSq : (state.explore && state.explore.selectedSq);
      if (!preview && activeSelectedSq) {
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
          if (!preview && activeSelectedSq === sqName) {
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
            wrap.className = 'w-full h-full flex items-center justify-center';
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
          if (!preview && !inExplore && !usePreMoveFen && !state.solvedBestFen && lastMove && moveInfo && sqName === lastMove.to) {
            const meta = CLASS_META[moveInfo.classification];
            if (meta) {
              const badge = document.createElement('div');
              badge.className = 'move-badge';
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

      // Preview arrow when stepping through an engine PV line
      if (preview && preview.from && preview.to) {
        drawArrow(arrowEl, preview.from, preview.to, preview.kind === 'after' ? '#e05344' : '#81b64c', 0.9);
      }

      // Draw engine best-move arrow in Explore mode (respects toggle!)
      if (!preview && inExplore && state.showBestArrow && state.explore.bestMove) {
        drawArrow(arrowEl, state.explore.bestMove.from, state.explore.bestMove.to, '#81b64c', 0.85);
      }

      // Draw Engine Best Move Arrow in Review mode (if enabled and played move wasn't best/book)
      if (!preview && !inExplore && state.showBestArrow && moveInfo && moveInfo.bestMove && !state.retryMode) {
        const played = lastMove;
        const best = moveInfo.bestMove;
        const isDifferent = !played || (best.from !== played.from || best.to !== played.to);
        if (isDifferent && moveInfo.classification !== 'book') {
          drawArrow(arrowEl, best.from, best.to, '#81b64c', 0.85);
        }
      }
      if (!preview && !inExplore && ((state.retryFeedback === 'hint' && state.showBestArrow) || state.solvedBestFen) && moveInfo && moveInfo.bestMove) {
        drawArrow(arrowEl, moveInfo.bestMove.from, moveInfo.bestMove.to, '#26c2a3', 0.9);
      }
      if (typeof syncHintButtons === 'function') syncHintButtons();
    }

    function drawArrow(svgEl, fromSq, toSq, color, opacity = 0.85) {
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
      const markerId = 'arrow-' + color.replace('#', '');
      defs.innerHTML = `<marker id="${markerId}" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4 Z" fill="${color}"/></marker>`;
      svgEl.appendChild(defs);

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', x1);
      line.setAttribute('y1', y1);
      line.setAttribute('x2', endX);
      line.setAttribute('y2', endY);
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '18');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('opacity', opacity);
      line.setAttribute('marker-end', `url(#${markerId})`);
      svgEl.appendChild(line);
    }

    function renderEvalBar() {
      let cp = 0;
      if (state.explore && state.explore.active && state.explore.evalCp !== null) {
        cp = state.explore.evalCp;
      } else if (state.currentPly > 0 && state.analysis[state.currentPly - 1]) {
        cp = state.analysis[state.currentPly - 1].evalAfter;
      } else if (state.fens[state.currentPly]) {
        cp = evaluateBoard(new Chess(state.fens[state.currentPly]));
      }

      const wp = cpToWinPct(cp);
      const topPct = state.flipped ? wp : (100 - wp);

      const fillTop = document.getElementById('evalFillTop');
      const fillBot = document.getElementById('evalFillBottom');
      fillTop.style.height = `${Math.max(4, Math.min(96, topPct))}%`;
      fillTop.style.background = state.flipped ? '#f0f0f0' : '#2b2926';
      fillBot.style.background = state.flipped ? '#2b2926' : '#f0f0f0';

      const scoreText = formatEval(cp);
      const topEl = document.getElementById('evalScoreTop');
      const botEl = document.getElementById('evalScoreBottom');

      if (cp >= 0) {
        botEl.textContent = state.flipped ? '' : scoreText;
        topEl.textContent = state.flipped ? scoreText : '';
      } else {
        topEl.textContent = state.flipped ? '' : scoreText;
        botEl.textContent = state.flipped ? scoreText : '';
      }
      botEl.style.color = state.flipped ? '#f5f5f5' : '#262421';
      topEl.style.color = state.flipped ? '#262421' : '#f5f5f5';
    }

    function renderPlayerBars() {
      const fen = (state.linePreview
        ? state.linePreview.fen
        : (state.explore && state.explore.active
            ? getCurrentExploreFen()
            : (state.solvedBestFen
                ? state.solvedBestFen
                : (state.retryMode && state.currentPly > 0
                    ? state.fens[state.currentPly - 1]
                    : state.fens[state.currentPly])))) || new Chess().fen();
      const cap = getCapturedSummary(fen);
      const wAcc = state.whiteAccuracy !== null ? `${state.whiteAccuracy.toFixed(1)}%` : '--%';
      const bAcc = state.blackAccuracy !== null ? `${state.blackAccuracy.toFixed(1)}%` : '--%';

      const whiteInfo = { name: state.gameMeta.white, rating: state.gameMeta.whiteRating, acc: wAcc, cap: cap.whiteText, letter: 'W', bg: '#f0f0f0', fg: '#262421' };
      const blackInfo = { name: state.gameMeta.black, rating: state.gameMeta.blackRating, acc: bAcc, cap: cap.blackText, letter: 'B', bg: '#3b3733', fg: '#d4d2cf' };

      const top = state.flipped ? whiteInfo : blackInfo;
      const bot = state.flipped ? blackInfo : whiteInfo;

      document.getElementById('topPlayerName').textContent = top.name;
      document.getElementById('topPlayerRating').textContent = top.rating ? `(${top.rating})` : '';
      document.getElementById('topAccuracyBadge').textContent = top.acc;
      document.getElementById('topCaptured').innerHTML = top.cap;
      const ta = document.getElementById('topPlayerAvatar');
      ta.textContent = top.letter; ta.style.background = top.bg; ta.style.color = top.fg;

      document.getElementById('bottomPlayerName').textContent = bot.name;
      document.getElementById('bottomPlayerRating').textContent = bot.rating ? `(${bot.rating})` : '';
      document.getElementById('bottomAccuracyBadge').textContent = bot.acc;
      document.getElementById('bottomCaptured').innerHTML = bot.cap;
      const ba = document.getElementById('bottomPlayerAvatar');
      ba.textContent = bot.letter; ba.style.background = bot.bg; ba.style.color = bot.fg;

      document.getElementById('openingNameLabel').textContent = state.gameMeta.opening;
      document.getElementById('gameResultBadge').textContent = state.gameMeta.result;

      document.getElementById('revWhiteAcc').textContent = state.whiteAccuracy !== null ? state.whiteAccuracy.toFixed(1) : '--';
      document.getElementById('revBlackAcc').textContent = state.blackAccuracy !== null ? state.blackAccuracy.toFixed(1) : '--';
      document.getElementById('revWhiteName').textContent = state.gameMeta.white;
      document.getElementById('revBlackName').textContent = state.gameMeta.black;
      document.getElementById('revEloPair').textContent =
        state.whiteAccuracy !== null
          ? `${estimateElo(state.whiteAccuracy)} / ${estimateElo(state.blackAccuracy)}`
          : '-- / --';
    }

    function getMistakePlies() {
      const list = [];
      for (let i = 0; i < state.analysis.length; i++) {
        const info = state.analysis[i];
        if (info && info.bestMove && ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(info.classification)) {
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
        if (Math.abs(evAfter) >= 90000) {
          const matePlies = Math.max(1, Math.round((99000 - Math.abs(evAfter)) / 10));
          const winnerIsMover = (mv.color === 'w' && evAfter > 0) || (mv.color === 'b' && evAfter < 0);
          motifs.push({
            label: winnerIsMover ? (mv.san.includes('#') ? 'Checkmate!' : `Mate in ${matePlies}`) : `Allows mate`,
            kind: winnerIsMover ? 'win' : 'danger'
          });
        } else if (isWeak && Math.abs(evBefore) >= 90000) {
          motifs.push({ label: 'Missed mate', kind: 'danger' });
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

        // 5. Simple hanging piece check on the moved piece or opponent's PV capture
        if (isWeak && info.afterLine && info.afterLine[0] && info.afterLine[0].san && info.afterLine[0].san.includes('x')) {
          const capSq = info.afterLine[0].to;
          const victim = cAfter.get(capSq);
          if (victim && victim.color === mv.color && PIECE_VALS[victim.type] >= 3) {
            motifs.push({ label: `Hangs ${PIECE_NAMES[victim.type]}`, kind: 'danger' });
          }
        } else if (isWeak && (info.cpLoss || 0) >= 250 && motifs.length === 0) {
          motifs.push({ label: `Drops ${(info.cpLoss / 100).toFixed(1)} eval`, kind: 'danger' });
        }

        // 6. Big gain / tactic found
        if (!isWeak && info.classification === 'brilliant') {
          motifs.push({ label: 'Sacrifice', kind: 'win' });
        } else if (!isWeak && info.classification === 'great') {
          motifs.push({ label: 'Only winning move', kind: 'win' });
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
        if (a) body += ({ brilliant: '!!', great: '!', inaccuracy: '?!', mistake: '?', miss: '?', blunder: '??' }[a.classification] || '') + ` { ${formatEval(a.evalAfter)} }`;
        if (state.explore && state.explore.active && state.explore.basePly === i && state.explore.history.length > 0) {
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
    const LS_SETTINGS_KEY = 'kr_settings_v1';

    function loadJsonLS(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (_) { return fallback; }
    }
    function saveJsonLS(key, val) {
      try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
    }

    function saveCurrentGameToLibrary() {
      if (!state.moves.length || !state.pgn) return;
      const games = loadJsonLS(LS_GAMES_KEY, []);
      const sig = `${state.gameMeta.white}|${state.gameMeta.black}|${state.moves.map(m => m.san).join('')}`;
      const filtered = games.filter(g => g.sig !== sig);
      filtered.unshift({
        sig,
        white: state.gameMeta.white || 'White',
        black: state.gameMeta.black || 'Black',
        result: state.gameMeta.result || '*',
        whiteAcc: state.whiteAccuracy,
        blackAcc: state.blackAccuracy,
        pgn: state.pgn,
        savedAt: Date.now(), opening: state.gameMeta.opening, phases: phaseCounts(), tactics: tacticCounts()
      });
      saveJsonLS(LS_GAMES_KEY, filtered.slice(0, 100));
      renderSavedLibrary();
    }

    function saveMistakesToVault() {
      if (!state.moves.length) return;
      const vault = loadJsonLS(LS_VAULT_KEY, []);
      const existingIds = new Set(vault.map(v => v.id));
      let added = 0;
      state.analysis.forEach((info, idx) => {
        if (!info || !info.bestMove) return;
        if (!['mistake', 'blunder', 'miss'].includes(info.classification)) return;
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

    function renderSavedLibrary() {
      const list = document.getElementById('savedGamesList');
      const count = document.getElementById('savedGamesCount');
      if (!list) return;
      const games = loadJsonLS(LS_GAMES_KEY, []);
      if (count) count.textContent = `${games.length} saved`;
      if (!games.length) {
        list.innerHTML = '<div class="text-[11px] text-[#9e9b97] text-center py-2">Reviewed games appear here automatically.</div>';
        return;
      }
      list.innerHTML = '';
      games.forEach((g, idx) => {
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 bg-[#312e2b] rounded-lg px-2.5 py-1.5';
        const accTxt = (g.whiteAcc !== null && g.blackAcc !== null) ? `${g.whiteAcc.toFixed(0)}% / ${g.blackAcc.toFixed(0)}%` : g.result;
        row.innerHTML = `
          <button type="button" class="flex-1 text-left min-w-0">
            <div class="text-xs font-bold text-white truncate">${g.white} vs ${g.black}</div>
            <div class="text-[10px] text-[#9e9b97]">${accTxt} • ${g.result}</div>
          </button>
          <button type="button" class="text-[#9e9b97] hover:text-white text-xs px-1" title="Remove">&times;</button>
        `;
        row.children[0].addEventListener('click', () => {
          loadGameFromPgn(g.pgn, { white: g.white, black: g.black, result: g.result });
          setTab('review');
        });
        row.children[1].addEventListener('click', () => {
          const all = loadJsonLS(LS_GAMES_KEY, []);
          all.splice(idx, 1);
          saveJsonLS(LS_GAMES_KEY, all);
          renderSavedLibrary();
        });
        list.appendChild(row);
      });
    }

    function renderMistakeVault() {
      const list = document.getElementById('mistakeVaultList');
      const count = document.getElementById('vaultCountLabel');
      if (!list) return;
      const vault = loadJsonLS(LS_VAULT_KEY, []);
      if (count) count.textContent = `${vault.length} saved`;
      if (!vault.length) {
        list.innerHTML = '<div class="text-[11px] text-[#9e9b97] text-center py-2">Mistakes &amp; blunders are saved here for re-drilling.</div>';
        return;
      }
      list.innerHTML = '';
      vault.forEach((v, idx) => {
        const meta = CLASS_META[v.classification] || CLASS_META.mistake;
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 bg-[#312e2b] rounded-lg px-2.5 py-1.5';
        row.innerHTML = `
          <button type="button" class="flex-1 flex items-center gap-2 text-left min-w-0">
            <span class="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black text-white shrink-0" style="background:${meta.color}">${meta.symbol}</span>
            <div class="min-w-0">
              <div class="text-[11px] font-bold text-white truncate">${v.moveNum}${v.color === 'b' ? '...' : '.'}${clean(v.playedSan)} · ${meta.label}</div>
              <div class="text-[9.5px] text-[#9e9b97] truncate">${clean(v.title)}</div>
            </div>
          </button>
          <button type="button" class="text-[#9e9b97] hover:text-white text-xs px-1" title="Remove">&times;</button>
        `;
        row.children[0].addEventListener('click', () => {
          openVault(v);
        });
        row.children[1].addEventListener('click', () => {
          const all = loadJsonLS(LS_VAULT_KEY, []);
          all.splice(idx, 1);
          saveJsonLS(LS_VAULT_KEY, all);
          renderMistakeVault();
        });
        list.appendChild(row);
      });
    }

    // =========================================================================
    // SETTINGS & THEME APPLICATION
    // =========================================================================
    function applySettings() {
      const s = state.settings;
      document.body.classList.remove('theme-wood', 'theme-blue', 'theme-emerald');
      if (s.theme && s.theme !== 'green') document.body.classList.add('theme-' + s.theme);
      document.body.classList.toggle('hide-coords', !s.showCoords);
      window.KR_SF_DEPTH = parseInt(s.sfDepth, 10) || 16;

      const slider = document.getElementById('sfDepthSlider');
      const depthVal = document.getElementById('sfDepthValue');
      const coords = document.getElementById('toggleCoords');
      const showLines = document.getElementById('toggleShowLines');
      if (slider) slider.value = s.sfDepth;
      if (depthVal) depthVal.textContent = `d${s.sfDepth}`;
      if (coords) coords.checked = !!s.showCoords;
      if (showLines) showLines.checked = !!s.showLines;
      document.querySelectorAll('#numLinesButtons [data-num-lines]').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.numLines, 10) === (s.numLines || 1));
      });
      document.querySelectorAll('#themeSwatches .theme-swatch').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === s.theme);
      });
      renderEngineLines();
    }

    // =========================================================================
    // PROMOTION PICKER
    // =========================================================================
    function showPromotionPicker(color, onPick) {
      const overlay = document.getElementById('promoOverlay');
      if (!overlay) { onPick('q'); return; }
      const pieces = ['q', 'r', 'b', 'n'];
      overlay.innerHTML = `<div class="promo-card">
        <div class="text-[11px] font-extrabold text-white mb-2">Choose Promotion</div>
        <div class="flex gap-1.5">${pieces.map(p => `<button type="button" class="promo-btn" data-promo="${p}">${PIECE_SVGS[color + p]}</button>`).join('')}</div>
      </div>`;
      overlay.classList.remove('hidden');
      overlay.querySelectorAll('[data-promo]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          overlay.classList.add('hidden');
          overlay.innerHTML = '';
          onPick(btn.dataset.promo);
        });
      });
    }

    function needsPromotion(chessObj, from, to) {
      const p = chessObj.get(from);
      if (!p || p.type !== 'p') return false;
      return (p.color === 'w' && to[1] === '8') || (p.color === 'b' && to[1] === '1');
    }

    function renderCoachPanel() {
      let badgeText = 'Start';
      let badgeColor = '#81b64c';
      let headline = state.moves.length ? 'Ready to review' : 'No game loaded';
      let text = state.moves.length
        ? 'Tap Next or pick any move to see engine insights.'
        : 'Tap Import to load a game from Chess.com, paste a PGN, or move pieces on the board to explore.';
      let evalStr = '0.0';
      let showActions = false;
      let showRetryBtn = true;
      let showHintBtn = true;
      let showNextBtn = false;
      let showExitBtn = false;
      let nextBtnLabel = 'Next Mistake';

      if (state.explore && state.explore.active) {
        const step = state.explore.idx >= 0 ? state.explore.history[state.explore.idx] : null;
        badgeText = 'LAB';
        badgeColor = '#26a69a';
        headline = step ? `Exploring ${step.san}` : 'Analysis Board';
        if (state.explore.analyzing) {
          text = 'Analyzing your variation with ' + (state.engineMode === 'stockfish' ? 'Stockfish...' : 'Local Engine...');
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
        nextBtnLabel = 'Back to Game';
        showExitBtn = state.explore.idx >= 0;
      } else if (state.playReviewMode && state.playReviewDone) {
        const total = state.playReviewQueue.length;
        const solved = state.playReviewQueue.filter(p => state.playReviewSolved[p]).length;
        badgeText = '★';
        badgeColor = '#81b64c';
        headline = `Practice Complete (${solved}/${total})`;
        text = solved === total && total > 0
          ? 'Perfect run! You found every stronger move in this game.'
          : `You solved ${solved} of ${total} mistakes. Tap Replay to run through them again!`;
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
          badgeText = meta.symbol;
          badgeColor = meta.color;
          if (state.playReviewMode) {
            const total = state.playReviewQueue.length;
            const posLabel = `${state.playReviewIdx + 1}/${total}`;
            if (state.retryFeedback === 'correct') {
              badgeText = '✓';
              badgeColor = '#81b64c';
              headline = `Found it! (${posLabel})`;
              text = `${info.bestMove ? info.bestMove.san : 'That'} is the engine's top move instead of ${move.san}.`;
              showRetryBtn = false;
              showHintBtn = false;
              nextBtnLabel = state.playReviewIdx + 1 < total ? 'Next Mistake' : 'Finish';
            } else {
              headline = `Play ${sideToMove} (${posLabel})`;
              if (state.retryFeedback === 'game_mistake') {
                text = `That's the ${meta.label.toLowerCase()} played in the game (${move.san}). Try finding a stronger move!`;
              } else if (state.retryFeedback === 'wrong') {
                const hintNudge = state.playReviewAttempts >= 2 ? ' Need a nudge? Tap Show Best.' : '';
                text = `${state.retryLastSan || 'That move'} isn't the best move. Try again!${hintNudge}`;
              } else if (state.retryFeedback === 'hint') {
                text = `Hint shown with the green arrow. Tap the piece to play the best move!`;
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
            headline = `${move.san} is ${meta.label}`;
            if (state.retryFeedback === 'correct') {
              text = `Awesome! ${info.bestMove ? info.bestMove.san : 'That move'} beats ${move.san} here!`;
            } else if (state.retryMode) {
              text = state.retryFeedback === 'wrong'
                ? `${state.retryLastSan || 'Not quite!'} isn't best — try a stronger move.`
                : state.retryFeedback === 'game_mistake'
                  ? `That's the ${meta.label.toLowerCase()} played in the game. Try something stronger!`
                  : 'Your turn! Tap a piece on the board to find a better move.';
            } else {
              text = info.comment;
            }
            evalStr = formatEval(info.evalAfter);
            showActions = ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(info.classification);
          }
        } else {
          headline = `Move ${Math.ceil(state.currentPly / 2)}: ${move.san}`;
          text = state.isAnalyzing ? 'Analyzing this move...' : 'Tap Re-analyze to evaluate this game.';
        }
      }

      // Sync both mobile inline bubble and desktop card
      ['', 'Desk'].forEach(suffix => {
        const pill = document.getElementById('coachBadgePill' + suffix);
        const head = document.getElementById('coachHeadline' + suffix);
        const body = document.getElementById('coachText' + suffix);
        const ev = document.getElementById('coachEvalChip' + suffix);
        const row = document.getElementById('coachActionRow' + suffix);
        const retryBtn = document.getElementById((suffix ? 'btnRetryMoveDesk' : 'btnRetryMove'));
        const hintBtn = document.getElementById((suffix ? 'btnShowBestLineDesk' : 'btnShowBestLine'));
        const nextBtn = document.getElementById((suffix ? 'btnNextMistakeDesk' : 'btnNextMistake'));
        const exitBtn = document.getElementById((suffix ? 'btnExitPlayReviewDesk' : 'btnExitPlayReview'));
        if (!pill) return;
        pill.textContent = badgeText;
        pill.style.backgroundColor = badgeColor;
        head.textContent = headline;
        body.textContent = text;
        ev.textContent = evalStr;
        row.classList.toggle('hidden', !showActions);
        if (retryBtn) retryBtn.classList.toggle('hidden', !showRetryBtn);
        if (hintBtn) hintBtn.classList.toggle('hidden', !showHintBtn);
        if (nextBtn) {
          nextBtn.classList.toggle('hidden', !showNextBtn);
          nextBtn.textContent = nextBtnLabel;
        }
        if (exitBtn) {
          exitBtn.classList.toggle('hidden', !showExitBtn);
          exitBtn.textContent = (state.explore && state.explore.active) ? 'Undo' : 'Exit';
        }
      });

      // Render plain-English tactical motif tags (hidden during pre-move retry)
      const motifContainers = [document.getElementById('coachMotifs'), document.getElementById('coachMotifsDesk')].filter(Boolean);
      if (state.currentPly > 0 && !state.retryMode && !(state.explore && state.explore.active) && state.analysis[state.currentPly - 1]) {
        const motifs = detectTacticalMotifs(state.fens[state.currentPly - 1], state.moves[state.currentPly - 1], state.analysis[state.currentPly - 1]);
        const motifHtml = motifs.map(m => `<span class="motif-pill ${m.kind}">${m.label}</span>`).join('');
        motifContainers.forEach(c => {
          c.innerHTML = motifHtml;
          c.classList.toggle('hidden', motifs.length === 0);
        });
      } else {
        motifContainers.forEach(c => { c.innerHTML = ''; c.classList.add('hidden'); });
      }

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
      state.retryMode = false; state.playReviewMode = false; state.solvedBestFen = null;
      Object.assign(state.explore, { active: true, basePly, returnPly, history, idx: history.length - 1 });
      playSound('move');
      renderBoard(); renderPlayerBars(); renderCoachPanel(); renderMovesTable();
      evaluateExplorePosition();
    }

    function updateReturnButton() {
      let b = document.getElementById('xReturn');
      if (!b) {
        b = document.createElement('button');
        b.id = 'xReturn'; b.type = 'button'; b.textContent = '← Return to game';
        b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom, 0px));z-index:40;background:#81b64c;color:#fff;font-weight:800;padding:12px 22px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.45);white-space:nowrap';
        b.onclick = exitExploreMode;
        document.body.appendChild(b);
      }
      b.style.display = state.explore && state.explore.active ? 'block' : 'none';
    }

    function renderEngineLines() {
      const containers = [document.getElementById('coachLines'), document.getElementById('coachLinesDesk')].filter(Boolean);
      if (!containers.length) return;

      const info = state.currentPly > 0 ? state.analysis[state.currentPly - 1] : null;
      const move = state.currentPly > 0 ? state.moves[state.currentPly - 1] : null;
      if (state.explore && state.explore.active) {
        const ex = state.explore;
        const pv = Array.isArray(ex.pvLine) ? ex.pvLine : [];
        const topLines = Array.isArray(ex.topLines) ? ex.topLines : [];
        const hasHistory = ex.history && ex.history.length > 0;
        if (!state.settings.showLines || (!hasHistory && !pv.length && !topLines.length)) {
          containers.forEach(c => { c.classList.add('hidden'); c.innerHTML = ''; });
          return;
        }
        let markup = '';
        if (hasHistory) {
          markup += `<div class="engine-line-row"><span class="engine-line-tag best">Your line</span>`;
          ex.history.forEach((step, idx) => {
            const activeCls = idx === ex.idx ? 'active' : '';
            const prefix = step.color === 'w' ? `${step.moveNum}.` : (idx === 0 ? `${step.moveNum}...` : '');
            markup += `<button type="button" class="pv-chip ${activeCls}" data-ex-idx="${idx}">${prefix}${step.san}</button>`;
          });
          markup += `</div>`;
        }
        const displayLines = topLines.length ? topLines : (pv.length ? [{ cp: ex.evalCp, line: pv }] : []);
        displayLines.slice(0, state.settings.numLines || 1).forEach((tl, li) => {
          const lineArr = tl.line || [];
          if (!lineArr.length) return;
          const tagTxt = li === 0 ? (ex.engineLabel || 'Top') : `Line ${li + 1}`;
          const tagStyle = li === 0 ? 'background:#e4f1d7;color:#3f6a1c;' : 'background:#e6e3dd;color:#4a4641;';
          markup += `<div class="engine-line-row"><span class="engine-line-tag" style="${tagStyle}">${tagTxt}</span>`;
          markup += `<span class="engine-line-eval">${tl.cp !== null && tl.cp !== undefined ? formatEval(tl.cp) : '...'}</span>`;
          lineArr.slice(0, 5).forEach((step, idx) => {
            const prefix = step.color === 'w' ? `${step.moveNum}.` : (idx === 0 ? `${step.moveNum}...` : '');
            markup += `<button type="button" class="pv-chip" data-ex-line="${li}" data-ex-play="${idx}" title="Play this move in your line">${prefix}${step.san}</button>`;
          });
          markup += `</div>`;
        });
        containers.forEach(c => {
          c.innerHTML = markup;
          c.classList.remove('hidden');
          c.querySelectorAll('[data-ex-idx]').forEach(btn => {
            btn.addEventListener('click', () => {
              const targetIdx = parseInt(btn.dataset.exIdx, 10);
              state.explore.idx = targetIdx;
              state.explore.selectedSq = null;
              renderBoard();
              evaluateExplorePosition();
            });
          });
          c.querySelectorAll('[data-ex-play]').forEach(btn => {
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
        });
        return;
      }

      const hideLines = !state.settings.showLines || !info || !move || state.retryMode || (state.playReviewMode && state.playReviewDone);

      if (hideLines) {
        containers.forEach(c => { c.classList.add('hidden'); c.innerHTML = ''; });
        return;
      }

      const isWeak = ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(info.classification);
      const afterLine = Array.isArray(info.afterLine) ? info.afterLine : [];
      const bestLine = Array.isArray(info.bestLine) ? info.bestLine : (info.bestMove ? [{ from: info.bestMove.from, to: info.bestMove.to, san: info.bestMove.san, moveNum: Math.ceil(state.currentPly / 2), color: move.color, fenAfter: null }] : []);

      const rows = [];
      const limit = Math.max(1, Math.min(3, parseInt(state.settings.numLines, 10) || 1));
      if (isWeak && afterLine.length > 0) {
        rows.push({ kind: 'after', tag: `After ${move.san}`, evalStr: formatEval(info.evalAfter), line: afterLine });
      }
      const reviewTopLines = Array.isArray(info.topLines) && info.topLines.length ? info.topLines : (bestLine.length ? [{ cp: info.evalBefore, line: bestLine }] : []);
      reviewTopLines.slice(0, limit).forEach((tl, li) => {
        if (!tl.line || !tl.line.length) return;
        const tag = li === 0 ? (isWeak ? 'Best line' : 'Engine line') : `Line ${li + 1}`;
        rows.push({ kind: 'best', lineKey: `top${li}`, tag, evalStr: formatEval(tl.cp !== undefined ? tl.cp : info.evalBefore), line: tl.line });
      });

      if (!rows.length) {
        containers.forEach(c => { c.classList.add('hidden'); c.innerHTML = ''; });
        return;
      }

      const buildHtml = () => {
        let out = '';
        rows.forEach(row => {
          out += `<div class="engine-line-row">`;
          out += `<span class="engine-line-tag ${row.kind}">${row.tag}</span>`;
          out += `<span class="engine-line-eval">${row.evalStr}</span>`;
          const key = row.lineKey || row.kind;
          row.line.forEach((step, idx) => {
            const isActive = state.linePreview && state.linePreview.kind === key && state.linePreview.index === idx;
            const activeCls = isActive ? (row.kind === 'after' ? 'active after-active' : 'active') : '';
            const prefix = step.color === 'w' ? `${step.moveNum}.` : (idx === 0 ? `${step.moveNum}...` : '');
            const disabledAttr = step.fenAfter ? '' : 'disabled style="cursor:default;opacity:0.85;"';
            out += `<button type="button" class="pv-chip ${activeCls}" data-pv-kind="${key}" data-pv-idx="${idx}" ${disabledAttr}>${prefix}${step.san}</button>`;
          });
          out += `</div>`;
        });
        return out;
      };

      const markup = buildHtml();
      containers.forEach(c => {
        c.innerHTML = markup;
        c.classList.remove('hidden');
        c.querySelectorAll('[data-pv-kind]').forEach(btn => {
          btn.addEventListener('click', () => {
            toggleLinePreview(btn.dataset.pvKind, parseInt(btn.dataset.pvIdx, 10));
          });
        });
        const clr = c.querySelector('[data-preview-clear]');
        if (clr) {
          clr.addEventListener('click', () => {
            state.linePreview = null;
            renderBoard();
            renderEngineLines();
          });
        }
      });
    }

    function renderMovesTable() {
      const container = document.getElementById('movesTable');
      container.innerHTML = '';
      document.getElementById('moveCountLabel').textContent = `${state.moves.length} plies`;

      const off = state.fens[0] && state.fens[0].split(' ')[1] === 'b' ? 1 : 0;
      for (let i = -off; i < state.moves.length; i += 2) {
        const row = document.createElement('div');
        row.className = 'grid grid-cols-[34px_1fr_1fr] items-center gap-1 px-1 py-0.5';

        const num = document.createElement('span');
        num.className = 'text-xs font-bold text-[#827f7a] text-right pr-1';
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
    }

    function makeMoveCell(idx) {
      const move = state.moves[idx];
      const info = state.analysis[idx];
      const cell = document.createElement('button');
      cell.className = 'move-cell text-left' + (state.currentPly === idx + 1 ? ' active' : '');
      const meta = info ? CLASS_META[info.classification] : null;
      cell.innerHTML = `
        ${meta ? `<span class="inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-black text-white shrink-0" style="background:${meta.color}">${meta.symbol}</span>` : ''}
        <span class="truncate">${move.san}</span>${state.spent && state.spent[idx] != null ? `<small class="opacity-60 ml-1">${state.spent[idx]}s</small>` : ''}
      `;
      cell.addEventListener('click', () => goToPly(idx + 1));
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
          if (['brilliant', 'great', 'miss', 'blunder', 'mistake'].includes(c)) {
            moments.push({ idx: i, move: state.moves[i], info });
          }
        } else if (filter === 'mistake') {
          if (c === 'mistake' || c === 'miss') moments.push({ idx: i, move: state.moves[i], info });
        } else if (c === filter) {
          moments.push({ idx: i, move: state.moves[i], info });
        }
      });

      document.getElementById('keyMomentsCount').textContent = `${moments.length} found`;
      if (moments.length === 0) {
        list.innerHTML = `<div class="text-xs text-[#9e9b97] bg-[#262421] rounded-lg p-2.5 text-center">${state.isAnalyzing ? 'Finding key moments...' : 'No major blunders or brilliancies detected.'}</div>`;
        return;
      }

      moments.slice(0, 8).forEach(({ idx, move, info }) => {
        const meta = CLASS_META[info.classification];
        const btn = document.createElement('button');
        btn.className = 'w-full flex items-center justify-between gap-2 bg-[#262421] hover:bg-[#3b3733] rounded-lg px-2.5 py-2 text-left transition';
        btn.innerHTML = `
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-white shrink-0" style="background:${meta.color}">${meta.symbol}</span>
            <div class="min-w-0">
              <div class="text-xs font-bold text-white truncate">${moveNo(idx)}${move.color === 'b' ? '...' : '.'} ${move.san} · ${meta.label}</div>
              <div class="text-[10px] text-[#9e9b97] truncate">${move.color === 'w' ? state.gameMeta.white : state.gameMeta.black}</div>
            </div>
          </div>
          <span class="text-[11px] font-extrabold text-[#d4d2cf] shrink-0">${formatEval(info.evalAfter)}</span>
        `;
        btn.addEventListener('click', () => goToPly(idx + 1));
        list.appendChild(btn);
      });
    }

    function renderSummaryTab() {
      const box = document.getElementById('classificationBreakdown');
      box.innerHTML = '';

      const order = ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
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
        row.className = 'grid grid-cols-[1fr_36px_36px] items-center gap-2 px-2 py-1 rounded';
        row.style.background = (wCounts[key] + bCounts[key]) > 0 ? meta.bg : 'transparent';
        row.innerHTML = `
          <div class="flex items-center gap-2 font-semibold">
            <span class="w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] font-black text-white" style="background:${meta.color}">${meta.symbol}</span>
            <span class="text-[#e5e5e5]">${meta.label}</span>
          </div>
          <span class="text-center font-extrabold text-white">${wCounts[key]}</span>
          <span class="text-center font-extrabold text-[#b3b0ac]">${bCounts[key]}</span>
        `;
        box.appendChild(row);
      });

      document.getElementById('statTimeControl').textContent = (state.gameMeta.timeClass || '--').toUpperCase();
      document.getElementById('statTotalMoves').textContent = Math.ceil(state.moves.length / 2);
      document.getElementById('statWhiteElo').textContent = state.gameMeta.whiteRating || '--';
      document.getElementById('statBlackElo').textContent = state.gameMeta.blackRating || '--';
    }

    function renderCharts() {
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
      if (state.explore && state.explore.active && state.explore.evalCp !== null) {
        const baseIdx = Math.max(0, Math.min(labels.length - 1, state.explore.basePly));
        const varIdx = Math.max(0, Math.min(labels.length - 1, baseIdx + Math.max(0, state.explore.idx + 1)));
        exploreOverlay[baseIdx] = data[baseIdx];
        exploreOverlay[varIdx] = Math.max(-10, Math.min(10, state.explore.evalCp / 100));
      }

      ['mini', 'full'].forEach(mode => {
        const canvasId = mode === 'mini' ? 'evalChartMini' : 'evalChartFull';
        const canvas = document.getElementById(canvasId);
        if (!canvas || typeof Chart === 'undefined') return;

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
          data: {
            labels,
            datasets: [{
              label: 'Eval',
              data,
              borderColor: '#f5f5f5',
              borderWidth: 2,
              pointRadius: mode === 'full' ? 2.5 : 0,
              pointHoverRadius: 5,
              tension: 0.25,
              fill: {
                target: 'origin',
                above: 'rgba(245, 245, 245, 0.72)',
                below: 'rgba(40, 38, 35, 0.85)'
              }
            }, {
              label: 'Your line',
              data: exploreOverlay,
              borderColor: '#26a69a',
              borderWidth: 2.5,
              borderDash: [4, 3],
              pointRadius: 4,
              pointBackgroundColor: '#26a69a',
              spanGaps: true,
              fill: false
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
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
                grid: { color: 'rgba(255,255,255,0.08)' },
                ticks: { display: mode === 'full', color: '#9e9b97', font: { size: 10 } }
              }
            }
          }
        });
      });
    }

    // =========================================================================
    // 9. NAVIGATION, RETRY MODE & INTERACTIONS
    // =========================================================================
    function goToPly(ply) {
      if (state.arrowPref !== undefined) { state.showBestArrow = state.arrowPref; state.arrowPref = undefined; }
      const clamped = Math.max(0, Math.min(state.moves.length, ply));
      if (clamped === state.currentPly && !state.retryMode) return;
      if (typeof clearDragGhosts === 'function') clearDragGhosts();
      state.retryMode = false;
      state.retrySelectedSq = null;
      state.retryFeedback = null;
      state.retryLastSan = null;
      state.solvedBestFen = null;
      state.linePreview = null;
      resetExploreState();
      state.currentPly = clamped;

      if (clamped > 0) {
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
    }

    function stopAutoPlay() {
      if (state.autoPlayTimer) {
        clearInterval(state.autoPlayTimer);
        state.autoPlayTimer = null;
        const btn = document.getElementById('btnAutoPlayDesktop');
        if (btn) btn.innerHTML = `<i data-lucide="play" class="w-4 h-4"></i>`;
        if (window.lucide) lucide.createIcons();
      }
    }

    function toggleAutoPlay() {
      if (state.autoPlayTimer) {
        stopAutoPlay();
        return;
      }
      const btn = document.getElementById('btnAutoPlayDesktop');
      if (btn) btn.innerHTML = `<i data-lucide="pause" class="w-4 h-4"></i>`;
      if (window.lucide) lucide.createIcons();
      state.autoPlayTimer = setInterval(() => {
        if (state.currentPly < state.moves.length) {
          goToPly(state.currentPly + 1);
        } else {
          stopAutoPlay();
        }
      }, 950);
    }

    function startRetryMode() {
      if (state.currentPly === 0) return;
      resetExploreState();
      state.retryMode = true;
      state.retrySelectedSq = null;
      state.retryFeedback = null;
      state.retryLastSan = null;
      state.solvedBestFen = null;
      state.linePreview = null;
      state.arrowPref ??= state.showBestArrow; state.showBestArrow = false;
      if (typeof clearDragGhosts === 'function') clearDragGhosts();
      renderBoard();
      renderPlayerBars();
      renderCoachPanel();
      showToast('Tap a piece to find the better move!');
    }

    function startPlayReview() {
      stopAutoPlay();
      const mistakes = getMistakePlies();
      if (!mistakes.length) {
        showToast(state.isAnalyzing ? 'Wait for analysis to finish first!' : 'Clean game — no mistakes to practice!');
        return;
      }
      resetExploreState();
      state.playReviewMode = true;
      state.playReviewQueue = mistakes;
      state.playReviewSolved = {};
      state.playReviewDone = false;
      goToPlayReviewIndex(0);
    }

    function stopPlayReview() {
      state.playReviewMode = false;
      state.playReviewDone = false;
      state.retryMode = false;
      state.retrySelectedSq = null;
      state.retryFeedback = null;
      state.retryLastSan = null;
      state.solvedBestFen = null;
      renderBoard();
      renderEvalBar();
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
      state.retrySelectedSq = null;
      state.retryFeedback = null;
      state.retryLastSan = null;
      state.solvedBestFen = null;
      state.linePreview = null;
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
      if (state.explore) state.explore.returnPly = undefined;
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
        engineLabel: '',
        analyzing: false,
        token: (state.explore ? state.explore.token + 1 : 1)
      };
    }

    function getCurrentExploreFen() {
      if (state.explore && state.explore.active && state.explore.idx >= 0 && state.explore.history[state.explore.idx]) {
        return state.explore.history[state.explore.idx].fenAfter;
      }
      return state.fens[state.explore && state.explore.active ? state.explore.basePly : state.currentPly] || new Chess().fen();
    }

    function exitExploreMode() {
      const targetPly = state.explore && state.explore.active ? (state.explore.returnPly ?? state.explore.basePly) : state.currentPly;
      resetExploreState();
      state.currentPly = targetPly;
      renderBoard();
      renderEvalBar();
      renderCoachPanel();
      renderMovesTable();
    }

    function undoExploreMove() {
      if (!state.explore || !state.explore.active) return;
      if (state.explore.idx > 0) {
        state.explore.idx -= 1;
        state.explore.selectedSq = null;
        renderBoard();
        evaluateExplorePosition();
      } else {
        exitExploreMode();
      }
    }

    function stepExploreForward() {
      if (!state.explore || !state.explore.active) return;
      if (state.explore.idx + 1 < state.explore.history.length) {
        state.explore.idx += 1;
        state.explore.selectedSq = null;
        playSound('move');
        renderBoard();
        evaluateExplorePosition();
      }
    }

    async function evaluateExplorePosition() {
      if (!state.explore || !state.explore.active) return;
      const token = ++state.explore.token;
      const fen = getCurrentExploreFen();
      const c = new Chess(fen);
      if (c.in_checkmate()) {
        state.explore.evalCp = c.turn() === 'w' ? -99999 : 99999;
        state.explore.bestMove = null;
        state.explore.pvLine = [];
        state.explore.analyzing = false;
        state.explore.engineLabel = 'Mate';
        renderEvalBar(); renderBoard(); renderCoachPanel();
        return;
      }
      if (c.in_draw() || c.in_stalemate()) {
        state.explore.evalCp = 0;
        state.explore.bestMove = null;
        state.explore.pvLine = [];
        state.explore.analyzing = false;
        state.explore.engineLabel = 'Draw';
        renderEvalBar(); renderBoard(); renderCoachPanel();
        return;
      }

      state.explore.analyzing = true;
      renderCoachPanel();

      if (typeof window.evaluateCustomPosition === 'function' && state.engineMode === 'stockfish') {
        try {
          const res = await window.evaluateCustomPosition(fen);
          if (token !== state.explore.token || !state.explore.active) return;
          state.explore.evalCp = res.cp;
          state.explore.bestMove = res.bestMove;
          state.explore.pvLine = res.pvLine || [];
          state.explore.topLines = res.topLines || [];
          state.explore.engineLabel = `Stockfish d${res.depth || 11}`;
          state.explore.analyzing = false;
          renderEvalBar(); renderBoard(); renderPlayerBars(); renderCoachPanel(); renderCharts();
          engineReply();
          return;
        } catch (err) {
          console.warn('Live Stockfish explore failed, using local fallback:', err);
        }
      }

      // Local fallback
      if (token !== state.explore.token || !state.explore.active) return;
      const local = findBestMoves(fen, 2);
      state.explore.evalCp = local.bestEval;
      state.explore.bestMove = local.bestMove;
      state.explore.pvLine = local.bestMove ? [{
        from: local.bestMove.from,
        to: local.bestMove.to,
        san: local.bestMove.san,
        fenAfter: (() => { const tmp = new Chess(fen); tmp.move({ from: local.bestMove.from, to: local.bestMove.to, promotion: 'q' }); return tmp.fen(); })(),
        moveNum: parseInt(fen.split(' ')[5], 10) || 1,
        color: fen.split(' ')[1]
      }] : [];
      state.explore.engineLabel = 'Local d2';
      state.explore.analyzing = false;
      renderEvalBar(); renderBoard(); renderCoachPanel();
      engineReply();
    }

    function onSquareClick(sqName, promo) {
      if (state.linePreview) {
        state.linePreview = null;
        renderBoard();
        renderCoachPanel();
        return;
      }

      // Free Explore / Analysis Board mode whenever NOT in Retry / Play the Review
      if (!state.retryMode) {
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
          stopAutoPlay();
          if (!state.explore.active) {
            state.explore.active = true;
            state.explore.basePly = state.currentPly;
            state.explore.history = [];
            state.explore.idx = -1;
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

      if (!promo && needsPromotion(chess, state.retrySelectedSq, sqName) && chess.moves({ verbose: true }).some(m => m.from === state.retrySelectedSq && m.to === sqName)) {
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
        if (state.playReviewMode) {
          state.playReviewSolved[state.currentPly] = true;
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
    async function fetchChessComGames(username) {
      const clean = username.trim().toLowerCase();
      if (!clean) return;

      const status = document.getElementById('fetchStatusMsg');
      const wrap = document.getElementById('fetchedGamesWrap');
      const list = document.getElementById('fetchedGamesList');
      const btn = document.getElementById('btnFetchGames');

      status.classList.remove('hidden');
      status.className = 'text-[11px] mt-2 text-[#b3b0ac]';
      status.textContent = `Looking up "${clean}" on Chess.com...`;
      btn.disabled = true;

      try {
        const archRes = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(clean)}/games/archives`);
        if (!archRes.ok) {
          throw new Error(archRes.status === 404 ? `Player "${clean}" not found on Chess.com.` : `Chess.com returned error ${archRes.status}.`);
        }
        const archData = await archRes.json();
        const archives = archData.archives || [];
        if (archives.length === 0) {
          throw new Error(`No public games found for "${clean}".`);
        }

        // Pull latest 1-2 monthly archives so user gets plenty of games
        let allGames = [];
        for (let i = archives.length - 1; i >= Math.max(0, archives.length - 2); i--) {
          const gRes = await fetch(archives[i]);
          if (gRes.ok) {
            const gData = await gRes.json();
            if (Array.isArray(gData.games)) {
              allGames = allGames.concat(gData.games);
            }
          }
          if (allGames.length >= 25) break;
        }

        allGames = allGames
          .filter(g => g.pgn)
          .sort((a, b) => (b.end_time || 0) - (a.end_time || 0))
          .slice(0, 30);

        if (allGames.length === 0) {
          throw new Error(`No standard PGN games available for "${clean}".`);
        }

        state.fetchedGames = allGames.map(g => ({ ...g, _user: clean }));
        try { localStorage.setItem('kr_last_user', clean); } catch (_) {}

        status.className = 'text-[11px] mt-2 text-[#96c75d] font-semibold';
        status.textContent = `Loaded ${state.fetchedGames.length} recent games for ${clean}.`;
        wrap.classList.remove('hidden');
        wrap.classList.add('flex');
        renderFetchedGamesList();
      } catch (err) {
        status.className = 'text-[11px] mt-2 text-[#ff7769] font-semibold';
        status.textContent = err.message || 'Could not reach Chess.com right now. Try pasting a PGN below.';
        list.innerHTML = '';
      } finally {
        btn.disabled = false;
      }
    }

    function renderFetchedGamesList() {
      const list = document.getElementById('fetchedGamesList');
      const filter = document.getElementById('timeClassFilter').value;
      list.innerHTML = '';

      const filtered = state.fetchedGames.filter(g => filter === 'all' || g.time_class === filter);
      if (filtered.length === 0) {
        list.innerHTML = `<div class="text-xs text-[#9e9b97] text-center py-3">No ${filter} games in this batch.</div>`;
        return;
      }

      filtered.forEach(g => {
        const userLower = g._user;
        const isWhite = g.white.username.toLowerCase() === userLower;
        const me = isWhite ? g.white : g.black;
        const opp = isWhite ? g.black : g.white;

        let resLabel = 'Draw';
        let resColor = '#827f7a';
        if (me.result === 'win') { resLabel = 'Win'; resColor = '#81b64c'; }
        else if (['checkmated','resigned','timeout','abandoned','lose'].includes(me.result)) { resLabel = 'Loss'; resColor = '#fa412d'; }

        const dateStr = g.end_time ? new Date(g.end_time * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';

        const btn = document.createElement('button');
        btn.className = 'w-full flex items-center justify-between gap-2 bg-[#262421] hover:bg-[#3f3b37] rounded-lg px-2.5 py-2 text-left transition border border-transparent hover:border-[#81b64c]';
        btn.innerHTML = `
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-2.5 h-8 rounded-full shrink-0" style="background:${resColor}"></span>
            <div class="min-w-0">
              <div class="text-xs font-bold text-white truncate">vs ${opp.username} <span class="text-[#9e9b97] font-semibold">(${opp.rating})</span></div>
              <div class="text-[10px] text-[#9e9b97] flex items-center gap-1.5">
                <span class="uppercase font-bold">${g.time_class || 'game'}</span>
                <span>•</span>
                <span>${isWhite ? 'White' : 'Black'}</span>
                <span>•</span>
                <span>${dateStr}</span>
              </div>
            </div>
          </div>
          <span class="text-[11px] font-extrabold px-2 py-0.5 rounded text-white shrink-0" style="background:${resColor}">${resLabel}</span>
        `;
        btn.addEventListener('click', () => {
          loadGameFromPgn(g.pgn, {
            white: g.white.username,
            whiteRating: String(g.white.rating || ''),
            black: g.black.username,
            blackRating: String(g.black.rating || ''),
            timeClass: g.time_class || 'rapid',
            flipForBlack: !isWhite
          });
        });
        list.appendChild(btn);
      });
    }


    // =========================================================================
    // 11. EVENT LISTENERS & INIT
    // =========================================================================
    // Touch- & Mouse-friendly Drag-and-Drop (with scroll/cancel ghost cleanup for iOS)
    let dragState = null;
    function clearDragGhosts() {
      document.querySelectorAll('.drag-ghost').forEach(el => {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      });
    }
    function startPieceDrag(ev, fromSq, piece, turnColor) {
      if (ev.button && ev.button !== 0) return;
      if (!piece || piece.color !== turnColor) return;
      if (state.linePreview) return;
      // Clean up any leftover ghost before starting a new gesture
      clearDragGhosts();
      const pointerId = ev.pointerId;
      dragState = { from: fromSq, piece, pointerId, startX: ev.clientX, startY: ev.clientY, ghost: null, moved: false };
      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        window.removeEventListener('blur', onCancel);
        document.removeEventListener('scroll', onCancel, true);
        clearDragGhosts();
        dragState = null;
      };
      const onCancel = () => {
        cleanup();
      };
      const onMove = (me) => {
        if (!dragState || (pointerId !== undefined && me.pointerId !== pointerId)) return;
        const dx = me.clientX - dragState.startX;
        const dy = me.clientY - dragState.startY;
        if (!dragState.moved && Math.hypot(dx, dy) < 10) return;
        if (!dragState.moved) {
          dragState.moved = true;
          clearDragGhosts();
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
          onSquareClick(toSq);
        }
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('blur', onCancel);
      document.addEventListener('scroll', onCancel, true);
    }

    function syncHintButtons() {
      document.querySelectorAll('[data-action="hint"]').forEach(btn => {
        btn.classList.toggle('hint-on', !!state.showBestArrow);
        btn.setAttribute('aria-pressed', state.showBestArrow ? 'true' : 'false');
      });
    }

    function toggleHintArrow() {
      state.showBestArrow = !state.showBestArrow;
      if (state.retryMode) {
        state.retryFeedback = state.showBestArrow ? 'hint' : null;
        renderCoachPanel();
      }
      syncHintButtons();
      renderBoard();
      showToast(state.showBestArrow ? 'Best-move arrow ON' : 'Best-move arrow OFF');
    }

    function bindEvents() {
      // Tabs (horizontal & iPhone Duo vertical rail)
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => setTab(btn.dataset.tab));
      });
      document.querySelectorAll('.duo-rail-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          const tab = btn.dataset.railTab;
          setTab(tab);
          if (window.innerWidth < 768) {
            const panel = document.querySelector('.desktop-side-panel');
            if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });

      const railImportBtn = document.getElementById('btnOpenImportRail');
      if (railImportBtn) {
        railImportBtn.addEventListener('click', () => {
          document.getElementById('btnOpenImportTop').click();
        });
      }

      // Top import button: open Import tab, scroll into view (on folded/phone), pulse border & focus username input
      document.getElementById('btnOpenImportTop').addEventListener('click', () => {
        setTab('import');
        const panel = document.querySelector('.desktop-side-panel');
        if (panel) {
          panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
          panel.classList.remove('import-highlight');
          void panel.offsetWidth;
          panel.classList.add('import-highlight');
          setTimeout(() => panel.classList.remove('import-highlight'), 1900);
        }
        setTimeout(() => {
          const input = document.getElementById('chessComUsername');
          if (input) input.focus({ preventScroll: true });
        }, 250);
      });

      // Mute toggle (syncs horizontal header & Duo vertical rail icons)
      const toggleMute = () => {
        isMuted = !isMuted;
        ['muteIcon', 'muteIconRail'].forEach(id => {
          const icon = document.getElementById(id);
          if (icon) icon.setAttribute('data-lucide', isMuted ? 'volume-x' : 'volume-2');
        });
        if (window.lucide) lucide.createIcons();
        showToast(isMuted ? 'Sound muted' : 'Sound on');
      };
      document.getElementById('btnToggleMute').addEventListener('click', toggleMute);
      const railMuteBtn = document.getElementById('btnToggleMuteRail');
      if (railMuteBtn) railMuteBtn.addEventListener('click', toggleMute);

      // Playback & board controls
      document.querySelectorAll('[data-action]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.action;
          if (act === 'first') goToPly(0);
          else if (act === 'prev') {
            if (state.explore && state.explore.active) undoExploreMove();
            else goToPly(state.currentPly - 1);
          } else if (act === 'next') {
            if (state.explore && state.explore.active) stepExploreForward();
            else goToPly(state.currentPly + 1);
          }
          else if (act === 'last') goToPly(state.moves.length);
          else if (act === 'flip') {
            state.flipped = !state.flipped;
            renderBoard(); renderEvalBar(); renderPlayerBars();
          } else if (act === 'hint') {
            toggleHintArrow();
          } else if (act === 'play') {
            toggleAutoPlay();
          }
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
      ['btnNextMistake', 'btnNextMistakeDesk'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => {
          if (state.explore && state.explore.active) exitExploreMode();
          else advancePlayReview();
        });
      });
      ['btnExitPlayReview', 'btnExitPlayReviewDesk'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => {
          if (state.explore && state.explore.active) undoExploreMove();
          else stopPlayReview();
        });
      });

      // Retry & Show Best buttons (mobile + desktop)
      ['btnRetryMove', 'btnRetryMoveDesk'].forEach(id => {
        document.getElementById(id).addEventListener('click', startRetryMode);
      });
      ['btnShowBestLine', 'btnShowBestLineDesk'].forEach(id => {
        document.getElementById(id).addEventListener('click', () => {
          state.showBestArrow = true;
          state.retryFeedback = 'hint';
          renderBoard();
          const info = state.analysis[state.currentPly - 1];
          if (info && info.bestMove) {
            showToast(`Best move: ${info.bestMove.san}`);
          }
        });
      });

      document.getElementById('engineModeSelect').addEventListener('change', e => {
        state.engineMode = e.target.value;
        try { localStorage.setItem('kr_engine_mode', state.engineMode); } catch (_) {}
        runFullAnalysis();
      });
      document.getElementById('btnReanalyze').addEventListener('click', () => runFullAnalysis());

      // Settings modal & persistence
      const openSettings = () => document.getElementById('settingsModal').classList.remove('hidden');
      const closeSettings = () => document.getElementById('settingsModal').classList.add('hidden');
      document.getElementById('btnOpenSettings').addEventListener('click', openSettings);
      const inlineSet = document.getElementById('btnOpenSettingsInline');
      if (inlineSet) inlineSet.addEventListener('click', openSettings);
      document.getElementById('btnCloseSettings').addEventListener('click', closeSettings);
      document.getElementById('settingsModal').addEventListener('click', e => {
        if (e.target.id === 'settingsModal') closeSettings();
      });
      document.querySelectorAll('#themeSwatches .theme-swatch').forEach(btn => {
        btn.addEventListener('click', () => {
          state.settings.theme = btn.dataset.theme;
          saveJsonLS(LS_SETTINGS_KEY, state.settings);
          applySettings();
        });
      });
      document.getElementById('sfDepthSlider').addEventListener('input', e => {
        state.settings.sfDepth = parseInt(e.target.value, 10) || 12;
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
      document.querySelectorAll('#numLinesButtons [data-num-lines]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.settings.numLines = parseInt(btn.dataset.numLines, 10) || 1;
          saveJsonLS(LS_SETTINGS_KEY, state.settings);
          applySettings();
          showToast(`Showing up to ${state.settings.numLines} engine line${state.settings.numLines === 1 ? '' : 's'}`);
        });
      });

      // Key Moments filter pills
      document.querySelectorAll('#keyMomentsFilters .km-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          state.keyMomentFilter = btn.dataset.kmFilter;
          document.querySelectorAll('#keyMomentsFilters .km-pill').forEach(b => b.classList.toggle('active', b === btn));
          renderKeyMoments();
        });
      });

      // Copy FEN & Export PGN
      document.getElementById('btnCopyFen').addEventListener('click', () => {
        const fen = (state.explore && state.explore.active) ? getCurrentExploreFen() : (state.fens[state.currentPly] || new Chess().fen());
        copyTextSafe(fen, 'FEN copied to clipboard!');
      });
      document.getElementById('btnExportPgn').addEventListener('click', () => {
        copyTextSafe(buildExportPgn(), 'Annotated PGN copied!');
      });

      // Clear Mistake Vault
      const clearVaultBtn = document.getElementById('btnClearVault');
      if (clearVaultBtn) {
        clearVaultBtn.addEventListener('click', () => {
          saveJsonLS(LS_VAULT_KEY, []);
          renderMistakeVault();
          showToast('Mistake Vault cleared');
        });
      }

      // Keyboard shortcuts (desktop / unfolded iPad / external keyboard)
      document.addEventListener('keydown', e => {
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (['input', 'textarea', 'select'].includes(tag)) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (state.explore && state.explore.active) undoExploreMove();
          else goToPly(state.currentPly - 1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (state.explore && state.explore.active) stepExploreForward();
          else goToPly(state.currentPly + 1);
        } else if (e.key === 'Home') {
          e.preventDefault(); goToPly(0);
        } else if (e.key === 'End') {
          e.preventDefault(); goToPly(state.moves.length);
        } else if (e.key === 'f' || e.key === 'F') {
          state.flipped = !state.flipped;
          renderBoard(); renderEvalBar(); renderPlayerBars();
        } else if (e.key === 'h' || e.key === 'H') {
          toggleHintArrow();
        } else if (e.key === 'm' || e.key === 'M') {
          document.getElementById('btnToggleMute').click();
        } else if (e.key === 'e' || e.key === 'E') {
          if (state.explore && state.explore.active) exitExploreMode();
          else if (state.playReviewMode) stopPlayReview();
        } else if (e.key === ' ') {
          e.preventDefault();
          toggleAutoPlay();
        }
      });

      // Chess.com import form
      document.getElementById('chessComForm').addEventListener('submit', e => {
        e.preventDefault();
        fetchChessComGames(document.getElementById('chessComUsername').value);
      });
      document.getElementById('timeClassFilter').addEventListener('change', renderFetchedGamesList);

      // PGN import button
      document.getElementById('btnLoadPgn').addEventListener('click', () => {
        const raw = document.getElementById('pgnInput').value.trim();
        if (!raw) {
          showToast('Paste a PGN first.');
          return;
        }
        loadGameFromPgn(raw);
      });

    }

    window.addEventListener('load', () => {
      if (window.lucide) lucide.createIcons();
      bindEvents();

      // Restore last searched Chess.com username if available
      try {
        const saved = localStorage.getItem('kr_last_user');
        if (saved) document.getElementById('chessComUsername').value = saved;
        const savedEngine = localStorage.getItem('kr_engine_mode');
        if (savedEngine === 'local' || savedEngine === 'stockfish') {
          state.engineMode = savedEngine;
          document.getElementById('engineModeSelect').value = savedEngine;
        }
      } catch (_) {}

      // Restore saved settings, game library & mistake vault
      const savedSet = loadJsonLS(LS_SETTINGS_KEY, null);
      if (savedSet) state.settings = Object.assign({}, state.settings, savedSet);
      applySettings();
      renderSavedLibrary();
      renderMistakeVault();

      // Force WebKit to recompute position:fixed bars (bottom controls, rail, header) after iPhone Duo fold/unfold transitions
      let viewportTimer = null;
      const syncFixedChrome = () => {
        const bar = document.querySelector('.mobile-controls-bar');
        const rail = document.querySelector('.duo-rail');
        const hdr = document.querySelector('.safe-header');
        [bar, rail, hdr].forEach(el => {
          if (!el) return;
          el.style.transform = 'translate3d(0, 0, 0.1px)';
          void el.offsetHeight;
          el.style.transform = '';
        });
        if (state.charts) {
          Object.values(state.charts).forEach(ch => { try { ch && ch.resize(); } catch (_) {} });
        }
      };
      const scheduleViewportSync = () => {
        if (typeof clearDragGhosts === 'function') clearDragGhosts();
        requestAnimationFrame(syncFixedChrome);
        clearTimeout(viewportTimer);
        viewportTimer = setTimeout(syncFixedChrome, 220);
      };
      window.addEventListener('resize', scheduleViewportSync);
      window.addEventListener('orientationchange', scheduleViewportSync);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', scheduleViewportSync);
      }

      // Start with a clean starting board ready for Import or free exploration
      state.fens = [new Chess().fen()];
      renderAll();
    });
  