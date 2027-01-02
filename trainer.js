// =========================================================================
// OPENING TRAINER (Practice tab): Learn a line with arrows and notes, Practice it from memory, then Play about ten moves
// against replies that people really play. While a run is on, state.trainer holds it, and state.moves and state.fens follow
// it, so the board, the names and the move list draw it like any other game. It uses the same screen as a game with a friend.
//
// opening-*.json, one file per opening, made from rated Lichess games (CC0):
//   lines    the lines to learn, 16 to 26 half-moves each, with one answer to every reply
//   why      position -> why the line plays its move there. Where two lines play different moves, the second has its note under position + move
//   good     position -> other moves for the user that are as good (strong players use them, and Stockfish agrees)
//   replies  position -> "move:a,b,c,d ..." how often the other side plays each move, by Lichess rating: under 1200, 1600, 2000, and above
// A position is the hash of the first three fields of its FEN, so other move orders lead to the same one.
// =========================================================================
const LS_TRAINER_KEY = 'kr_openings_v1'; // { opening: { lines: { line: { box, due } }, best, runs } }
const LS_TRAINER_PICK_KEY = 'kr_opening_pick';
function trainerPicked() {
  const id = loadJsonLS(LS_TRAINER_PICK_KEY, ''), saved = loadJsonLS(LS_TRAINER_KEY, {});
  return OPENING_IDS.includes(id) ? id : OPENING_IDS.find(id => saved[id]) || OPENING_IDS[0];
}
const playLength = op => op.plays || 10; // moves of the user in Play
const PLAY_UNLOCKS_AT = 2; // lines learned
const REPLY_DELAY = 750;
const openings = new Map();
const BAD_OPENING = 'This opening has a problem. The others still work.';
const openingError = e => e.message === BAD_OPENING ? BAD_OPENING : 'Could not load this opening. Check your connection.';

const plainSan = san => san.replace(/[+#]/g, '');
function positionId(fen) {
  let h = 2166136261;
  for (const c of fen.split(' ').slice(0, 3).join(' ')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}

async function loadOpening(id) {
  if (openings.has(id)) return openings.get(id);
  const r = await fetch(`./opening-${id}.json?v=${APP_VERSION}`);
  if (!r.ok) throw new Error(`Opening ${id}: ${r.status}`);
  const op = await r.json().catch(() => null);
  if (!isObject(op) || !['w', 'b'].includes(op.side) || !Array.isArray(op.lines)) throw new Error(BAD_OPENING);
  for (const part of ['why', 'good', 'replies']) if (!isObject(op[part])) op[part] = {};
  op.id = id;
  op.taught = new Map(); // position -> the move to learn there
  // A line with a mistake in it is left out, and the others still work
  op.lines = op.lines.filter(line => {
    if (!line?.id || !line.name || typeof line.moves !== 'string') return false;
    const chess = new Chess(), spots = [];
    line.sans = line.moves.split(' ');
    for (const san of line.sans) {
      if (chess.turn() === op.side) spots.push([positionId(chess.fen()), san]);
      if (!chess.move(san)) return false;
    }
    line.spots = spots.map(([at]) => at); // the positions where it is the user's turn
    spots.forEach(([at, san]) => { if (!op.taught.has(at)) op.taught.set(at, san); });
    return true;
  });
  if (!op.lines.length) throw new Error(BAD_OPENING);
  openings.set(id, op);
  return op;
}

// ---- Progress ----
const trainerProgress = id => ({ lines: {}, best: 0, runs: 0, ...loadJsonLS(LS_TRAINER_KEY, {})[id] });
function saveTrainerProgress(id, progress) {
  saveJsonLS(LS_TRAINER_KEY, { ...loadJsonLS(LS_TRAINER_KEY, {}), [id]: progress });
  renderTrainerCard();
}
// From a backup: for each line, the copy practised last
function mergeTrainer(here, backup) {
  const out = { ...here }, num = n => Number.isFinite(n) ? n : 0;
  for (const [id, theirs] of Object.entries(backup)) {
    if (!isObject(theirs) || !isObject(theirs.lines)) continue;
    const mine = { lines: {}, best: 0, runs: 0, ...out[id] }, lines = { ...mine.lines };
    const at = l => l.due - (VAULT_DAYS[l.box] || 0) * DAY;
    for (const [name, l] of Object.entries(theirs.lines)) {
      if (isObject(l) && VAULT_DAYS[l.box] !== undefined && Number.isFinite(l.due) && (!lines[name] || at(l) > at(lines[name]))) lines[name] = { box: l.box, due: l.due };
    }
    out[id] = { lines, best: Math.max(mine.best, num(theirs.best)), runs: Math.max(mine.runs, num(theirs.runs)) };
  }
  return out;
}
const learnedLines = op => { const { lines } = trainerProgress(op.id); return op.lines.filter(l => lines[l.id]); };
const dueLines = op => { const { lines } = trainerProgress(op.id); return learnedLines(op).filter(l => lines[l.id].due <= Date.now()).sort((a, b) => lines[a.id].due - lines[b.id].due); };
// The first line not learned yet, from `after` on, or else from the top
function nextNewLine(op, after) {
  const { lines } = trainerProgress(op.id), from = op.lines.indexOf(after) + 1;
  return [...op.lines.slice(from), ...op.lines.slice(0, from)].find(l => !lines[l.id]);
}
// A line that was missed comes back sooner, like the mistakes in the vault
function gradeLine(op, line, clean) {
  const progress = trainerProgress(op.id), was = progress.lines[line.id] || { box: 0, due: 0 };
  if (!clean) progress.lines[line.id] = { box: 0, due: Date.now() };
  else if (was.due <= Date.now()) {
    const box = Math.min(was.box + 1, VAULT_DAYS.length - 1);
    progress.lines[line.id] = { box, due: Date.now() + VAULT_DAYS[box] * DAY };
  }
  saveTrainerProgress(op.id, progress);
  return progress.lines[line.id] || was;
}

// The user's rating, from their newest saved game, as a column of `replies`. Lichess ratings run higher than Chess.com's: 250 is our estimate
function trainerLevel() {
  for (const g of loadJsonLS(LS_GAMES_KEY, [])) {
    const side = savedGameSide(g), tag = side && new RegExp(`\\[${side === 'w' ? 'White' : 'Black'}Elo "(\\d+)"`).exec(g.pgn);
    if (!tag) continue;
    const rating = +tag[1] + (/lichess\.org/i.test(g.pgn) ? 0 : 250);
    return rating < 1200 ? 0 : rating < 1600 ? 1 : rating < 2000 ? 2 : 3;
  }
  return 1;
}

// ---- Starting and leaving ----
async function startTraining(id, mode, lineId, seen = new Set()) {
  const online = state.friend?.online;
  if (online?.seat && !online.parked && !online.quit && !state.friend.game.result) return showToast('Finish your game first.');
  let op;
  try { op = await loadOpening(id); } catch (e) { return showToast(openingError(e)); }
  const line = mode === 'play' ? null
    : op.lines.find(l => l.id === lineId)
    || (mode === 'learn' ? nextNewLine(op) || op.lines[0] : dueLines(op).find(l => !seen.has(l.id)) || learnedLines(op).find(l => !seen.has(l.id)) || learnedLines(op)[0]);
  if (mode !== 'play' && !line) return showToast('Learn a line first.');
  const stopped = state.isAnalyzing && state.pgn;
  if (stopped) saveCurrentGameToLibrary();
  if (state.friend) leaveFriendGame();
  if (state.trainer) leaveTraining();
  stopAutoPlay();
  restoreArrow();
  state.analysisToken++; // stops a review that is still running
  document.getElementById('analysisBanner').classList.add('hidden');
  if (line) seen.add(line.id);
  const mine = op.side === 'w';
  Object.assign(state, {
    trainer: {
      op, mode, line, seen, moves: [], fens: [new Chess().fen()],
      missed: new Map(), hint: null, note: null, busy: false, done: null, timer: null, level: trainerLevel(), replies: {}, last: op.lastReplies || {}
    },
    isAnalyzing: false, retryMode: false, playReviewMode: false, playReviewDone: false, drillId: null, vaultSeen: null,
    whiteAccuracy: null, blackAccuracy: null, spent: null, pgn: '', flipped: !mine,
    gameMeta: { white: mine ? 'You' : 'Computer', black: mine ? 'Computer' : 'You', whiteRating: '', blackRating: '', result: '*', mySide: '', timeClass: '', opening: 'Starting Position' }
  });
  clearRetry();
  document.documentElement.classList.add('playing', 'training');
  document.getElementById('btnShowDetails').textContent = 'Moves';
  setListView('moves');
  setTab('review');
  trainerTurn();
  if (stopped) showToast('Review stopped. That game is in Saved games.');
}

// The moves stay on the board; closeTraining() clears them
function leaveTraining() {
  clearTimeout(state.trainer.timer);
  state.trainer = null;
  closePromotionPicker();
  document.documentElement.classList.remove('playing', 'training');
  document.getElementById('btnShowDetails').textContent = 'Moves and graph';
  renderTrainerCard();
}
function closeTraining() {
  leaveTraining();
  Object.assign(state, { moves: [], fens: [new Chess().fen()], analysis: [], currentPly: 0, flipped: false, pgn: '',
    gameMeta: { white: 'White', whiteRating: '', black: 'Black', blackRating: '', result: '*', timeClass: '', opening: 'Starting Position' } });
  resetExploreState();
  renderAll();
  setTab('practice');
}

// ---- The run ----
const trainerFen = t => t.fens[t.fens.length - 1];
const trainerMyTurn = t => new Chess(trainerFen(t)).turn() === t.op.side;
// The move to play here: the line's own, or in Play the one that was learned for this position
function trainerWant(t) {
  return t.line ? t.line.sans[t.moves.length] : t.op.taught.get(positionId(trainerFen(t)));
}
// The note for a move there, or nothing when no line plays it
function whyMove(op, fen, san) {
  const at = positionId(fen);
  return op.why[at + plainSan(san)] || (plainSan(op.taught.get(at) || '') === plainSan(san) && op.why[at]) || '';
}
const trainerWhy = t => { const want = trainerWant(t); return want ? whyMove(t.op, trainerFen(t), want) : ''; };
const goodMove = t => (t.op.good[positionId(trainerFen(t))] || '').split(' ')[0]; // the other good move that is played most
// Learn shows every move with an arrow, also those that a learned line has in common with this one
const trainerShows = t => t.mode === 'learn';

// tried: a move that is still being judged, shown on the board meanwhile
function showTraining(tried) {
  const t = state.trainer, moves = [...t.moves, ...(tried ? [tried.move] : [])], fens = [...t.fens, ...(tried ? [tried.fen] : [])];
  closePromotionPicker();
  clearDragGhosts();
  Object.assign(state, { moves, fens, analysis: new Array(moves.length).fill(null), currentPly: moves.length });
  state.gameMeta.opening = openingOf(t.moves.map(m => m.san)).name;
  resetExploreState();
  renderAll();
}

// Whose turn is it, and is the run over?
function trainerTurn() {
  const t = state.trainer;
  if (t.line ? t.moves.length === t.line.sans.length : t.moves.filter(m => m.color === t.op.side).length === playLength(t.op) || !new Chess(trainerFen(t)).moves().length) return finishTraining();
  if (!trainerMyTurn(t)) {
    t.busy = true;
    t.timer = setTimeout(trainerReply, REPLY_DELAY);
  } else if (trainerShows(t)) t.hint = trainerMove(trainerFen(t), trainerWant(t));
  showTraining();
}
function trainerMove(fen, san) {
  const chess = new Chess(fen), move = san && chess.move(san);
  return move ? { move, fen: chess.fen() } : null;
}
function trainerPush({ move, fen }) {
  const t = state.trainer;
  t.moves.push(move);
  t.fens.push(fen);
  t.hint = null;
  if (/[+#]/.test(move.san)) playSound('check');
  else playSound(move.captured ? 'capture' : 'move');
}

// One of several things, each as likely as its weight
function pickWeighted(items) {
  let at = Math.random() * items.reduce((sum, [, w]) => sum + w, 0);
  return (items.find(([, w]) => (at -= w) < 0) || items[0])[0];
}
async function trainerReply() {
  const t = state.trainer, fen = trainerFen(t), at = positionId(fen), before = openingOf(t.moves.map(m => m.san)).name;
  let san = t.line?.sans[t.moves.length];
  if (!san && t.op.replies[at]) {
    const legal = new Chess(fen).moves().map(plainSan); // en passant isn't part of a position's id, so a move may be missing here
    const rows = t.op.replies[at].split(' ').map(x => { const [move, n] = x.split(':'); return [move, (n || '').split(',').map(x => +x || 0)]; }).filter(([move]) => legal.includes(plainSan(move)));
    const level = rows.reduce((sum, [, n]) => sum + n[t.level], 0);
    const weight = n => level >= 15 ? n[t.level] : n.reduce((a, b) => a + b, 0); // too few games at this level: all of them
    // What it played last time is less likely, so runs differ
    if (rows.some(([, n]) => weight(n) > 0)) san = t.replies[at] = pickWeighted(rows.map(([move, n]) => [move, weight(n) * (t.last[at] === move ? .35 : 1)]));
  }
  if (!san) { // out of the book: one of Stockfish's nearly equal moves
    const res = await window.evaluateCustomPosition(fen).catch(() => null);
    if (t !== state.trainer) return;
    const color = fen.split(' ')[1], lines = (res?.topLines || []).filter(l => Math.abs(expectedPoints(l.cp, color) - expectedPoints(res.cp, color)) <= .04);
    san = lines.length ? lines[Math.floor(Math.random() * lines.length)].line[0].san : res?.bestMove?.san;
    if (!san) return finishTraining();
  }
  const made = trainerMove(fen, san);
  if (!made) return finishTraining();
  trainerPush(made);
  t.busy = false;
  const name = openingOf(t.moves.map(m => m.san)).name, short = name.split(': ')[1]?.split(', ').pop();
  const naming = name !== before && short && !/^(Open|Normal|Main Line|Exchange)/.test(short) ? ` This is the ${short}.` : '';
  t.note = { text: `${t.note?.keep ? t.note.keep + ' ' : ''}${t.op.side === 'w' ? 'Black' : 'White'} played ${made.move.san}.${naming}` };
  trainerTurn();
}

// Called before a tap on the board does anything
function trainerCanMove() {
  const t = state.trainer;
  if (t.done || t.busy) return false;
  if (state.currentPly !== t.moves.length) {
    goToPly(t.moves.length);
    showToast('Back to the current position.');
    return false;
  }
  return true;
}

async function playTrainingMove(input) {
  const t = state.trainer, fen = trainerFen(t), chess = new Chess(fen), move = chess.move(input);
  if (!move) return renderBoard();
  const made = { move, fen: chess.fen() }, want = trainerWant(t), san = move.san, good = (t.op.good[positionId(fen)] || '').split(' ').includes(plainSan(san));
  // Play: the first moves must lead to a position of this opening
  const opening = !t.line && t.moves.length < t.op.entry && !t.op.replies[positionId(made.fen)];
  const accept = keep => {
    t.note = { text: 'Right.', keep };
    trainerPush(made);
    trainerTurn();
  };
  if (want && plainSan(want) === plainSan(san)) return accept();
  if (good && !t.line && !opening) return accept(whyMove(t.op, fen, san) || (want ? `${san} is fine too. The usual move is ${want}.` : ''));

  // Not the expected move. Stockfish says whether it is a good one
  let sound = good, before, after;
  if (!good) {
    t.busy = true;
    t.note = { head: `Checking ${san}...`, text: 'One moment.' };
    playSound('move');
    showTraining(made);
    try {
      before = await window.evaluateCustomPosition(fen);
      after = chess.in_checkmate() ? { cp: t.op.side === 'w' ? 99999 : -99999 } : await window.evaluateCustomPosition(made.fen);
    } catch (_) {}
    if (t !== state.trainer) return;
    t.busy = false;
    if (!before || !after) {
      t.note = { head: `${san} isn't in the book`, text: 'Stockfish can\'t check it right now. Try another move.' };
      return showTraining();
    }
    sound = expectedPoints(before.cp, t.op.side) - expectedPoints(after.cp, t.op.side) <= .05; // what a review calls Good or better
  }
  if (sound && !t.line && !opening) return accept(want ? `${san} is fine too. The usual move is ${want}.` : '');
  if (sound) {
    t.note = opening ? { head: `${san} is another opening`, text: 'It\'s a good move, but this opening goes a different way. Try again.' }
      : { head: `${san} works too`, text: 'It\'s a good move, but this line plays another one. Try again.' };
  } else {
    missTraining(t, goodMove(t) || before.bestMove?.san);
    const reply = after.bestMove ? `${t.op.side === 'w' ? 'Black' : 'White'} answers ${after.bestMove.san}, and the` : 'The';
    t.note = { head: `${san} isn't good here`, text: `${reply} score goes from ${formatEval(before.cp)} to ${formatEval(after.cp)}. Try again.` };
  }
  playSound('error');
  showTraining();
}
// Only the first time counts
function missTraining(t, better) {
  const ply = t.moves.length;
  if (!t.missed.has(ply) && !trainerShows(t)) t.missed.set(ply, { at: positionId(trainerFen(t)), want: trainerWant(t) || better });
}

async function trainerHint() {
  const t = state.trainer;
  if (t.done || t.busy || t.hint) return;
  if (state.currentPly !== t.moves.length) goToPly(t.moves.length);
  const fen = trainerFen(t);
  let san = trainerWant(t) || goodMove(t);
  if (!san) {
    t.busy = true;
    t.note = { head: 'Looking...', text: 'This position isn\'t in the book, so Stockfish picks a move.' };
    renderCoachPanel();
    san = (await window.evaluateCustomPosition(fen).catch(() => null))?.bestMove?.san;
    if (t !== state.trainer) return;
    t.busy = false;
  }
  missTraining(t, san);
  t.hint = trainerMove(fen, san);
  t.note = t.hint ? null : { text: 'No hint for this position.' };
  renderBoard();
  renderCoachPanel();
}

// Play: back to the user's last turn
function undoTraining() {
  const t = state.trainer;
  if (t.busy || t.done) return;
  const back = t.moves.map(m => m.color).lastIndexOf(t.op.side);
  if (back < 0) return;
  t.moves.length = back;
  t.fens.length = back + 1;
  t.hint = null;
  t.note = { text: 'Taken back.' };
  trainerTurn();
}

async function finishTraining() {
  const t = state.trainer, { op, line } = t, lines = n => `${n} line${n === 1 ? '' : 's'}`;
  t.busy = false;
  t.hint = null;
  const again = () => startTraining(op.id, t.mode, line?.id, t.seen), close = ['Close', closeTraining];
  const start = (mode, id) => () => startTraining(op.id, mode, id, mode === t.mode ? t.seen : undefined);
  if (t.mode === 'learn') {
    const progress = trainerProgress(op.id), first = !progress.lines[line.id];
    if (first) { progress.lines[line.id] = { box: 0, due: Date.now() }; saveTrainerProgress(op.id, progress); }
    const n = learnedLines(op).length;
    t.done = { head: `${line.name}: done`, text: `Now try it from memory. You have learned ${n} of ${lines(op.lines.length)}.${first && n === PLAY_UNLOCKS_AT ? ' Play is now open.' : ''}`,
      buttons: [['Practice it', start('practice', line.id), true], ...(nextNewLine(op) ? [['Next line', start('learn', nextNewLine(op, line).id)]] : []), close] };
  } else if (t.mode === 'practice') {
    const misses = t.missed.size, { due } = gradeLine(op, line, !misses), days = Math.max(1, Math.round((due - Date.now()) / DAY));
    const more = dueLines(op).some(l => !t.seen.has(l.id)), canPlay = learnedLines(op).length >= PLAY_UNLOCKS_AT;
    t.done = { head: misses ? `${line.name}: ${misses} to work on` : `${line.name}: no mistakes`,
      text: misses ? `${missedText(t)} Practice it again while it is fresh.` : `This line comes back in ${days === 1 ? '1 day' : days + ' days'}.`,
      buttons: [...(misses ? [['Again', again, true]] : []), ...(more ? [['Next line', start('practice'), !misses]] : nextNewLine(op) ? [['Learn next', start('learn', nextNewLine(op, line).id), !misses]] : []), ...(canPlay ? [['Play', start('play')]] : []), close] };
  } else {
    op.lastReplies = { ...t.last, ...t.replies };
    const mine = t.moves.filter(m => m.color === op.side).length, right = mine - t.missed.size, progress = trainerProgress(op.id);
    progress.runs++;
    progress.best = Math.max(progress.best, right);
    // A learned line that goes through a missed position is due again
    const missedAt = new Set([...t.missed.values()].map(m => m.at));
    const back = learnedLines(op).filter(l => l.spots.some(at => missedAt.has(at)));
    back.forEach(l => { progress.lines[l.id] = { box: 0, due: Date.now() }; });
    saveTrainerProgress(op.id, progress);
    const result = score => {
      t.done = { head: `${right} of ${mine} right first time`, text: `${missedText(t)} ${score}${back.length ? ` ${lines(back.length)} to practice again.` : ''}`.trim(),
        buttons: [['Play again', again, true], ['Play on', playOnFromTraining], ['Review', reviewTraining], close] };
    };
    result('Stockfish is checking the position...');
    showTraining();
    playSound('brilliant');
    const res = await window.evaluateCustomPosition(trainerFen(t)).catch(() => null);
    if (t !== state.trainer) return;
    const own = res && (op.side === 'w' ? res.cp : -res.cp);
    result(!res ? '' : `Stockfish: ${formatEval(res.cp)}, ${own >= 150 ? 'you are clearly better' : own >= 50 ? 'you are a bit better' : own > -50 ? 'about equal' : own > -150 ? 'you are a bit worse' : 'you are clearly worse'}.`);
    return renderCoachPanel();
  }
  showTraining();
  playSound('brilliant');
}
function missedText(t) {
  const list = [...t.missed].sort(([a], [b]) => a - b).filter(([, m]) => m.want).map(([ply, m]) => `${Math.floor(ply / 2) + 1}${ply % 2 ? '...' : '.'} ${m.want}`);
  const shown = list.length > 4 ? [...list.slice(0, 3), `${list.length - 3} more`] : list;
  return list.length ? `Missed: ${shown.join(', ')}.` : '';
}

// The same position against Stockfish, on the analysis board
function playOnFromTraining() {
  const { op } = state.trainer;
  leaveTraining();
  resetExploreState();
  Object.assign(state.explore, { active: true, basePly: state.moves.length });
  state.vsEngine = op.side === 'w' ? 'b' : 'w';
  state.currentPly = state.moves.length;
  renderAll();
  evaluateExplorePosition();
  showToast('You play on against Stockfish.');
}
function reviewTraining() {
  const { op, moves } = state.trainer, { white, black } = state.gameMeta;
  const text = moves.map((m, i) => (i % 2 ? '' : `${i / 2 + 1}. `) + m.san).join(' ');
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
  // others: not one of the user's own games, so it stays out of the statistics and the vault
  loadGameFromPgn(`[Event "${op.name} training"]\n[Date "${date}"]\n[White "${white}"]\n[Black "${black}"]\n[Result "*"]\n\n${text} *`, { others: true });
}

// ---- Drawing ----
function drawTrainerArrow(layer) {
  const t = state.trainer;
  if (t.hint && state.currentPly === t.moves.length) drawArrow(layer, t.hint.move.from, t.hint.move.to, 'var(--cool)');
}
// The coach's box during a run
function renderTrainerPanel() {
  const t = state.trainer, mine = t.moves.filter(m => m.color === t.op.side).length;
  let head, text, buttons;
  if (t.done) ({ head, text, buttons } = t.done);
  else {
    const myTurn = trainerMyTurn(t);
    head = t.note?.head || (t.hint ? `Play ${t.hint.move.san}` : myTurn && !t.busy ? 'Your move' : 'Right!');
    text = t.note?.head ? t.note.text
      : t.hint ? (t.line && !mine ? `${t.line.name}. ` : '') + (trainerWhy(t) || (goodMove(t) ? 'A common move here.' : 'Stockfish\'s choice here.'))
        : myTurn ? t.note?.text || `${t.line ? `${t.line.name}. ` : ''}Play your first move.`
          : t.note?.keep || trainerWhyBefore(t);
    buttons = [...(t.hint || !myTurn ? [] : [['Hint', trainerHint]]), ...(t.mode === 'play' && mine ? [['Undo', undoTraining]] : []), ['Exit', closeTraining]];
  }
  document.getElementById('coachHeadline').textContent = head;
  document.getElementById('coachText').textContent = text;
  const chip = document.getElementById('coachEvalChip'), total = t.line ? t.line.spots.length : playLength(t.op);
  chip.textContent = t.done ? '' : `${{ learn: 'Learn', practice: 'Practice', play: 'Play' }[t.mode]}: move ${Math.min(mine + (trainerMyTurn(t) ? 1 : 0), total)} of ${total}`;
  chip.dataset.cls = '';
  friendButtons(document.getElementById('friendActions'), buttons);
  document.getElementById('coachActionRow').classList.add('hidden');
  updatePlayReviewCard();
}
// Why the move just played is good, while the computer answers
const trainerWhyBefore = t => t.moves.length ? whyMove(t.op, t.fens[t.fens.length - 2], t.moves[t.moves.length - 1].san) : '';

// The moves of a line from where the opening's lines go apart
function lineStart(op, line) {
  const from = op.shared ??= op.lines[0].sans.findIndex((san, i) => op.lines.some(l => l.sans[i] !== san));
  return line.sans.slice(from, from + 8).map((san, i) => ((from + i) % 2 ? (i ? '' : `${(from + i + 1) / 2}...`) : `${(from + i) / 2 + 1}.`) + san).join(' ');
}
// Lines due in each opening, from the saved progress alone
function renderTrainerPick() {
  const saved = loadJsonLS(LS_TRAINER_KEY, {}), due = id => openings.has(id) ? dueLines(openings.get(id)).length : Object.values(saved[id]?.lines || {}).filter(l => l.due <= Date.now()).length;
  const pick = document.getElementById('trainerPick'), total = OPENING_IDS.reduce((sum, id) => sum + due(id), 0);
  pick.replaceChildren(...OPENINGS.map(([label, list]) => {
    const group = document.createElement('optgroup');
    group.label = label;
    group.append(...list.map(([id, name]) => new Option(name + (due(id) ? ` (${due(id)} due)` : ''), id)));
    return group;
  }));
  pick.value = trainerPicked();
  document.getElementById('trainerDue').textContent = total ? `${total} due` : '';
}
async function renderTrainerCard() {
  const id = trainerPicked(), info = document.getElementById('trainerInfo');
  renderTrainerPick();
  let op;
  try { op = await loadOpening(id); } catch (e) {
    if (id !== trainerPicked()) return;
    for (const b of ['btnTrainLearn', 'btnTrainPractice', 'btnTrainPlay']) document.getElementById(b).disabled = true;
    document.getElementById('trainerLines').innerHTML = '';
    document.getElementById('trainerLineCount').textContent = 'Lines';
    document.getElementById('trainerLocked').textContent = '';
    document.getElementById('trainerBar').style.width = '0';
    info.textContent = openingError(e);
    return;
  }
  if (id !== trainerPicked()) return; // another one was picked meanwhile
  const $ = id => document.getElementById(id), progress = trainerProgress(op.id);
  const known = learnedLines(op).length, due = dueLines(op).length, fresh = op.lines.length - known;
  info.textContent = `As ${op.side === 'w' ? 'White' : 'Black'}, ${known} of ${op.lines.length} lines learned${progress.runs ? `, best game ${progress.best}/${playLength(op)}` : ''}`;
  $('trainerBar').style.width = `${100 * known / op.lines.length}%`;
  const next = due ? 'practice' : fresh ? 'learn' : 'play', open = known >= PLAY_UNLOCKS_AT;
  const set = (id, mode, label, on) => { const b = $(id); b.textContent = label; b.disabled = !on; b.classList.toggle('primary', next === mode); };
  set('btnTrainLearn', 'learn', 'Learn', true);
  set('btnTrainPractice', 'practice', due ? `Practice (${due})` : 'Practice', known > 0);
  set('btnTrainPlay', 'play', 'Play', open);
  const more = PLAY_UNLOCKS_AT - known;
  $('trainerLocked').textContent = open ? '' : `Learn ${more} ${known ? 'more ' : ''}line${more === 1 ? '' : 's'} to open Play.`;
  $('trainerLineCount').textContent = `Choose a line to learn (${op.lines.length})`;
  const list = $('trainerLines');
  list.innerHTML = '';
  op.lines.forEach(line => {
    const has = progress.lines[line.id], row = document.createElement('div'), days = has && Math.ceil((has.due - Date.now()) / DAY);
    row.className = 'item';
    row.innerHTML = '<button type="button"><span></span><span class="end dim"></span><span class="dim"></span></button>';
    const b = row.firstElementChild;
    b.children[0].textContent = line.name;
    b.children[1].textContent = !has ? 'New' : days <= 0 ? 'Due now' : days === 1 ? 'Due in 1 day' : `Due in ${days} days`;
    b.children[2].textContent = lineStart(op, line);
    b.addEventListener('click', () => startTraining(op.id, 'learn', line.id));
    if (has) {
      const practice = document.createElement('button');
      practice.type = 'button';
      practice.className = 'btn line-practice';
      practice.textContent = 'Practice';
      practice.setAttribute('aria-label', `Practice ${line.name}`);
      practice.addEventListener('click', () => startTraining(op.id, 'practice', line.id));
      row.append(practice);
    }
    list.append(row);
  });
}

window.addEventListener('load', () => {
  for (const [id, mode] of [['btnTrainLearn', 'learn'], ['btnTrainPractice', 'practice'], ['btnTrainPlay', 'play']]) {
    document.getElementById(id).addEventListener('click', () => startTraining(trainerPicked(), mode));
  }
  document.getElementById('trainerPick').addEventListener('change', e => { saveJsonLS(LS_TRAINER_PICK_KEY, e.target.value); renderTrainerCard(); });
  renderTrainerCard();
});
