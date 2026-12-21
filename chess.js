
    // =========================================================================
    // 0. SELF-CONTAINED CHESS RULES & PGN ENGINE (Zero external dependency)
    // =========================================================================
    class Chess {
      constructor(fen) {
        this.START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
        this._headers = {};
        this._history = [];
        this.load(fen || this.START_FEN);
      }

      load(fen) {
        const parts = (fen || this.START_FEN).trim().split(/\s+/);
        const rows = parts[0].split('/');
        this._board = Array.from({ length: 8 }, () => Array(8).fill(null));
        for (let r = 0; r < 8; r++) {
          let c = 0;
          for (const ch of rows[r]) {
            if (/[1-8]/.test(ch)) c += parseInt(ch, 10);
            else {
              this._board[r][c] = {
                type: ch.toLowerCase(),
                color: ch === ch.toUpperCase() ? 'w' : 'b'
              };
              c++;
            }
          }
        }
        this._turn = parts[1] || 'w';
        this._castling = parts[2] || '-';
        this._ep = parts[3] && parts[3] !== '-' ? parts[3] : null;
        this._halfmove = parseInt(parts[4] || '0', 10);
        this._fullmove = parseInt(parts[5] || '1', 10);
        this._history = [];
        return true;
      }

      fen() {
        let out = '';
        for (let r = 0; r < 8; r++) {
          let empty = 0;
          for (let c = 0; c < 8; c++) {
            const p = this._board[r][c];
            if (!p) empty++;
            else {
              if (empty) { out += empty; empty = 0; }
              out += p.color === 'w' ? p.type.toUpperCase() : p.type;
            }
          }
          if (empty) out += empty;
          if (r < 7) out += '/';
        }
        return `${out} ${this._turn} ${this._castling || '-'} ${this._ep || '-'} ${this._halfmove} ${this._fullmove}`;
      }

      board() {
        return this._board.map(row => row.map(cell => cell ? { ...cell } : null));
      }

      turn() { return this._turn; }
      header() { return { ...this._headers }; }

      _sqToRC(sq) { return [8 - parseInt(sq[1], 10), sq.charCodeAt(0) - 97]; }
      _rcToSq(r, c) { return 'abcdefgh'[c] + (8 - r); }

      get(sq) {
        const [r, c] = this._sqToRC(sq);
        if (r < 0 || r > 7 || c < 0 || c > 7) return null;
        const p = this._board[r][c];
        return p ? { ...p } : null;
      }

      _findKing(color) {
        for (let r = 0; r < 8; r++)
          for (let c = 0; c < 8; c++)
            if (this._board[r][c] && this._board[r][c].type === 'k' && this._board[r][c].color === color)
              return [r, c];
        return null;
      }

      _isAttacked(r, c, byColor) {
        const b = this._board;
        // Pawns
        const pr = byColor === 'w' ? r + 1 : r - 1;
        if (pr >= 0 && pr < 8) {
          for (const dc of [-1, 1]) {
            const pc = c + dc;
            if (pc >= 0 && pc < 8 && b[pr][pc] && b[pr][pc].color === byColor && b[pr][pc].type === 'p') return true;
          }
        }
        // Knights
        for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] && b[nr][nc].color === byColor && b[nr][nc].type === 'n') return true;
        }
        // King
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr][nc] && b[nr][nc].color === byColor && b[nr][nc].type === 'k') return true;
          }
        }
        // Rook / Queen
        for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
          let nr = r + dr, nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const p = b[nr][nc];
            if (p) {
              if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
              break;
            }
            nr += dr; nc += dc;
          }
        }
        // Bishop / Queen
        for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
          let nr = r + dr, nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const p = b[nr][nc];
            if (p) {
              if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
              break;
            }
            nr += dr; nc += dc;
          }
        }
        return false;
      }

      _inCheck(color) {
        const k = this._findKing(color);
        if (!k) return false;
        return this._isAttacked(k[0], k[1], color === 'w' ? 'b' : 'w');
      }

      in_check() { return this._inCheck(this._turn); }

      _genPseudoMoves(onlySquare = null) {
        const moves = [];
        const us = this._turn;
        const them = us === 'w' ? 'b' : 'w';
        const b = this._board;

        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = b[r][c];
            if (!p || p.color !== us) continue;
            const from = this._rcToSq(r, c);
            if (onlySquare && from !== onlySquare) continue;

            if (p.type === 'p') {
              const dir = us === 'w' ? -1 : 1;
              const startRank = us === 'w' ? 6 : 1;
              const promoRank = us === 'w' ? 0 : 7;
              const r1 = r + dir;
              if (r1 >= 0 && r1 < 8 && !b[r1][c]) {
                if (r1 === promoRank) {
                  for (const pr of ['q','r','b','n'])
                    moves.push({ from, to: this._rcToSq(r1, c), piece: 'p', color: us, promotion: pr, flags: 'np' });
                } else {
                  moves.push({ from, to: this._rcToSq(r1, c), piece: 'p', color: us, flags: 'n' });
                  const r2 = r + dir * 2;
                  if (r === startRank && !b[r2][c]) {
                    moves.push({ from, to: this._rcToSq(r2, c), piece: 'p', color: us, flags: 'b' });
                  }
                }
              }
              for (const dc of [-1, 1]) {
                const nc = c + dc;
                if (nc < 0 || nc > 7 || r1 < 0 || r1 > 7) continue;
                const to = this._rcToSq(r1, nc);
                const target = b[r1][nc];
                if (target && target.color === them) {
                  if (r1 === promoRank) {
                    for (const pr of ['q','r','b','n'])
                      moves.push({ from, to, piece: 'p', color: us, captured: target.type, promotion: pr, flags: 'cp' });
                  } else {
                    moves.push({ from, to, piece: 'p', color: us, captured: target.type, flags: 'c' });
                  }
                } else if (this._ep === to) {
                  moves.push({ from, to, piece: 'p', color: us, captured: 'p', flags: 'e' });
                }
              }
            } else if (p.type === 'n') {
              for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
                const nr = r + dr, nc = c + dc;
                if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
                const t = b[nr][nc];
                if (!t) moves.push({ from, to: this._rcToSq(nr, nc), piece: 'n', color: us, flags: 'n' });
                else if (t.color === them) moves.push({ from, to: this._rcToSq(nr, nc), piece: 'n', color: us, captured: t.type, flags: 'c' });
              }
            } else if (p.type === 'k') {
              for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                  if (!dr && !dc) continue;
                  const nr = r + dr, nc = c + dc;
                  if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
                  const t = b[nr][nc];
                  if (!t) moves.push({ from, to: this._rcToSq(nr, nc), piece: 'k', color: us, flags: 'n' });
                  else if (t.color === them) moves.push({ from, to: this._rcToSq(nr, nc), piece: 'k', color: us, captured: t.type, flags: 'c' });
                }
              }
              const homeRank = us === 'w' ? 7 : 0;
              if (r === homeRank && c === 4 && !this._inCheck(us)) {
                const kFlag = us === 'w' ? 'K' : 'k';
                const qFlag = us === 'w' ? 'Q' : 'q';
                if (this._castling.includes(kFlag) && !b[homeRank][5] && !b[homeRank][6] &&
                    !this._isAttacked(homeRank, 5, them) && !this._isAttacked(homeRank, 6, them)) {
                  moves.push({ from, to: this._rcToSq(homeRank, 6), piece: 'k', color: us, flags: 'k' });
                }
                if (this._castling.includes(qFlag) && !b[homeRank][3] && !b[homeRank][2] && !b[homeRank][1] &&
                    !this._isAttacked(homeRank, 3, them) && !this._isAttacked(homeRank, 2, them)) {
                  moves.push({ from, to: this._rcToSq(homeRank, 2), piece: 'k', color: us, flags: 'q' });
                }
              }
            } else {
              const dirs = p.type === 'b' ? [[-1,-1],[-1,1],[1,-1],[1,1]]
                : p.type === 'r' ? [[-1,0],[1,0],[0,-1],[0,1]]
                : [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
              for (const [dr, dc] of dirs) {
                let nr = r + dr, nc = c + dc;
                while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
                  const t = b[nr][nc];
                  if (!t) moves.push({ from, to: this._rcToSq(nr, nc), piece: p.type, color: us, flags: 'n' });
                  else {
                    if (t.color === them) moves.push({ from, to: this._rcToSq(nr, nc), piece: p.type, color: us, captured: t.type, flags: 'c' });
                    break;
                  }
                  nr += dr; nc += dc;
                }
              }
            }
          }
        }
        return moves;
      }

      _applyRaw(m) {
        const snapshot = {
          move: m,
          castling: this._castling,
          ep: this._ep,
          halfmove: this._halfmove,
          fullmove: this._fullmove,
          turn: this._turn,
          capturedObj: null,
          epCapturedPos: null
        };
        const [fr, fc] = this._sqToRC(m.from);
        const [tr, tc] = this._sqToRC(m.to);
        const piece = this._board[fr][fc];
        snapshot.capturedObj = this._board[tr][tc];

        this._board[fr][fc] = null;
        if (m.flags === 'e') {
          const capR = m.color === 'w' ? tr + 1 : tr - 1;
          snapshot.capturedObj = this._board[capR][tc];
          snapshot.epCapturedPos = [capR, tc];
          this._board[capR][tc] = null;
        }
        this._board[tr][tc] = m.promotion ? { type: m.promotion, color: m.color } : piece;

        if (m.flags === 'k') {
          this._board[tr][5] = this._board[tr][7];
          this._board[tr][7] = null;
        } else if (m.flags === 'q') {
          this._board[tr][3] = this._board[tr][0];
          this._board[tr][0] = null;
        }

        // Update castling rights
        let ca = this._castling;
        if (ca !== '-') {
          if (m.piece === 'k') ca = ca.replace(m.color === 'w' ? /[KQ]/g : /[kq]/g, '');
          if (m.from === 'h1' || m.to === 'h1') ca = ca.replace('K', '');
          if (m.from === 'a1' || m.to === 'a1') ca = ca.replace('Q', '');
          if (m.from === 'h8' || m.to === 'h8') ca = ca.replace('k', '');
          if (m.from === 'a8' || m.to === 'a8') ca = ca.replace('q', '');
          this._castling = ca || '-';
        }

        // En passant target
        this._ep = (m.flags === 'b') ? this._rcToSq((fr + tr) / 2, fc) : null;
        this._halfmove = (m.piece === 'p' || m.captured) ? 0 : this._halfmove + 1;
        if (this._turn === 'b') this._fullmove++;
        this._turn = this._turn === 'w' ? 'b' : 'w';
        this._history.push(snapshot);
      }

      _undoRaw() {
        const s = this._history.pop();
        if (!s) return null;
        const m = s.move;
        const [fr, fc] = this._sqToRC(m.from);
        const [tr, tc] = this._sqToRC(m.to);
        this._board[fr][fc] = { type: m.piece, color: m.color };
        if (m.flags === 'e') {
          this._board[tr][tc] = null;
          this._board[s.epCapturedPos[0]][s.epCapturedPos[1]] = s.capturedObj;
        } else {
          this._board[tr][tc] = s.capturedObj;
        }
        if (m.flags === 'k') {
          this._board[tr][7] = this._board[tr][5];
          this._board[tr][5] = null;
        } else if (m.flags === 'q') {
          this._board[tr][0] = this._board[tr][3];
          this._board[tr][3] = null;
        }
        this._castling = s.castling;
        this._ep = s.ep;
        this._halfmove = s.halfmove;
        this._fullmove = s.fullmove;
        this._turn = s.turn;
        return m;
      }

      _buildSan(m, legalMoves) {
        if (m.flags === 'k') return 'O-O';
        if (m.flags === 'q') return 'O-O-O';
        let san = '';
        if (m.piece !== 'p') {
          san += m.piece.toUpperCase();
          const others = legalMoves.filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
          if (others.length > 0) {
            const sameFile = others.some(o => o.from[0] === m.from[0]);
            const sameRank = others.some(o => o.from[1] === m.from[1]);
            if (!sameFile) san += m.from[0];
            else if (!sameRank) san += m.from[1];
            else san += m.from;
          }
        } else if (m.captured) {
          san += m.from[0];
        }
        if (m.captured) san += 'x';
        san += m.to;
        if (m.promotion) san += '=' + m.promotion.toUpperCase();
        return san;
      }

      moves(opts = {}) {
        const pseudo = this._genPseudoMoves(opts.square || null);
        const us = this._turn;
        const legal = [];
        for (const m of pseudo) {
          this._applyRaw(m);
          const bad = this._inCheck(us);
          this._undoRaw();
          if (!bad) legal.push(m);
        }
        // Always compute SAN cleanly
        const allLegal = opts.square ? this._genAllLegalRaw() : legal;
        for (const m of legal) {
          let san = this._buildSan(m, allLegal);
          this._applyRaw(m);
          if (this._inCheck(this._turn)) {
            const replies = this._genAllLegalRaw();
            san += replies.length === 0 ? '#' : '+';
          }
          this._undoRaw();
          m.san = san;
        }
        return opts.verbose ? legal : legal.map(m => m.san);
      }

      _genAllLegalRaw() {
        const us = this._turn;
        const legal = [];
        for (const m of this._genPseudoMoves(null)) {
          this._applyRaw(m);
          if (!this._inCheck(us)) legal.push(m);
          this._undoRaw();
        }
        return legal;
      }

      move(input) {
        const legal = this.moves({ verbose: true });
        let match = null;
        if (typeof input === 'string') {
          const clean = input.replace(/[+#!?]+/g, '').replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O');
          match = legal.find(m => m.san.replace(/[+#]+/g, '') === clean);
        } else if (input && input.from && input.to) {
          match = legal.find(m => m.from === input.from && m.to === input.to &&
            (!m.promotion || m.promotion === (input.promotion || 'q')));
        }
        if (!match) return null;
        this._applyRaw(match);
        return { ...match };
      }

      undo() { return this._undoRaw(); }

      history(opts = {}) {
        return opts.verbose ? this._history.map(s => ({ ...s.move })) : this._history.map(s => s.move.san);
      }

      in_checkmate() { return this.in_check() && this._genAllLegalRaw().length === 0; }
      in_stalemate() { return !this.in_check() && this._genAllLegalRaw().length === 0; }
      in_threefold_repetition() { return false; }
      in_draw() { return this.in_stalemate() || this._halfmove >= 100; }
      game_over() { return this._genAllLegalRaw().length === 0 || this._halfmove >= 100; }

      load_pgn(pgn) {
        this._headers = {};
        this.load(this.START_FEN);
        if (!pgn || typeof pgn !== 'string') return false;

        // Parse headers
        const headerRe = /\[(\w+)\s+"([^"]*)"\]/g;
        let hm;
        while ((hm = headerRe.exec(pgn)) !== null) {
          this._headers[hm[1]] = hm[2];
        }

        if (this._headers.FEN) this.load(this._headers.FEN);
        this.badToken = null;

        // Strip headers, comments, clocks, NAGs, variations
        let body = pgn.replace(/\[[^\]]*\]/g, ' ');
        body = body.replace(/\{[^}]*\}/g, ' ');
        body = body.replace(/;[^\n]*/g, ' ');
        // Remove nested variations safely
        while (/\([^()]*\)/.test(body)) body = body.replace(/\([^()]*\)/g, ' ');
        body = body.replace(/\$\d+/g, ' ');
        body = body.replace(/\d+\.(\.\.)?/g, ' ');
        body = body.replace(/\b(1-0|0-1|1\/2-1\/2|\*)\b/g, ' ');

        const tokens = body.trim().split(/\s+/).filter(Boolean);
        let played = 0;
        for (const tok of tokens) {
          const mv = this.move(tok);
          if (mv) played++;
          else { if (tok !== '*') this.badToken = tok; break; }
        }
        return played > 0;
      }
    }

    