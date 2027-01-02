/* =========================================================================
   KnightReview — Stockfish (in a web worker) and game analysis
   ========================================================================= */
(function () {
  const SF_ENGINES = [
    ['stockfish-19-lite-single.js', 'Stockfish 19 lite'],
    // Backup, only downloaded if the bundled engine cannot start on this device
    ['https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js', 'Stockfish 10']
  ];
  const SF_MAX_MS = 8000;   // soft cap per position (sends "stop", keeps best-so-far)
  const SF_SHARED_MS = 20000; // the same when several copies run: they slow each other down, and must still reach the full depth
  const SF_LOAD_MS = 25000; // max time to download/boot the engine

  function scoreToCp(l, sign) {            // -> centipawns from White's point of view
    if (l.type === 'mate') {
      const m = l.val * sign;
      return m > 0 ? 99000 - Math.min(900, m * 10) : -99000 + Math.min(900, Math.abs(m) * 10);
    }
    return l.val * sign;
  }

  function uciToMove(fen, uci) {
    if (!uci || uci.length < 4) return null;
    const from = uci.slice(0, 2), to = uci.slice(2, 4), promo = uci[4];
    const m = new Chess(fen).moves({ verbose: true })
      .find(x => x.from === from && x.to === to && (!x.promotion || x.promotion === (promo || 'q')));
    return { from, to, san: m ? m.san : uci };
  }

  function uciListToLine(fen, uciList, maxPlies = 6) {
    if (!fen || !Array.isArray(uciList) || !uciList.length) return [];
    const c = new Chess(fen);
    const out = [];
    for (let k = 0; k < Math.min(maxPlies, uciList.length); k++) {
      const uci = uciList[k];
      if (!uci || uci.length < 4) break;
      const from = uci.slice(0, 2), to = uci.slice(2, 4), promo = uci[4];
      const moveNum = parseInt(c.fen().split(' ')[5], 10) || 1;
      const color = c.turn();
      const mv = c.move({ from, to, promotion: promo || 'q' });
      if (!mv) break;
      out.push({ from: mv.from, to: mv.to, san: mv.san, fenAfter: c.fen(), moveNum, color });
    }
    return out;
  }

  function toTopLines(fen, res, maxPlies) {
    return (res.multiPvLines || [])
      .map(tl => ({ cp: tl.cp, line: uciListToLine(fen, tl.pv, maxPlies) }))
      .filter(tl => tl.line.length > 0);
  }

  class StockfishEngine {
    constructor(engines = SF_ENGINES) { this.engines = engines; this.worker = null; this.readyPromise = null; this.chain = Promise.resolve(); }

    // Drop the worker; the next init() starts a fresh one
    reset() {
      if (this.worker) this.worker.terminate();
      this.worker = this.readyPromise = null;
    }

    // Stop for good, also in the middle of a position
    close() {
      this.closed = true;
      this.reset();
      if (this.abort) this.abort(new Error('Stockfish closed'));
    }

    async boot([address, name]) {
      const url = typeof address === 'function' ? await address() : address; // the full engine's is made from its stored copy
      if (this.closed) throw new Error('Stockfish closed');
      await new Promise((resolve, reject) => {
        let blobUrl = null;
        let workerUrl = url;
        if (url.startsWith('http')) {
          const blob = new Blob([`importScripts(${JSON.stringify(url)});`], { type: 'application/javascript' });
          blobUrl = URL.createObjectURL(blob);
          workerUrl = blobUrl;
        }
        const revoke = () => { if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; } };
        const w = this.worker = new Worker(workerUrl);
        const timer = setTimeout(() => { revoke(); reject(new Error('load timeout')); }, SF_LOAD_MS);
        w.onerror = e => { e.preventDefault(); clearTimeout(timer); revoke(); reject(new Error('worker error')); };
        w.onmessage = e => {
          if (e.data === 'uciok') { w.postMessage('setoption name MultiPV value 3'); w.postMessage('isready'); }
          else if (e.data === 'readyok') { clearTimeout(timer); revoke(); window.KR_ENGINE = this.name = name; resolve(); }
        };
        w.postMessage('uci');
      });
    }

    init() {
      if (this.closed) return Promise.reject(new Error('Stockfish closed'));
      this.readyPromise ||= (async () => {
        for (const engine of this.engines) {
          try { return await this.boot(engine); }
          catch (_) {
            if (this.worker) this.worker.terminate();
            this.worker = null;
            if (engine[1] === fullEngine.NAME && this.engines.length > 1 && !this.closed) fullEngine.failed();
          }
        }
        this.readyPromise = null;
        throw new Error('Stockfish could not load');
      })();
      return this.readyPromise;
    }

    // Positions are evaluated strictly one at a time (queued).
    // If the engine stalls or crashes, it is restarted and the position is tried once more.
    // position: the game that led here, so the engine knows which positions have come up before.
    evaluate(fen, depth, maxMs = SF_MAX_MS, position = 'fen ' + fen) {
      const search = () => this.init().then(() => this.search(fen, depth, maxMs, position));
      const p = this.chain.then(() => this.init()).then(() => search().catch(search));
      this.chain = p.catch(() => {});
      return p;
    }

    // Switch between Lite and the full engine if the choice in Settings has changed, once the position in hand is done
    useChosen() {
      const p = this.chain.then(() => fullEngine.choice()).then(first => {
        const engines = [...first, ...SF_ENGINES];
        if (engines[0][1] === this.engines[0][1]) return;
        this.engines = engines;
        this.reset();
      });
      this.chain = p.catch(() => {});
      return p;
    }

    // Forget earlier positions, so the same game always gets the same grades
    newGame() {
      this.chain = this.chain.then(() => this.worker && this.worker.postMessage('ucinewgame'));
    }

    search(fen, depth, maxMs, position) {
      return new Promise((resolve, reject) => {
        const w = this.worker;
        const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
        const lines = {};
        let finished = false;
        const done = (fn, val) => {
          if (finished) return; finished = true;
          clearTimeout(softT); clearTimeout(hardT); w.onmessage = w.onerror = this.abort = null; fn(val);
        };
        this.abort = err => done(reject, err);
        const softT = setTimeout(() => w.postMessage('stop'), maxMs);
        const crash = msg => { this.reset(); done(reject, new Error(msg)); };
        const hardT = setTimeout(() => crash('Stockfish timeout'), maxMs + 6000);
        w.onerror = e => { e.preventDefault(); crash('Stockfish crashed'); };
        w.onmessage = e => {
          const line = typeof e.data === 'string' ? e.data : '';
          if (line.startsWith('info') && line.includes(' score ') && line.includes(' pv ') && !line.includes('bound ')) {
            const mpv = +((line.match(/ multipv (\d+)/) || [])[1] || 1);
            const d = +((line.match(/ depth (\d+)/) || [])[1] || 0);
            const sc = line.match(/ score (cp|mate) (-?\d+)/);
            const pvArr = (line.split(' pv ')[1] || '').trim().split(/\s+/).filter(Boolean).slice(0, 8);
            const mv = pvArr[0] || '';
            if (sc) lines[mpv] = { depth: d, type: sc[1], val: +sc[2], move: mv, pv: pvArr };
          } else if (line.startsWith('bestmove')) {
            const l1 = lines[1];
            if (!l1) return done(reject, new Error('No score from Stockfish'));
            const bm = line.split(/\s+/)[1];
            const bestUci = bm && bm !== '(none)' ? bm : l1.move;
            if (l1.pv[0] !== bestUci) l1.pv = [bestUci];
            const pvFull = l1.pv;
            const multiPvLines = [1, 2, 3].filter(k => lines[k]).map(k => ({
              rank: k,
              cp: scoreToCp(lines[k], sign),
              pv: lines[k].pv || (lines[k].move ? [lines[k].move] : []),
              bestMove: uciToMove(fen, lines[k].move)
            }));
            done(resolve, {
              cp: scoreToCp(l1, sign),
              secondCp: lines[2] ? scoreToCp(lines[2], sign) : null,
              bestMove: uciToMove(fen, bestUci),
              pv: pvFull,
              multiPvLines,
              depth: l1.depth,
              engine: this.name
            });
          }
        };
        w.postMessage('position ' + position);
        w.postMessage('go depth ' + depth);
      });
    }
  }

  const sfEngine = new StockfishEngine();
  // On computers, extra copies of Stockfish that exist only while a review runs (see engineCopies in app.js)
  let helpers = [];
  const closeHelpers = () => { helpers.forEach(h => h.close()); helpers = []; };

  // ---- Move grades, after Chess.com's published rules ----
  // support.chess.com: "How are moves classified?". Where the article gives no number, the limits here are ours.
  const LOSS = { best: .005, excellent: .02, good: .05, inaccuracy: .10, mistake: .20 }; // expected points lost, up to
  const LOSING = .35, WINNING = .65, COMPLETELY_WINNING = .80;                           // expected points held
  const NEW_PLAYER = 1200; // below this rating, Great and Brilliant are given more generously
  const isMate = cp => Math.abs(cp) >= 90000;
  // In how many moves this side gives checkmate, or 0 if it has no forced mate. Works for scores made by scoreToCp.
  const matingIn = (cp, color) => isMate(cp) && (cp > 0) === (color === 'w') ? Math.max(1, Math.round((99000 - Math.abs(cp)) / 10)) : 0;

  // Expected points (0 lost, 1 won) for the side to grade. An advantage is worth less to a lower-rated player.
  // The curve is Lichess's, fitted to 2300+ games; the easing below that is our estimate. No rating: the plain curve.
  // 1,592 analysed Lichess games agree that the same lead is worth less at lower ratings, and suggest at least this much less.
  function expectedPoints(cp, color, rating) {
    const own = color === 'w' ? cp : -cp;
    if (isMate(cp)) return own > 0 ? 1 : 0;
    const ease = rating ? .8 + .2 * Math.max(0, Math.min(1, (rating - 800) / 1500)) : 1;
    return 1 / (1 + Math.exp(-0.00368208 * ease * Math.max(-1500, Math.min(1500, own))));
  }

  // The same position with the other side to move
  function passTurn(fen) {
    const f = fen.split(' ');
    f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-';
    return new Chess(f.join(' '));
  }

  // Does the opponent take a piece (not just a pawn) at once, leaving the mover down material in the line that follows?
  // A piece given up later in the line is another move's sacrifice.
  function givesUpPiece(fenBefore, move, replies) {
    const sign = move.color === 'w' ? 1 : -1;
    const settled = replies.slice(0, Math.min(4, replies.length - replies.length % 2)); // ends after the mover's own move
    if (!settled.length) return false;
    const c = new Chess(fenBefore);
    c.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });
    const taken = c.get(settled[0].to);
    if (!taken || taken.color !== move.color || taken.type === 'p') return false;
    return (getMaterialDiff(fenBefore) - getMaterialDiff(settled[settled.length - 1].fenAfter)) * sign >= 2;
  }

  // Does the move leave a piece where taking it wins material, even if the opponent does better not to?
  // It isn't given up if the mover wins it back elsewhere at once, such as by taking the queen in return.
  function offersPiece(move, fenAfter, atLeast) {
    const c = new Chess(fenAfter), won = move.captured ? PIECE_VALS[move.captured] : 0;
    const best = chess => Math.max(0, ...[...new Set(chess.moves({ verbose: true }).filter(m => m.captured).map(m => m.to))].map(square => exchange(chess, square)));
    return c.moves({ verbose: true }).some(m => {
      if (!m.captured || m.captured === 'p' || exchange(c, m.to) - won < atLeast) return false;
      const next = new Chess(fenAfter);
      next.move({ from: m.from, to: m.to, promotion: 'q' });
      return PIECE_VALS[m.captured] - best(next) - won >= 2;
    });
  }

  // The most material the side to move can win by captures, up to the limit hi. It may stop at any point.
  function captureGain(chess, lo, hi, plies, skip) {
    let best = 0;
    if (!plies || best >= hi) return best;
    const takes = chess._genAllLegalRaw().filter(m => m.captured && m.to !== skip && (!m.promotion || m.promotion === 'q'))
      .sort((a, b) => PIECE_VALS[b.captured] - PIECE_VALS[a.captured] || PIECE_VALS[a.piece] - PIECE_VALS[b.piece]);
    for (const m of takes) {
      chess._applyRaw(m);
      const gain = PIECE_VALS[m.captured] - captureGain(chess, PIECE_VALS[m.captured] - hi, PIECE_VALS[m.captured] - Math.max(lo, best), plies - 1, skip);
      chess._undoRaw();
      if (gain > best) best = gain;
      if (best >= hi) break;
    }
    return best;
  }

  // Did the mover choose to put material at risk? Not if every other move loses as much (a fork, an attacked piece),
  // and not if the piece that can be taken has just taken one itself: that is a trade being finished.
  function byChoice(fenBefore, move, ownPrev) {
    const c = new Chess(fenBefore);
    const traded = ownPrev && ownPrev.captured && ownPrev.to !== move.from && PIECE_VALS[ownPrev.captured] >= PIECE_VALS[ownPrev.piece] - 1 ? ownPrev.to : null;
    const risk = (m, hi) => {
      const won = m.captured ? PIECE_VALS[m.captured] : 0;
      c._applyRaw(m);
      const lost = captureGain(c, 0, hi + won, 8, traded) - won;
      c._undoRaw();
      return lost;
    };
    const legal = c._genAllLegalRaw();
    const played = legal.find(m => m.from === move.from && m.to === move.to && (m.promotion || '') === (move.promotion || ''));
    const own = played ? risk(played, 20) : 0;
    return own >= 2 && legal.some(m => m !== played && risk(m, own - 1) <= own - 2);
  }

  const isRecapture = (move, prevMove) => !!(move.captured && prevMove && prevMove.captured && prevMove.to === move.to);

  // Tactical threats a move makes: 'sacrifice', 'fork', 'mate'
  function threatsOf(fenBefore, move, fenAfter, replies, ownPrev) {
    const kinds = new Set();
    if ((givesUpPiece(fenBefore, move, replies) || offersPiece(move, fenAfter, 3)) && byChoice(fenBefore, move, ownPrev)) kinds.add('sacrifice');
    const again = passTurn(fenAfter); // as if the mover could move twice
    const hits = again.moves({ square: move.to, verbose: true }).filter(m => m.captured && m.captured !== 'p');
    const good = hits.filter(m => {
      if (PIECE_VALS[m.captured] > PIECE_VALS[move.piece]) return true;
      const c = new Chess(again.fen());
      c.move({ from: m.from, to: m.to, promotion: 'q' });
      return exchange(c, m.to) === 0; // the piece is undefended
    });
    if (new Set(good.map(m => m.to)).size >= 2) kinds.add('fork');
    if (!new Chess(fenAfter).in_check() && again.moves({ verbose: true }).some(m => {
      const c = new Chess(again.fen());
      c.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
      return c.in_checkmate();
    })) kinds.add('mate');
    return kinds;
  }

  // A Good move or Inaccuracy that puts the opponent in a hard spot. What "most players at your rating" would find
  // isn't knowable here, so the test is the reply: at most two answers may keep the opponent out of trouble.
  function isTricky(i, before, after, replies) {
    const move = state.moves[i], fenBefore = state.fens[i], fenAfter = state.fens[i + 1];
    const forward = (Number(move.to[1]) - Number(move.from[1])) * (move.color === 'w' ? 1 : -1);
    if (forward < 0 || isRecapture(move, state.moves[i - 1])) return false;
    const opp = move.color === 'w' ? 'b' : 'w', rating = ratingOf(opp);
    const third = (after.multiPvLines || [])[2];
    if (!third || expectedPoints(after.cp, opp, rating) - expectedPoints(third.cp, opp, rating) < LOSS.inaccuracy) return false;
    const kinds = threatsOf(fenBefore, move, fenAfter, replies, state.moves[i - 2]);
    if (!kinds.size) return false;
    const line = uciListToLine(fenBefore, before.pv, 6);
    const best = line[0] && new Chess(fenBefore).moves({ verbose: true }).find(m => m.san === line[0].san);
    const bestKinds = best ? threatsOf(fenBefore, best, line[0].fenAfter, line.slice(1), state.moves[i - 2]) : new Set();
    return [...kinds].some(k => !bestKinds.has(k));
  }

  const ratingOf = color => parseInt(color === 'w' ? state.gameMeta.whiteRating : state.gameMeta.blackRating, 10) || 0;

  // One graded move. before and after are the engine's results for the positions around it, prev is the graded move before it.
  function gradeMove(i, before, after, isBookMove, prev) {
    const move = state.moves[i], fenBefore = state.fens[i], fenAfter = state.fens[i + 1];
    const bestEval = before.cp, evalAfter = after.cp;
    const bestMoveObj = before.bestMove;
    const bestLine = uciListToLine(fenBefore, before.pv, 6);
    const afterLine = uciListToLine(fenAfter, after.pv, 5);
    const topLines = toTopLines(fenBefore, before, 6);

    const isWhite = move.color === 'w', rating = ratingOf(move.color);
    const points = cp => expectedPoints(cp, move.color, rating);
    const epBest = points(bestEval), epAfter = points(evalAfter);
    const isTopMove = bestMoveObj && bestMoveObj.from === move.from && bestMoveObj.to === move.to && (!move.san.includes('=') || bestMoveObj.san === move.san);
    const loss = isTopMove ? 0 : Math.max(0, epBest - epAfter);
    const cpLoss = isWhite ? bestEval - evalAfter : evalAfter - bestEval;
    // The best the mover could have had with any other move
    const other = topLines.find(l => l.line[0].san !== move.san);
    const epOther = other ? points(other.cp) : null;
    const newPlayer = rating > 0 && rating < NEW_PLAYER;

    let classification;
    if (move.san.includes('#')) classification = 'best';
    else if (isBookMove && loss <= LOSS.good) classification = 'book';
    else if (new Chess(fenBefore).moves().length === 1) classification = 'forced';
    else if (loss <= LOSS.excellent && epOther !== null && epAfter >= .45 && epOther < COMPLETELY_WINNING
      && (givesUpPiece(fenBefore, move, afterLine) || offersPiece(move, fenAfter, newPlayer ? 2 : 3))
      && byChoice(fenBefore, move, state.moves[i - 2])) classification = 'brilliant';
    else if (loss <= LOSS.best) {
      // Critical moves: the only good one, or the only one that turns the game (losing to equal, equal to winning).
      // Taking a piece that is there to be taken is not a find.
      const gap = epOther === null ? 0 : epBest - epOther;
      const turns = (epBest >= WINNING && epOther < WINNING) || (epBest > LOSING && epOther <= LOSING);
      const critical = epAfter >= .45 && epOther < COMPLETELY_WINNING && !move.captured && (gap >= LOSS.inaccuracy || (turns && gap >= (newPlayer ? LOSS.good : .07)));
      classification = critical ? 'great' : 'best';
    } else if (loss <= LOSS.excellent) classification = 'excellent';
    else if (loss <= LOSS.good) classification = 'good';
    else if (loss <= LOSS.inaccuracy) classification = 'inaccuracy';
    else if (loss <= LOSS.mistake) classification = 'mistake';
    else classification = 'blunder';

    // A checkmate in 3 or less that was there: a slower one is Excellent at most, losing it is Good at most
    const wasMate = matingIn(bestEval, move.color), nowMate = matingIn(evalAfter, move.color);
    const missedMate = !isTopMove && !move.san.includes('#') && wasMate && (!nowMate || nowMate >= wasMate) ? (nowMate ? 'slower' : 'lost') : null;
    if (missedMate && wasMate <= 3 && ['brilliant', 'great', 'best', 'excellent'].includes(classification)) classification = missedMate === 'slower' ? 'excellent' : 'good';

    // Walking into a forced mate is never less than a mistake
    const intoMate = !isTopMove && !isMate(bestEval) && isMate(evalAfter) && epAfter === 0;
    if (intoMate && classification !== 'blunder') classification = 'mistake';
    // The opponent had just gone wrong, and the winning position it offered is gone
    const opponentErred = prev && ['mistake', 'miss', 'blunder'].includes(prev.classification);
    if (['mistake', 'blunder'].includes(classification) && opponentErred && epBest >= WINNING && epAfter < WINNING) classification = 'miss';
    if (['good', 'inaccuracy'].includes(classification) && epAfter > LOSING && !missedMate && isTricky(i, before, after, afterLine)) classification = 'tricky';

    return {
      ply: i + 1, evalBefore: bestEval, evalAfter, cpLoss: Math.max(0, cpLoss), wpLoss: loss * 100,
      bestMove: bestMoveObj, bestLine, afterLine, topLines, classification,
      isTopMove: !!isTopMove, missedMate, mateIn: wasMate, intoMate,
      recapture: isRecapture(move, state.moves[i - 1]),
      wins: move.captured ? PIECE_VALS[move.captured] - exchange(new Chess(fenAfter), move.to) : 0 // material, after any recapture
    };
  }

  // The engine's results as stored with a saved game: per position, each line's score and moves
  // depth is what the engine reached, such as 16 or '14-16'
  function packReview(posEvals, depth, book, engine) {
    return { depth, book, ...(engine !== 'Stockfish' && { engine }), evals: posEvals.map(e => !e.bestMove ? [e.cp]
      : e.multiPvLines.flatMap(l => [l.cp, l.pv.slice(0, 6).join(' ')])) };
  }
  function unpackEval(fen, [cp, pv, ...rest]) {
    if (!pv) return { cp, bestMove: null, secondCp: null };
    const lines = [{ cp, pv: pv.split(' ') }];
    for (let k = 0; k < rest.length; k += 2) lines.push({ cp: rest[k], pv: rest[k + 1].split(' ') });
    return { cp, secondCp: lines[1] ? lines[1].cp : null, bestMove: uciToMove(fen, lines[0].pv[0]), pv: lines[0].pv, multiPvLines: lines };
  }

  // Show a game's stored review instead of running the engine again
  window.showSavedReview = function showSavedReview({ depth, book, evals, engine = 'Stockfish' }) {
    state.analysisToken++;
    state.isAnalyzing = false;
    document.getElementById('analysisBanner').classList.add('hidden');
    const results = evals.map((e, i) => unpackEval(state.fens[i], e));
    state.analysis = [];
    state.moves.forEach((_, i) => { state.analysis[i] = gradeMove(i, results[i], results[i + 1], i < book, state.analysis[i - 1]); });
    [state.whiteAccuracy, state.blackAccuracy] = gameAccuracy(state.analysis, state.moves);
    document.getElementById('activeEngineBadge').textContent = `${engine} d${depth}`;
  };

  window.runFullAnalysis = async function runFullAnalysis() {
    const token = ++state.analysisToken;
    state.isAnalyzing = true;

    const banner = document.getElementById('analysisBanner');
    const bar = document.getElementById('analysisProgressBar');
    const pctEl = document.getElementById('analysisPctText');
    const statusEl = document.getElementById('analysisStatusText');
    const engineBadge = document.getElementById('activeEngineBadge');

    const depth = state.settings.sfDepth;

    const fail = (err, msg) => {
      console.warn(msg, err);
      if (token !== state.analysisToken) return;
      state.isAnalyzing = false;
      closeHelpers();
      banner.classList.add('hidden');
      renderAll();
      showToast(msg);
    };

    banner.classList.remove('hidden');
    bar.style.width = '0%';
    pctEl.textContent = '0%';

    statusEl.textContent = 'Loading Stockfish...';
    try { await sfEngine.useChosen(); await sfEngine.init(); }
    catch (err) { return fail(err, 'Stockfish could not load. Check your connection, then tap Re-analyze.'); }
    if (token !== state.analysisToken) return;

    sfEngine.newGame();
    statusEl.textContent = `Analyzing with Stockfish (depth ${depth})...`;
    if (engineBadge) engineBadge.textContent = 'Stockfish';

    const total = state.moves.length;
    // The opening list may still be on its way. Give it a moment, or the first moves would not be recognised.
    await Promise.race([window.openingsReady, new Promise(r => setTimeout(r, 4000))]);
    if (token !== state.analysisToken) return;
    const bookMoves = openingOf(state.moves.map(m => m.san), state.fens[0]).plies;
    const starts = 'fen ' + state.fens[0] + ' moves ', uci = state.moves.map(m => m.from + m.to + (m.promotion || ''));
    const posEvals = new Array(total + 1).fill(null);

    const stopped = () => token !== state.analysisToken || !state.isAnalyzing;
    const evalPosition = async (idx, engine) => {
      if (stopped()) throw new Error('This review was stopped');
      const fen = state.fens[idx];
      const c = new Chess(fen);
      if (c.in_checkmate()) return { cp: c.turn() === 'w' ? -99999 : 99999, bestMove: null, secondCp: null };
      if (c.in_draw() || c.in_stalemate()) return { cp: 0, bestMove: null, secondCp: null };
      if (idx === total && !/^(1-0|0-1)$/.test(state.gameMeta.result) && timesSeen(state.fens) >= 3) return { cp: 0, bestMove: null, secondCp: null };
      const position = idx ? starts + uci.slice(0, idx).join(' ') : undefined;
      if (engine === sfEngine || engine.closed) return sfEngine.evaluate(fen, depth, maxMs, position);
      return engine.evaluate(fen, depth, maxMs, position).catch(err => {
        if (stopped()) throw err;
        engine.close(); // a copy that can't run here leaves its positions to the main engine
        return sfEngine.evaluate(fen, depth, maxMs, position);
      });
    };

    // The copies take turns: with three, the first gets positions 0, 3, 6... Always the same split, so the same grades.
    closeHelpers();
    const running = sfEngine.engines.filter(([, name]) => name === window.KR_ENGINE);
    const mine = helpers = Array.from({ length: Math.min(engineCopies(), total + 1) - 1 }, () => new StockfishEngine(running));
    const engines = [sfEngine, ...mine];
    const maxMs = engines.length > 1 ? SF_SHARED_MS : SF_MAX_MS;
    const pending = [];
    for (let idx = 0; idx <= total; idx++) {
      const engine = engines[idx % engines.length], previous = pending[idx - engines.length] || Promise.resolve();
      pending[idx] = previous.then(() => evalPosition(idx, engine));
      pending[idx].catch(() => {}); // reported below, when its move is graded
    }
    Promise.allSettled(pending).then(() => mine.forEach(h => h.close())); // finished, or another game was opened

    for (let i = 0; i < total; i++) {
      if (token !== state.analysisToken) return;


      let before, after;
      try {
        before = posEvals[i] = await pending[i];
        after = posEvals[i + 1] = await pending[i + 1];
      } catch (err) {
        return fail(err, 'Stockfish stopped responding. Tap Re-analyze to try again.');
      }
      // Another game may have been opened while the engine was thinking
      if (token !== state.analysisToken) return;

      state.analysis[i] = gradeMove(i, before, after, i < bookMoves, state.analysis[i - 1]);

      const pct = Math.round(((i + 1) / total) * 100);
      bar.style.width = pct + '%';
      pctEl.textContent = pct + '%';

      renderEvalBar();
      renderCoachPanel();
      renderMovesTable();
      await new Promise(r => setTimeout(r, 0)); // keep the UI responsive
    }

    if (token !== state.analysisToken) return;

    const [w, b] = gameAccuracy(state.analysis.slice(0, total), state.moves);
    state.whiteAccuracy = w;
    state.blackAccuracy = b;
    state.isAnalyzing = false;

    // Hard positions run out of time before the chosen depth, so show what was really reached
    const depths = posEvals.map(e => e.depth).filter(Boolean), low = Math.min(...depths), high = Math.max(...depths);
    const reached = !depths.length ? depth : low === high ? low : `${low}-${high}`;
    // The full engine is named only if it did the whole review
    const names = new Set(posEvals.map(e => e.engine).filter(Boolean));
    const engineName = names.has('Stockfish 10') ? 'Stockfish 10' : names.size === 1 && names.has(fullEngine.NAME) ? 'Stockfish Full' : 'Stockfish';
    const finalLabel = `${engineName} d${reached}`;
    try { saveCurrentGameToLibrary(packReview(posEvals, reached, bookMoves, engineName)); saveMistakesToVault(); } catch (_) {}
    if (engineBadge) engineBadge.textContent = finalLabel;
    statusEl.textContent = `Review Complete (${finalLabel})!`;
    setTimeout(() => state.isAnalyzing || banner.classList.add('hidden'), 1400);
    renderAll();
    showToast(`Review complete with ${finalLabel}!`);
  };

  // Also used by losses.js
  Object.assign(window, { expectedPoints, uciListToLine });

  // The same search a game review runs on each position
  window.evaluateForReview = async function evaluateForReview(fen) {
    if (!state.isAnalyzing) await sfEngine.useChosen();
    const res = await sfEngine.evaluate(fen, state.settings.sfDepth);
    return { evalBefore: res.cp, bestMove: res.bestMove, topLines: toTopLines(fen, res, 1) };
  };

  // Expose live single-position evaluation for Analysis / Explore variations
  window.evaluateCustomPosition = async function evaluateCustomPosition(fen) {
    const d = Math.min(14, Math.max(8, state.settings.sfDepth - 1));
    if (!state.isAnalyzing) await sfEngine.useChosen();
    const res = await sfEngine.evaluate(fen, d, 2800);
    return {
      cp: res.cp,
      bestMove: res.bestMove,
      pvLine: uciListToLine(fen, res.pv, 6),
      topLines: toTopLines(fen, res, 5),
      depth: res.depth || d
    };
  };
})();
  
// What the side to move wins at best by capturing on one square, with every recapture
function exchange(chess, square) {
  const target = chess.get(square);
  if (!target) return 0;
  const takers = chess.moves({ verbose: true }).filter(m => m.to === square && m.captured);
  if (!takers.length) return 0;
  const m = takers.reduce((a, b) => PIECE_VALS[b.piece] < PIECE_VALS[a.piece] ? b : a);
  const next = new Chess(chess.fen());
  next.move({ from: m.from, to: m.to, promotion: 'q' });
  return Math.max(0, PIECE_VALS[target.type] - exchange(next, square));
}

// Lichess's method: mean of a volatility-weighted average and a harmonic mean
function gameAccuracy(analysis, moves) {
  const win = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, cp)))) - 1);
  if (!analysis.length) return [null, null];
  const wp = [win(analysis[0].evalBefore), ...analysis.map(a => win(a.evalAfter))];
  const size = Math.max(2, Math.min(8, Math.floor(moves.length / 10)));
  const weights = moves.map((_, i) => {
    const start = Math.max(0, Math.min(i + 2 - size, wp.length - size));
    const xs = wp.slice(start, start + size), mean = xs.reduce((a, x) => a + x, 0) / xs.length;
    return Math.max(0.5, Math.min(12, Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / xs.length)));
  });
  return ['w', 'b'].map(color => {
    let sum = 0, total = 0, inverse = 0, n = 0;
    moves.forEach((m, i) => {
      if (m.color !== color) return;
      const a = analysis[i], sign = color === 'w' ? 1 : -1;
      const loss = a.classification === 'book' || a.wpLoss === 0 ? 0 : Math.max(0, sign * (win(a.evalBefore) - win(a.evalAfter)));
      const acc = loss === 0 ? 100 : Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 2.1669));
      sum += acc * weights[i]; total += weights[i]; inverse += 1 / Math.max(acc, 1); n++;
    });
    return n ? Math.round((sum / total + n / inverse) * 5) / 10 : null; // no moves, no accuracy
  });
}
