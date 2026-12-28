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
    constructor() { this.worker = null; this.readyPromise = null; this.chain = Promise.resolve(); }

    // Drop the worker; the next init() starts a fresh one
    reset() {
      if (this.worker) this.worker.terminate();
      this.worker = this.readyPromise = null;
    }

    boot([url, name]) {
      return new Promise((resolve, reject) => {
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
          else if (e.data === 'readyok') { clearTimeout(timer); revoke(); window.KR_ENGINE = name; resolve(); }
        };
        w.postMessage('uci');
      });
    }

    init() {
      this.readyPromise ||= (async () => {
        for (const engine of SF_ENGINES) {
          try { return await this.boot(engine); }
          catch (_) { if (this.worker) this.worker.terminate(); this.worker = null; }
        }
        this.readyPromise = null;
        throw new Error('Stockfish could not load');
      })();
      return this.readyPromise;
    }

    // Positions are evaluated strictly one at a time (queued).
    // If the engine stalls or crashes, it is restarted and the position is tried once more.
    evaluate(fen, depth, maxMs = SF_MAX_MS) {
      const search = () => this.init().then(() => this.search(fen, depth, maxMs));
      const p = this.chain.then(() => this.init()).then(() => search().catch(search));
      this.chain = p.catch(() => {});
      return p;
    }

    // Forget earlier positions, so the same game always gets the same grades
    newGame() {
      this.chain = this.chain.then(() => this.worker && this.worker.postMessage('ucinewgame'));
    }

    search(fen, depth, maxMs) {
      return new Promise((resolve, reject) => {
        const w = this.worker;
        const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
        const lines = {};
        let finished = false;
        const done = (fn, val) => {
          if (finished) return; finished = true;
          clearTimeout(softT); clearTimeout(hardT); w.onmessage = w.onerror = null; fn(val);
        };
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
              depth: l1.depth
            });
          }
        };
        w.postMessage('position fen ' + fen);
        w.postMessage('go depth ' + depth);
      });
    }
  }

  const sfEngine = new StockfishEngine();

  // One graded move. before and after are the engine's results for the positions around it.
  function gradeMove(i, before, after, isBookMove) {
    const move = state.moves[i], fenBefore = state.fens[i], fenAfter = state.fens[i + 1];
    const bestEval = before.cp, evalAfter = after.cp;
    const bestMoveObj = before.bestMove, secondEval = before.secondCp;
    const bestLine = uciListToLine(fenBefore, before.pv, 6);
    const afterLine = uciListToLine(fenAfter, after.pv, 5);
    const topLines = toTopLines(fenBefore, before, 6);

    const isWhite = move.color === 'w';
    const wpBest = isWhite ? cpToWinPct(bestEval) : 100 - cpToWinPct(bestEval);
    const wpAfter = isWhite ? cpToWinPct(evalAfter) : 100 - cpToWinPct(evalAfter);
    const isTopMove = bestMoveObj && bestMoveObj.from === move.from && bestMoveObj.to === move.to && (!move.san.includes('=') || bestMoveObj.san === move.san);
    const wpLoss = isTopMove ? 0 : Math.max(0, wpBest - wpAfter);
    const cpLoss = isWhite ? bestEval - evalAfter : evalAfter - bestEval;

    let classification = 'good';
    const booked = isBookMove && wpLoss <= 5.5;
    if (booked) classification = 'book';
    else if (move.san.includes('#')) classification = 'best';
    else if (isTopMove || wpLoss <= 0.5) {
      const matDrop = isWhite
        ? getMaterialDiff(fenBefore) - getMaterialDiff(fenAfter)
        : getMaterialDiff(fenAfter) - getMaterialDiff(fenBefore);
      const gap = secondEval !== null && !move.san.includes('x') ? Math.abs(cpToWinPct(bestEval) - cpToWinPct(secondEval)) : 0;
      const end = afterLine[Math.min(4, afterLine.length - afterLine.length % 2) - 1];
      const sac = end ? (getMaterialDiff(fenBefore) - getMaterialDiff(end.fenAfter)) * (isWhite ? 1 : -1) : matDrop;
      if (sac >= 2 && wpAfter >= 55 && i >= 6) classification = 'brilliant';
      else if (gap >= 12 && wpAfter >= 55) classification = 'great';
      else classification = 'best';
    } else if (wpLoss <= 2.5) classification = 'excellent';
    else if (wpLoss <= 5.5) classification = 'good';
    else if (wpLoss <= 11) classification = 'inaccuracy';
    else if (wpLoss <= 20) classification = (wpBest >= 65 && wpAfter <= 55) ? 'miss' : 'mistake';
    else classification = (wpBest >= 70 && wpAfter <= 55) ? 'miss' : 'blunder';

    return {
      ply: i + 1, evalBefore: bestEval, evalAfter, cpLoss: Math.max(0, cpLoss), wpLoss,
      bestMove: bestMoveObj, bestLine, afterLine, topLines, classification
    };
  }

  // The engine's results as stored with a saved game: per position, each line's score and moves
  function packReview(posEvals, depth, book) {
    return { depth, book, evals: posEvals.map(e => !e.bestMove ? [e.cp]
      : e.multiPvLines.flatMap(l => [l.cp, l.pv.slice(0, 6).join(' ')])) };
  }
  function unpackEval(fen, [cp, pv, ...rest]) {
    if (!pv) return { cp, bestMove: null, secondCp: null };
    const lines = [{ cp, pv: pv.split(' ') }];
    for (let k = 0; k < rest.length; k += 2) lines.push({ cp: rest[k], pv: rest[k + 1].split(' ') });
    return { cp, secondCp: lines[1] ? lines[1].cp : null, bestMove: uciToMove(fen, lines[0].pv[0]), pv: lines[0].pv, multiPvLines: lines };
  }

  // Show a game's stored review instead of running the engine again
  window.showSavedReview = function showSavedReview({ depth, book, evals }) {
    state.analysisToken++;
    state.isAnalyzing = false;
    document.getElementById('analysisBanner').classList.add('hidden');
    const results = evals.map((e, i) => unpackEval(state.fens[i], e));
    state.analysis = state.moves.map((_, i) => gradeMove(i, results[i], results[i + 1], i < book));
    [state.whiteAccuracy, state.blackAccuracy] = gameAccuracy(state.analysis, state.moves);
    document.getElementById('activeEngineBadge').textContent = `Stockfish d${depth}`;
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
      banner.classList.add('hidden');
      renderAll();
      showToast(msg);
    };

    banner.classList.remove('hidden');
    bar.style.width = '0%';
    pctEl.textContent = '0%';

    statusEl.textContent = 'Loading Stockfish...';
    try { await sfEngine.init(); }
    catch (err) { return fail(err, 'Stockfish could not load. Check your connection, then tap Re-analyze.'); }
    if (token !== state.analysisToken) return;

    sfEngine.newGame();
    statusEl.textContent = `Analyzing with Stockfish (depth ${depth})...`;
    if (engineBadge) engineBadge.textContent = 'Stockfish';

    const total = state.moves.length;
    const sanPrefix = [];
    let inBook = true, bookMoves = 0;
    const posEvals = new Array(total + 1).fill(null);

    const getEval = async idx => {
      if (posEvals[idx]) return posEvals[idx];
      const fen = state.fens[idx];
      const c = new Chess(fen);
      if (c.in_checkmate()) posEvals[idx] = { cp: c.turn() === 'w' ? -99999 : 99999, bestMove: null, secondCp: null };
      else if (c.in_draw() || c.in_stalemate()) posEvals[idx] = { cp: 0, bestMove: null, secondCp: null };
      else posEvals[idx] = await sfEngine.evaluate(fen, depth);
      return posEvals[idx];
    };

    for (let i = 0; i < total; i++) {
      if (token !== state.analysisToken) return;

      sanPrefix.push(state.moves[i].san);
      const isBookMove = inBook && !!OPENING_BOOK[sanPrefix.join(' ')];
      if (isBookMove) bookMoves++;
      else inBook = false;

      let before, after;
      try {
        before = await getEval(i);
        after = await getEval(i + 1);
      } catch (err) {
        return fail(err, 'Stockfish stopped responding. Tap Re-analyze to try again.');
      }
      // Another game may have been opened while the engine was thinking
      if (token !== state.analysisToken) return;

      state.analysis[i] = gradeMove(i, before, after, isBookMove);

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

    const finalLabel = `Stockfish d${depth}`;
    try { saveCurrentGameToLibrary(packReview(posEvals, depth, bookMoves)); saveMistakesToVault(); } catch (_) {}
    if (engineBadge) engineBadge.textContent = finalLabel;
    statusEl.textContent = `Review Complete (${finalLabel})!`;
    setTimeout(() => state.isAnalyzing || banner.classList.add('hidden'), 1400);
    renderAll();
    showToast(`Review complete with ${finalLabel}!`);
  };

  // The same search a game review runs on each position
  window.evaluateForReview = async function evaluateForReview(fen) {
    const res = await sfEngine.evaluate(fen, state.settings.sfDepth);
    return { evalBefore: res.cp, bestMove: res.bestMove, topLines: toTopLines(fen, res, 1) };
  };

  // Expose live single-position evaluation for Analysis / Explore variations
  window.evaluateCustomPosition = async function evaluateCustomPosition(fen) {
    const d = Math.min(14, Math.max(8, state.settings.sfDepth - 1));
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
  
// Lichess's method: mean of a volatility-weighted average and a harmonic mean
function gameAccuracy(analysis, moves) {
  const win = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, cp)))) - 1);
  if (!analysis.length) return [0, 0];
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
    return n ? Math.round((sum / total + n / inverse) * 5) / 10 : 0;
  });
}
