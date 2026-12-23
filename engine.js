
/* =========================================================================
   KnightReview — Stockfish Web Worker Override (local in-browser engine)
   ========================================================================= */
(function () {
  const SF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js';
  const SF_ENGINES = [['stockfish-19-lite-single.js', null, 'Stockfish 19 lite'], [SF_URL, null, 'Stockfish 10']];
  const SF_DEPTH = 16;      // search depth per position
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

  class StockfishEngine {
    constructor() { this.worker = null; this.readyPromise = null; this.chain = Promise.resolve(); this.dead = false; }

    kill() {
      this.dead = true;
      try { this.worker && this.worker.terminate(); } catch (_) {}
      this.worker = null;
    }

    boot([url, wasm, name]) {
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
      if (this.dead) return Promise.reject(new Error('Stockfish unavailable'));
      if (!this.readyPromise) {
        this.readyPromise = (async () => {
          for (const engine of SF_ENGINES) {
            try { return await this.boot(engine); }
            catch (_) { this.worker && this.worker.terminate(); this.worker = null; }
          }
          this.dead = true;
          throw new Error('Stockfish unavailable');
        })();
        this.readyPromise.catch(() => {});
      }
      return this.readyPromise;
    }

    // Positions are evaluated strictly one at a time (queued).
    evaluate(fen, depth = SF_DEPTH, maxMs = SF_MAX_MS) {
      const run = () => new Promise((resolve, reject) => {
        const w = this.worker;
        if (!w) return reject(new Error('Stockfish not ready'));
        const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
        const lines = {};
        let finished = false;
        const done = (fn, val) => {
          if (finished) return; finished = true;
          clearTimeout(softT); clearTimeout(hardT); w.onmessage = null; fn(val);
        };
        const softT = setTimeout(() => w.postMessage('stop'), maxMs);
        const hardT = setTimeout(() => { this.kill(); done(reject, new Error('Stockfish timeout')); }, maxMs + 6000);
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
            const pvFull = (l1.pv && l1.pv.length) ? l1.pv : (bestUci ? [bestUci] : []);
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
      const p = this.chain.then(() => this.init()).then(run);
      this.chain = p.catch(() => {});
      return p;
    }
  }

  const sfEngine = new StockfishEngine();

  // ---- Replaces the original runFullAnalysis (function declarations are overwritten) ----
  window.runFullAnalysis = async function runFullAnalysis(forceLocal = false) {
    const token = ++state.analysisToken;
    state.isAnalyzing = true;

    const banner = document.getElementById('analysisBanner');
    const bar = document.getElementById('analysisProgressBar');
    const pctEl = document.getElementById('analysisPctText');
    const statusEl = document.getElementById('analysisStatusText');
    const engineBadge = document.getElementById('activeEngineBadge');

    let useStockfish = state.engineMode === 'stockfish' && !forceLocal;

    banner.classList.remove('hidden');
    bar.style.width = '0%';
    pctEl.textContent = '0%';

    if (useStockfish) {
      statusEl.textContent = 'Loading Stockfish...';
      try { await sfEngine.init(); }
      catch (err) {
        console.warn('Stockfish failed to load:', err);
        useStockfish = false;
        showToast('Stockfish could not load. Using Local Engine.');
      }
      if (token !== state.analysisToken) return;
    }

    const activeDepth = window.KR_SF_DEPTH || SF_DEPTH;
    statusEl.textContent = useStockfish ? `Analyzing with Stockfish (depth ${activeDepth})...` : 'Analyzing with Local Engine...';
    if (engineBadge) engineBadge.textContent = useStockfish ? 'Stockfish' : 'Local d2';

    const total = state.moves.length;
    const whiteAccs = [], blackAccs = [], sanPrefix = [];
    let inBook = true;
    const posEvals = new Array(total + 1).fill(null);

    const getEval = async idx => {
      if (posEvals[idx]) return posEvals[idx];
      const fen = state.fens[idx];
      const c = new Chess(fen);
      if (c.in_checkmate()) posEvals[idx] = { cp: c.turn() === 'w' ? -99999 : 99999, bestMove: null, secondCp: null };
      else if (c.in_draw() || c.in_stalemate()) posEvals[idx] = { cp: 0, bestMove: null, secondCp: null };
      else posEvals[idx] = await sfEngine.evaluate(fen, window.KR_SF_DEPTH || SF_DEPTH);
      return posEvals[idx];
    };

    for (let i = 0; i < total; i++) {
      if (token !== state.analysisToken) return;

      const fenBefore = state.fens[i];
      const fenAfter = state.fens[i + 1];
      const move = state.moves[i];
      sanPrefix.push(move.san);
      const isBookMove = inBook && !!OPENING_BOOK[sanPrefix.join(' ')];
      if (!isBookMove) inBook = false;

      let bestEval, evalAfter, bestMoveObj, secondEval = null, bestLine = [], afterLine = [], topLines = [];

      if (useStockfish) {
        try {
          const before = await getEval(i);
          const after = await getEval(i + 1);
          bestEval = before.cp; evalAfter = after.cp;
          bestMoveObj = before.bestMove; secondEval = before.secondCp;
          bestLine = uciListToLine(fenBefore, before.pv || [], 6);
          afterLine = uciListToLine(fenAfter, after.pv || [], 5);
          topLines = (before.multiPvLines || []).map(tl => ({
            cp: tl.cp,
            line: uciListToLine(fenBefore, tl.pv || [], 6)
          })).filter(tl => tl.line.length > 0);
        } catch (err) {
          // Never mix engines inside one review: restart the whole thing on the local engine.
          console.warn('Stockfish failed mid-analysis:', err);
          if (token !== state.analysisToken) return;
          showToast('Stockfish stopped responding. Re-running with Local Engine.');
          return window.runFullAnalysis(true);
        }
      } else {
        const pre = findBestMoves(fenBefore, 2);
        bestEval = pre.bestEval; bestMoveObj = pre.bestMove; secondEval = pre.secondEval;
        evalAfter = evaluateBoard(new Chess(fenAfter));
      }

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

      const moveAcc = booked ? 100 : moveAccuracyFromLoss(wpLoss);
      (isWhite ? whiteAccs : blackAccs).push(moveAcc);

      const info = {
        ply: i + 1, evalBefore: bestEval, evalAfter, cpLoss: Math.max(0, cpLoss), wpLoss,
        bestMove: bestMoveObj, bestLine, afterLine, topLines, classification, engine: useStockfish ? 'stockfish' : 'local', comment: ''
      };
      info.comment = buildCoachComment(move, info, state.analysis[i - 1]);
      state.analysis[i] = info;

      const pct = Math.round(((i + 1) / total) * 100);
      bar.style.width = pct + '%';
      pctEl.textContent = pct + '%';

      renderEvalBar();
      if (useStockfish) { renderCoachPanel(); renderMovesTable(); }
      await new Promise(r => setTimeout(r, 0)); // keep the UI responsive
    }

    if (token !== state.analysisToken) return;

    const [w, b] = gameAccuracy(state.analysis.slice(0, total), state.moves);
    state.whiteAccuracy = w;
    state.blackAccuracy = b;
    state.isAnalyzing = false;

    const finalDepth = window.KR_SF_DEPTH || SF_DEPTH;
    const finalLabel = useStockfish ? `Stockfish d${finalDepth}` : 'Local d2';
    try { saveCurrentGameToLibrary(); saveMistakesToVault(); } catch (_) {}
    state.engineLabel = finalLabel;
    if (engineBadge) engineBadge.textContent = finalLabel;
    statusEl.textContent = `Review Complete (${finalLabel})!`;
    setTimeout(() => banner.classList.add('hidden'), 1400);
    renderAll();
    showToast(`Review complete with ${finalLabel}!`);
  };

  // Expose live single-position evaluation for Analysis / Explore variations
  window.evaluateCustomPosition = async function evaluateCustomPosition(fen) {
    const d = Math.min(14, Math.max(8, (window.KR_SF_DEPTH || SF_DEPTH) - 1));
    const res = await sfEngine.evaluate(fen, d, 2800);
    const topLines = (res.multiPvLines || []).map(tl => ({
      cp: tl.cp,
      line: uciListToLine(fen, tl.pv || [], 5)
    })).filter(tl => tl.line.length > 0);
    return {
      cp: res.cp,
      bestMove: res.bestMove,
      pvLine: uciListToLine(fen, res.pv || [], 6),
      topLines,
      depth: res.depth || d
    };
  };

  const opt = document.querySelector('#engineModeSelect option[value="stockfish"]');
  if (opt) opt.textContent = 'Stockfish (in-browser)';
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
