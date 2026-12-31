/* =========================================================================
   KnightReview — Why the user's reviewed games were lost ("What costs you games" on the Stats tab)
   Each lost game gets one cause, worked out from the engine's saved results: see the README.
   ========================================================================= */
const LOSS_CAUSES = {
  piece:     { name: 'Leaving pieces to be taken', tip: 'Before you move, look at what your opponent can take.' },
  tactic:    { name: 'Falling for tactics', tip: "Before you move, look for your opponent's checks, captures and threats." },
  mate:      { name: 'Letting in checkmate', tip: 'Check that your king has a way out before you attack or take something.' },
  missed:    { name: 'Missing your own chances', tip: 'When your opponent has moved, look for checks and captures of your own first.' },
  outplayed: { name: 'Being outplayed', tip: 'No piece was lost at once here. Go through these games slowly to see where the position turned.' },
  time:      { name: 'Running out of time', tip: 'You still had a game here. Play faster early on, or pick a longer time control.' },
  resigned:  { name: 'Giving up too soon', tip: 'These games were still about even at the end. Play on.' }
};
const LOSS_VERSION = 1;    // raise it when the rules below change, so that saved games are worked out again
const LOSS_ENOUGH = 5;     // lost games needed before one cause is called the costliest
// Expected points (0 lost, 1 won), see expectedPoints in engine.js
const LOSS_LEVEL = .40;    // from here up the game isn't lost yet
const LOSS_ON_TIME = .20;  // a clock that runs out decides the game, unless the position was this bad already
const LOSS_ONE_MOVE = .10; // a mistake gives away at least this much
const LOSS_WINNING = .80;

// Which side the user played in a saved game, or null
function savedGameSide(g) {
  const own = (g.pgn.match(/\[ReviewSide "([wb])"/) || [])[1];
  if (own) return own;
  const mine = [myName('chess'), myName('lichess')].filter(Boolean);
  return mine.includes(g.white.toLowerCase()) ? 'w' : mine.includes(g.black.toLowerCase()) ? 'b' : null;
}
const isLostGame = (g, side) => g.result === (side === 'w' ? '0-1' : '1-0');

// Why the user lost this game. Needs the engine's results stored with it (g.review).
function lossOf(g, side) {
  const chess = new Chess();
  if (!chess.load_pgn(g.pgn)) return null;
  const tags = chess.header(), moves = chess.history({ verbose: true }), evals = g.review.evals;
  if (evals.length !== moves.length + 1) return null;
  const replay = new Chess(tags.FEN), fens = [replay.fen()];
  for (const m of moves) { replay.move(m); fens.push(replay.fen()); }

  const sign = side === 'w' ? 1 : -1, rating = parseInt(side === 'w' ? tags.WhiteElo : tags.BlackElo, 10) || 0;
  const points = i => expectedPoints(evals[i][0], side, rating);
  const own = moves.map((m, i) => i).filter(i => moves[i].color === side);
  const out = { v: LOSS_VERSION, side, winning: own.some(i => points(i) >= LOSS_WINNING) };

  const end = points(moves.length), over = replay.in_checkmate(), how = tags.Termination || '';
  if (!over && /on time|time forfeit/i.test(how) && end > LOSS_ON_TIME) return { ...out, cause: 'time', ply: moves.length };
  if (!over && end >= LOSS_LEVEL) return { ...out, cause: 'resigned', ply: moves.length };

  // The move that lost the game: the worst one since the user last had a game
  const from = own.findLast(i => points(i) >= LOSS_LEVEL);
  if (from === undefined) return { ...out, cause: 'outplayed', ply: moves.length };
  // The engine's own best move costs nothing: a drop after it is the engine seeing further
  const isBest = i => (evals[i][1] || '').split(' ')[0] === moves[i].from + moves[i].to + (moves[i].promotion || '');
  const cost = i => isBest(i) ? 0 : points(i) - points(i + 1);
  const at = own.filter(i => i >= from).reduce((a, b) => cost(b) > cost(a) ? b : a);
  Object.assign(out, { ply: at + 1, san: moves[at].san, no: +fens[at].split(' ')[5], phase: phaseOf(fens[at], at), cause: 'outplayed' });

  const base = parseInt(tags.TimeControl, 10), clocks = [...g.pgn.matchAll(/\[%clk (\d+):(\d+):([\d.]+)\]/g)].map(m => m[1] * 3600 + m[2] * 60 + +m[3]);
  if (base >= 60 && clocks.length === moves.length && at > 1) out.hurried = clocks[at - 2] < base / 10;
  if (cost(at) < LOSS_ONE_MOVE) return out;

  const move = moves[at], before = moves[at - 1], line = i => uciListToLine(fens[i], (evals[i][1] || '').split(' '), 6);
  const material = fen => getMaterialDiff(fen) * sign;
  // Material at the end of a line, once a last capture has been answered
  const settled = steps => {
    const last = steps[steps.length - 1], open = last.san.includes('x') ? exchange(new Chess(last.fenAfter), last.to) : 0;
    return material(last.fenAfter) + (last.color === side ? -open : open);
  };
  const reply = line(at + 1), best = line(at);
  const mated = evals[at + 1][0] * -sign, mateNow = evals[at][0] * sign;
  if (mated >= 90000 && mateMoves(mated) <= 5) return { ...out, cause: 'mate' };

  const kept = material(fens[at]);
  if (reply.length) {
    const c = new Chess(fens[at + 1]), square = reply[0].to, victim = c.get(square), lost = reply.length > 1 ? kept - settled(reply) : 0;
    if (victim && PIECE_VALS[victim.type] >= 3 && exchange(c, square) - (PIECE_VALS[move.captured] || 0) >= 2) return { ...out, cause: 'piece', piece: victim.type };
    if (lost >= 2) return { ...out, cause: 'tactic' };
  }
  if (best.length) {
    // Not taking back is losing the piece, not missing a chance
    if (before && before.captured && best[0].to === before.to && best[0].san.includes('x') && PIECE_VALS[before.captured] >= 3 && move.to !== before.to) return { ...out, cause: 'piece', back: before.to };
    if (mateNow >= 90000 || settled(best) - kept >= 2) return { ...out, cause: 'missed', best: best[0].san };
  }
  return out;
}

const goodLoss = (w, side) => isObject(w) && w.v === LOSS_VERSION && w.side === side && Object.hasOwn(LOSS_CAUSES, w.cause) && Number.isInteger(w.ply);

// Works out the cause for every lost game that lacks one, and returns the user's lost games.
// The cause stays with the game, also when its engine results have to go to save room.
function lostGames() {
  const games = loadJsonLS(LS_GAMES_KEY, []), lost = [];
  let changed = false, waiting = 0;
  for (const g of games) {
    const side = g.others || !isReviewed(g) ? null : savedGameSide(g);
    if (!side || !isLostGame(g, side)) continue;
    if (!goodLoss(g.why, side)) {
      let why = null;
      try { why = g.review ? lossOf(g, side) : null; } catch (e) { console.warn('No cause found for a lost game', e); }
      if (!why) { waiting += !g.review; continue; }
      g.why = why;
      changed = true;
    }
    lost.push(g);
  }
  if (changed) saveJsonLS(LS_GAMES_KEY, games);
  return { lost, waiting };
}

// One line on how this game was lost
function lossText({ cause, san, no, side, piece, back, best }) {
  if (cause === 'time') return 'Lost on time in a game that was still on';
  if (cause === 'resigned') return 'About even when it ended';
  if (!san) return 'Worse all game';
  const move = `${no}${side === 'b' ? '...' : '.'} ${san}`;
  if (cause === 'piece') return back ? `${move} didn't take back on ${back}` : `${move} left your ${PIECE_NAMES[piece] || 'piece'} to be taken`;
  if (cause === 'tactic') return `${move} allowed a tactic`;
  if (cause === 'mate') return `${move} allowed checkmate`;
  if (cause === 'missed') return `${move} missed ${best}`;
  return `${move} let the position slip`;
}

function renderLosses() {
  const { lost, waiting } = lostGames(), body = document.getElementById('lossesBody'), n = lost.length;
  const count = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;
  const again = waiting ? `<div class="dim">${count(waiting, 'older loss').replace(/losss$/, 'losses')} will count once opened again from Saved games.</div>` : '';
  if (!n) {
    body.innerHTML = `<div class="dim">Review games you lost to see what costs you the most.</div>${again}`;
    return;
  }
  const groups = Object.keys(LOSS_CAUSES).map(cause => [cause, lost.filter(g => g.why.cause === cause)])
    .filter(([, list]) => list.length).sort((a, b) => b[1].length - a[1].length);
  const top = groups.filter(([, list]) => list.length === groups[0][1].length);
  const lead = n < LOSS_ENOUGH ? `${count(n, 'lost game').replace('1 lost game', 'One lost game')} so far. With ${LOSS_ENOUGH} you'll see what costs you the most.`
    : top.length === 1 ? `<b>${LOSS_CAUSES[top[0][0]].name}</b> costs you the most: ${top[0][1].length} of your ${n} reviewed losses.`
    : `No single cause stands out in your ${n} reviewed losses.`;
  const winning = lost.filter(g => g.why.winning).length, hurried = lost.filter(g => g.why.hurried).length;
  const phases = ['opening', 'middlegame', 'endgame'].map(p => [p, lost.filter(g => g.why.phase === p).length]);
  const facts = [
    winning && ['You were winning at some point', winning],
    hurried && ['Low on time at the losing move', hurried],
    ...phases.map(([p, k]) => k && [`Lost in the ${p}`, k])
  ].filter(Boolean);

  body.innerHTML = `<p>${lead}</p>` + groups.map(([cause, list]) => `<details class="cause" data-cause="${cause}">
      <summary><span>${LOSS_CAUSES[cause].name}</span><span class="end">${list.length}</span><i class="share"><i style="width:${list.length / n * 100}%"></i></i></summary>
      <div class="dim">${LOSS_CAUSES[cause].tip}</div><div class="list"></div></details>`).join('')
    + facts.map(([name, k]) => `<div class="rate"><span>${name}</span><span class="end dim">${k} of ${n}</span></div>`).join('') + again;
  groups.forEach(([cause, list]) => {
    const box = body.querySelector(`[data-cause=${cause}] .list`);
    list.forEach(g => {
      const row = document.createElement('div');
      row.className = 'item';
      row.innerHTML = '<button type="button"><span></span><span class="dim"></span></button>';
      const btn = row.firstElementChild;
      btn.children[0].textContent = lossText(g.why);
      btn.children[1].textContent = `vs ${g.why.side === 'w' ? g.black : g.white}`;
      btn.addEventListener('click', () => {
        if (loadGameFromPgn(g.pgn, { white: g.white, black: g.black, result: g.result })) goToPly(Math.min(g.why.ply, state.moves.length));
      });
      box.appendChild(row);
    });
  });
}
