const DAY = 864e5, VAULT_DAYS = [0, 1, 3, 7, 16, 35];
['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6','e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5','e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7','e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5','d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7','d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4','d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O','d4 d5 Bf4 Nf6 e3 c5 c3 Nc6'].forEach(line => {
  addOpening(line);
});
function phaseCounts() {
  const out = { opening: 0, middlegame: 0, endgame: 0 };
  myErrors().forEach(({ i }) => {
    out[phaseOf(state.fens[i], i)]++;
  });
  return out;
}
function phaseOf(fen, i) {
  const pieces = fen.split(' ')[0].replace(/[^qrbn]/gi, '').length;
  return pieces <= 6 ? 'endgame' : i < 20 ? 'opening' : 'middlegame';
}
function tacticCounts() {
  const out = {};
  myErrors().forEach(({ a, i }) => {
    const sign = state.moves[i].color === 'w' ? 1 : -1;
    const best = (a.bestMove && a.bestMove.san) || '';
    // Material really won: what is taken, less what can be taken back. Even trades don't count.
    const won = (fen, step) => { const p = step && step.san.includes('x') && new Chess(fen).get(step.to); return p ? PIECE_VALS[p.type] - exchange(new Chess(step.fenAfter), step.to) : 0; };
    const lost = won(state.fens[i + 1], a.afterLine && a.afterLine[0]) - (PIECE_VALS[state.moves[i].captured] || 0);
    const kind = a.evalAfter * sign <= -90000 ? 'allowed mate' : a.evalBefore * sign >= 90000 ? 'missed mate'
      : lost > 0 ? 'allowed a capture' : won(state.fens[i], a.bestLine && a.bestLine[0]) > 0 ? 'missed a capture' : best.includes('+') ? 'missed a check' : 'positional';
    out[kind] = (out[kind] || 0) + 1;
  });
  return out;
}
function myErrors() {
  return state.analysis.map((a, i) => ({ a, i }))
    .filter(({ a, i }) => a && ['mistake', 'miss', 'blunder'].includes(a.classification) && isMyMove(i));
}
// Mistakes saved before 4.8 have no engine lines, so near-equal answers could not be accepted.
// Look the position up once and keep the result. Without an engine, only the saved best move counts.
async function addVaultLines(v) {
  showToast('Checking this position...');
  const res = await Promise.race([
    evaluateForReview(v.fenBefore).catch(() => null),
    new Promise(r => setTimeout(r, 12000, null))
  ]);
  if (!res || !res.bestMove) return;
  const found = { evalBefore: res.evalBefore, bestMove: res.bestMove, topLines: vaultTopLines(res.topLines) };
  Object.assign(v, found);
  const vault = loadJsonLS(LS_VAULT_KEY, []), saved = vault.find(x => x.id === v.id);
  if (saved) { Object.assign(saved, found); saveJsonLS(LS_VAULT_KEY, vault); }
}
function startVaultPractice(v) {
  state.vaultSeen = new Set();
  openVault(v);
}
// On a vault puzzle, before or right after solving it
function inVaultPuzzle() {
  return !!state.vaultSeen && !state.playReviewMode && !state.explore.active && (state.retryMode || state.retryFeedback === 'correct');
}
const dueVault = vault => vault.filter(x => (x.due || 0) <= Date.now()).sort((a, b) => (a.due || 0) - (b.due || 0));
// Mistakes that are due come first, then the rest of the vault. Each comes up once per run.
function nextVaultPuzzle() {
  const vault = loadJsonLS(LS_VAULT_KEY, []);
  return [...dueVault(vault), ...vault].find(x => !state.vaultSeen.has(x.id));
}
function advanceVault() {
  const v = nextVaultPuzzle();
  if (v) return openVault(v);
  setTab('practice');
  showToast('That was the last one. Well done!');
}
async function openVault(v) {
  const c = new Chess(v.fenBefore);
  const mv = c.move(v.playedSan);
  if (!mv) { state.vaultSeen.add(v.id); return showToast('Could not open that position.'); }
  const stopped = state.isAnalyzing && state.pgn;
  if (stopped) saveCurrentGameToLibrary();
  const token = ++state.analysisToken;
  state.isAnalyzing = false;
  document.getElementById('analysisBanner').classList.add('hidden');
  stopAutoPlay();
  if (!v.topLines) {
    await addVaultLines(v);
    if (token !== state.analysisToken) return; // something else was opened meanwhile
  }
  state.vaultSeen.add(v.id);
  if (state.friend) leaveFriendGame();
  if (state.trainer) leaveTraining();
  Object.assign(state, { moves: [mv], fens: [v.fenBefore, c.fen()], currentPly: 1, spent: [], pgn: '', playReviewMode: false, flipped: mv.color === 'b', drillId: v.id,
    analysis: [{ evalBefore: v.evalBefore, evalAfter: v.evalBefore, bestMove: v.bestMove, topLines: v.topLines, classification: v.classification, comment: 'Find a stronger move.' }] });
  // Show the players from the game this puzzle came from
  const [white, black] = v.title.split(' vs ');
  Object.assign(state.gameMeta, { mySide: '', partial: null, others: false, white: white || 'White', black: black || 'Black', whiteRating: '', blackRating: '' });
  state.whiteAccuracy = state.blackAccuracy = null;
  startRetryMode(); setTab('review'); renderAll();
  if (stopped) showToast('Review stopped. That game is in Saved games.');
}
// Only a mistake that is due moves on the schedule; practising one early changes nothing
function gradeVault(ok) {
  if (!state.drillId) return;
  const vault = loadJsonLS(LS_VAULT_KEY, []), v = vault.find(x => x.id === state.drillId);
  state.drillId = null;
  if (!v || (v.due || 0) > Date.now()) return;
  v.box = ok ? Math.min((v.box || 0) + 1, 5) : 0;
  v.due = Date.now() + VAULT_DAYS[v.box] * DAY;
  saveJsonLS(LS_VAULT_KEY, vault);
}
function engineReply() {
  const e = state.explore;
  if (!e.active || !e.bestMove || e.idx !== e.history.length - 1) return;
  const c = new Chess(getCurrentExploreFen()), color = c.turn(), moveNum = +c.fen().split(' ')[5];
  if (color !== state.vsEngine) return;
  const m = c.move(e.bestMove.san);
  if (!m) return;
  e.history.push({ from: m.from, to: m.to, san: m.san, fenAfter: c.fen(), color, moveNum });
  e.idx++; playSound('move'); renderBoard(); evaluateExplorePosition();
}
// lookup: these are the games of a player who was looked up
function listGames(games, lookup = false) {
  const box = document.getElementById(lookup ? 'lichessGamesList' : 'extraGames');
  box.innerHTML = '';
  games.forEach(pgn => {
    const tag = (k, none = '?') => (pgn.match(new RegExp(`\\[${k} "([^"]*)"`)) || [])[1] || none;
    const row = document.createElement('div');
    row.className = 'item';
    row.innerHTML = '<button type="button"><span></span><span class="end"></span><span class="reviewed"><i class="tick"></i> Reviewed</span></button>';
    row.dataset.sig = pgnSig(pgn, tag('White', 'White'), tag('Black', 'Black'));
    const b = row.firstElementChild;
    b.children[0].textContent = `${tag('White')} vs ${tag('Black')}`;
    b.children[1].textContent = tag('Result');
    b.onclick = () => loadGameFromPgn(pgn, { lookup });
    box.appendChild(row);
  });
  markReviewedGames();
  if (lookup) {
    document.getElementById('lichessGamesWrap').classList.remove('hidden');
    foldList('lichessGamesWrap', false, games.length);
  }
  (lookup ? box.closest('.card') : box).scrollIntoView({ behavior: 'smooth', block: lookup ? 'nearest' : 'center' });
}
function renderStats() {
  const total = {}, openings = {};
  loadJsonLS(LS_GAMES_KEY, []).forEach(g => {
    let n = 0;
    for (const k in g.phases || {}) { total[k] = (total[k] || 0) + g.phases[k]; n += g.phases[k]; }
    if (g.phases) { const o = openings[g.opening] ||= [0, 0]; o[0] += n; o[1]++; }
  });
  const worst = Object.entries(openings).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).slice(0, 3);
  const due = loadJsonLS(LS_VAULT_KEY, []).filter(v => (v.due || 0) <= Date.now()).length;
  document.getElementById('dueCount').textContent = `${due} mistake${due === 1 ? '' : 's'} due`;
  const tactics = {};
  loadJsonLS(LS_GAMES_KEY, []).forEach(g => { for (const k in g.tactics || {}) tactics[k] = (tactics[k] || 0) + g.tactics[k]; });
  document.getElementById('extraStats').textContent = `Mistake types: ${Object.entries(tactics).map(x => x.join(' ')).join(', ') || 'no data yet'}\n` + `Mistakes by phase: ${Object.entries(total).map(x => x.join(' ')).join(', ') || 'no data yet'}\n` +
    worst.map(([name, [n, games]]) => `${name}: ${(n / games).toFixed(1)} per game`).join('\n');
}
// ---- Win rate, overall and by color and opening (from the Chess.com download) ----
const LS_WINRATE_KEY = 'kr_winrate_v1';
function gameOutcome(result) {
  return result === 'win' ? 'w' : ['checkmated', 'resigned', 'timeout', 'abandoned', 'lose'].includes(result) ? 'l' : 'd';
}
// Chess.com names every line; group them by main opening so each has enough games to mean something
function openingFamily(g) {
  const url = g.eco || (g.pgn.match(/\[ECOUrl "([^"]+)"/) || [])[1] || '';
  const slug = decodeURIComponent(url.split('/openings/')[1] || '');
  if (!slug || /^undefined/i.test(slug)) return 'Other';
  if (/London-System/.test(slug)) return 'London System';
  const family = (slug.match(/^.*?(Defense|Game|Opening|Gambit|Attack|System)(-Accepted|-Declined)?(?=-|$)/) || [slug.split(/-\d/)[0]])[0];
  return clean(family.replace(/-/g, ' ').replace('Caro Kann', 'Caro-Kann').replace(/\b(King|Queen|Bishop|Bird|Petrov|Alekhine)s\b/g, "$1's"));
}
function saveWinRate(user, games) {
  const rows = games.map(g => {
    const side = g.white.username.toLowerCase() === user ? 'white' : 'black';
    return { side, result: gameOutcome(g[side].result), opening: openingFamily(g), time: g.end_time || 0 };
  });
  saveJsonLS(LS_WINRATE_KEY, { user, rows });
  renderWinRate();
}
function renderWinRate() {
  const { user, rows } = loadJsonLS(LS_WINRATE_KEY, { user: '', rows: [] });
  const body = document.getElementById('winRateBody'), info = document.getElementById('winRateInfo');
  document.getElementById('btnWinRate').textContent = rows.length ? 'Update' : 'Get games';
  if (!rows.length) {
    info.textContent = 'Get your Chess.com games to see how often you win with each color and opening.';
    body.innerHTML = '';
    return;
  }
  const day = t => new Date(t * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  info.textContent = `${clean(user)}, last ${rows.length} Chess.com game${rows.length === 1 ? '' : 's'}, ${day(rows[rows.length - 1].time)} to ${day(rows[0].time)}`;
  const tally = list => {
    const n = r => list.filter(x => x.result === r).length;
    return { games: list.length, pct: list.length ? Math.round(n('w') / list.length * 100) + '%' : '--', record: `${n('w')} won, ${n('l')} lost, ${n('d')} drawn` };
  };
  const tile = (name, list) => { const t = tally(list); return `<div><span class="dim">${name}</span><b>${t.pct}</b><span class="dim wrap">${t.record}</span></div>`; };
  const section = side => {
    const groups = {};
    rows.filter(r => r.side === side).forEach(r => (groups[r.opening] ||= []).push(r));
    const items = Object.entries(groups).sort((a, b) => b[1].length - a[1].length).map(([name, list]) => {
      const t = tally(list);
      return `<div class="rate"><span>${name}</span><span class="end">${t.pct}</span><span class="dim">${t.record}</span><span class="end dim">${t.games} game${t.games === 1 ? '' : 's'}</span></div>`;
    });
    if (!items.length) return '';
    const rest = items.slice(5).join('');
    return `<h2>Openings as ${side === 'white' ? 'White' : 'Black'}</h2>${items.slice(0, 5).join('')}${rest ? `<details><summary>${items.length - 5} more</summary>${rest}</details>` : ''}`;
  };
  body.innerHTML = `<div class="tiles">${tile('Overall', rows)}${tile('As White', rows.filter(r => r.side === 'white'))}${tile('As Black', rows.filter(r => r.side === 'black'))}</div>${section('white')}${section('black')}`;
}
// ---- Backup ----
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
const BACKUP_TEXT = [LS_THEME_KEY, LS_PIECES_KEY, ...Object.values(ME_KEYS)]; // stored as plain text, the rest as JSON
const backupKeys = () => [LS_GAMES_KEY, LS_VAULT_KEY, LS_REMOVED_KEY, LS_SETTINGS_KEY, LS_MY_THEMES_KEY, LS_WINRATE_KEY, LS_FRIEND_KEY, LS_FRIEND_SETUP_KEY, LS_TRAINER_KEY];
function downloadBackup() {
  const payload = Object.fromEntries(backupKeys().map(k => [k, loadJsonLS(k, null)]));
  try { BACKUP_TEXT.forEach(k => { payload[k] = localStorage.getItem(k); }); } catch (_) {}
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'knightreview-backup.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const goodGame = g => isObject(g) && [g.sig, g.pgn, g.white, g.black, g.result].every(s => typeof s === 'string')
  && [g.whiteAcc, g.blackAcc].every(n => n === null || Number.isFinite(n))
  && [g.phases, g.tactics].every(o => o === undefined || (isObject(o) && Object.values(o).every(Number.isFinite)))
  && (g.review === undefined || (isObject(g.review) && Array.isArray(g.review.evals) && g.review.evals.every(Array.isArray)));
const goodMistake = v => isObject(v) && [v.id, v.title, v.fenBefore, v.playedSan].every(s => typeof s === 'string')
  && Chess.validFen(v.fenBefore) && isObject(v.bestMove) && !!CLASS_META[v.classification];

// Two copies, one per key: the better one wins
function mergeBy(key, lists, better) {
  const all = new Map();
  lists.flat().forEach(x => { const now = all.get(x[key]); if (!now || better(x, now)) all.set(x[key], x); });
  return [...all.values()];
}

// Adds a backup to what is here. Nothing saved here is lost.
async function restoreBackup(file) {
  let data;
  try { data = JSON.parse(await file.text(), (k, v) => typeof v === 'string' && k !== 'pgn' ? clean(v) : v); } catch (_) {}
  const list = (key, good) => (isObject(data) && Array.isArray(data[key]) ? data[key].filter(good) : []);
  const games = list(LS_GAMES_KEY, goodGame), vault = list(LS_VAULT_KEY, goodMistake);
  if (!isObject(data) || ![...backupKeys(), ...BACKUP_TEXT].some(k => k in data)) return showToast("That file isn't a KnightReview backup.");
  const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  if (!confirm(`Add ${count(games.length, 'game')} and ${count(vault.length, 'mistake')} from this backup? The ones already here stay. The settings, theme and usernames come from the backup.`)) return;

  const mergedGames = mergeBy('sig', [loadJsonLS(LS_GAMES_KEY, []), games], (a, b) => !!a.review > !!b.review || (!!a.review === !!b.review && (a.savedAt || 0) > (b.savedAt || 0)))
    .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  const practised = v => (v.due || 0) - (VAULT_DAYS[v.box] || 0) * DAY; // the copy practised last knows best
  const mergedVault = mergeBy('id', [loadJsonLS(LS_VAULT_KEY, []), vault], (a, b) => practised(a) > practised(b)).slice(0, 500);
  let ok = saveJsonLS(LS_VAULT_KEY, mergedVault);
  const here = new Set(mergedVault.map(v => v.id));
  saveJsonLS(LS_REMOVED_KEY, [...new Set([...loadJsonLS(LS_REMOVED_KEY, []), ...list(LS_REMOVED_KEY, x => typeof x === 'string')])].filter(id => !here.has(id)));

  if (isObject(data[LS_SETTINGS_KEY])) saveJsonLS(LS_SETTINGS_KEY, { ...loadJsonLS(LS_SETTINGS_KEY, {}), ...data[LS_SETTINGS_KEY] });
  // Two different themes with the same id both stay
  const themes = loadJsonLS(LS_MY_THEMES_KEY, {}), renamed = {};
  for (const [id, theme] of Object.entries(isObject(data[LS_MY_THEMES_KEY]) ? data[LS_MY_THEMES_KEY] : {})) {
    if (!isObject(theme) || !/^my-/.test(id)) continue;
    let free = id;
    for (let n = 2; themes[free] && JSON.stringify(themes[free]) !== JSON.stringify(theme); n++) free = `${id}-${n}`;
    themes[free] = theme;
    renamed[id] = free;
  }
  saveJsonLS(LS_MY_THEMES_KEY, themes);
  const rate = data[LS_WINRATE_KEY], newest = r => r?.rows?.[0]?.time || 0;
  if (isObject(rate) && typeof rate.user === 'string' && Array.isArray(rate.rows) && rate.rows.every(r => isObject(r) && typeof r.opening === 'string')
    && newest(rate) > newest(loadJsonLS(LS_WINRATE_KEY, null))) saveJsonLS(LS_WINRATE_KEY, rate);
  if (isObject(data[LS_TRAINER_KEY])) saveJsonLS(LS_TRAINER_KEY, mergeTrainer(loadJsonLS(LS_TRAINER_KEY, {}), data[LS_TRAINER_KEY]));
  if (isObject(data[LS_FRIEND_SETUP_KEY])) saveJsonLS(LS_FRIEND_SETUP_KEY, data[LS_FRIEND_SETUP_KEY]);
  if (!state.friend && !loadJsonLS(LS_FRIEND_KEY, null) && isObject(data[LS_FRIEND_KEY])) saveJsonLS(LS_FRIEND_KEY, data[LS_FRIEND_KEY]);
  try {
    for (const k of BACKUP_TEXT) if (typeof data[k] === 'string' && data[k]) localStorage.setItem(k, k === LS_THEME_KEY ? renamed[data[k]] || data[k] : data[k]);
  } catch (_) { ok = false; }
  ok = saveGames(mergedGames) && ok; // last: this one can make room for itself
  if (ok) location.reload();
  else showToast('Storage is full, so not everything could be restored.');
}

// ---- Updates ----
// The app opens from the copy stored on the device (see sw.js). When a newer one has arrived, load it right away
// if nothing is going on, else the next time the app is opened.
function watchForUpdates() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  let touched = false;
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { touched = true; }, { capture: true, once: true });
  const idle = () => !location.hash && !document.querySelector('.backdrop:not(.hidden), #themeMaker:not(.hidden)')
    && (!touched || !!state.friend?.online?.outdated || (!state.moves.length && !state.explore.active && !state.friend && !state.trainer && document.body.dataset.tab === 'review'));
  let reloaded = '';
  try { reloaded = sessionStorage.getItem('kr_updated_to'); } catch (_) {}
  const check = () => {
    if (!sw.controller) return;
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data: version }) => {
      if (version === APP_VERSION || version === reloaded || !idle()) return;
      try { sessionStorage.setItem('kr_updated_to', version); } catch (_) { return; }
      location.reload();
    };
    sw.controller.postMessage('version', [port2]);
  };
  check();
  sw.addEventListener('controllerchange', check);
  sw.register('./sw.js').then(reg => {
    // An app on the Home Screen can stay open for days
    let last = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || Date.now() - last < 36e5) return;
      last = Date.now();
      reg.update().catch(() => {});
    });
  }).catch(() => {});
}

window.addEventListener('load', () => {
  const on = (id, ev, fn) => document.getElementById(id).addEventListener(ev, fn);
  on('xPlay', 'click', () => {
    if (state.retryMode || state.playReviewMode) return showToast('Exit practice first.');
    const turn = new Chess(getCurrentExploreFen()).turn();
    state.vsEngine = turn === 'w' ? 'b' : 'w';
    showToast('Your move. The engine will reply.');
  });
  on('xFile', 'change', async e => e.target.files[0] && listGames(splitPgn(await e.target.files[0].text())));
  on('btnFoldLichess', 'click', () => {
    const wrap = document.getElementById('lichessGamesWrap');
    foldList('lichessGamesWrap', !wrap.classList.contains('folded'), wrap.querySelectorAll('.item').length);
  });
  on('xLichess', 'click', async () => {
    const user = document.getElementById('xUser').value.trim(), status = document.getElementById('lichessStatus');
    if (!user) return document.getElementById('xUser').focus();
    status.className = 'status';
    status.textContent = `Looking up "${user}" on Lichess...`;
    try {
      const r = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=20&clocks=true&perfType=ultraBullet,bullet,blitz,rapid,classical,correspondence`);
      if (!r.ok) throw r.status;
      const games = splitPgn(await r.text());
      status.className = 'status ok';
      status.textContent = games.length ? `Loaded ${games.length} recent games for ${user}.` : `No standard chess games found for "${user}".`;
      if (!games.length) return;
      askWhose(status, 'lichess', user);
      listGames(games, true);
    } catch (e) {
      status.className = 'status error';
      status.textContent = e === 404 ? `Player "${user}" not found on Lichess.` : 'Could not get Lichess games.';
    }
  });
  on('xDue', 'click', () => {
    const v = dueVault(loadJsonLS(LS_VAULT_KEY, []))[0];
    v ? startVaultPractice(v) : showToast('Nothing due.');
  });
  on('btnWinRate', 'click', async e => {
    const user = myName('chess');
    if (!user) { setTab('games'); return document.getElementById('chessComUsername').focus(); }
    e.target.disabled = true;
    await fetchChessComGames(user);
    e.target.disabled = false;
    showToast(document.getElementById('fetchStatusMsg').textContent);
  });
  on('xBackup', 'click', downloadBackup);
  on('xRestore', 'change', async e => {
    const file = e.target.files[0];
    if (file) await restoreBackup(file);
    e.target.value = ''; // so the same file can be picked again
  });
  renderStats();
  watchForUpdates();
});

async function loadOpenings() {
  await Promise.all([...'abcde'].map(async f => {
    try {
      const r = await fetch(`https://cdn.jsdelivr.net/gh/lichess-org/chess-openings@master/${f}.tsv`);
      if (!r.ok) return;
      (await r.text()).split('\n').slice(1).forEach(row => {
        const [, name, pgn] = row.split('\t');
        if (!pgn) return;
        addOpening(pgn.replace(/\d+\.\s*/g, '').trim(), clean(name));
      });
    } catch (_) {}
  }));
}
// Names given before the list arrived, or by older versions, are looked up again
function renameOpenings() {
  if (state.moves.length && !state.drillId) {
    state.gameMeta.opening = openingOf(state.moves.map(m => m.san), state.fens[0]).name;
    renderPlayerBars();
    renderCoachPanel();
  }
  const games = loadJsonLS(LS_GAMES_KEY, []);
  let changed = false;
  games.forEach(g => {
    if (/^\s*\[FEN /m.test(g.pgn)) return;
    const { name } = openingOf(pgnMoves(g.pgn).slice(0, 40));
    if (name !== g.opening) { g.opening = name; changed = true; }
  });
  if (changed) { saveGames(games); renderSavedLibrary(); renderStats(); }
}
window.addEventListener('load', () => {
  window.openingsReady = loadOpenings();
  window.openingsReady.then(renameOpenings);
  document.getElementById('btnOpenSettings').addEventListener('click', show);
  function show() {
    document.getElementById('xVersion').textContent = `Version ${APP_VERSION} · Engine: ${window.KR_ENGINE || 'not loaded yet'} · Openings: ${OPENING_NAMES.size}`;
  }
});

// Captured pieces next to the player names
function capturedIcon(code) {
  return PIECE_SVGS[code].replace('piece-svg', 'cap-icon' + (/outline|currentColor/.test(PIECE_SVGS[code]) ? '' : ' own-colors'));
}

// ---- Theme picker (the themes themselves are in themes.js) ----
function renderThemePicker() {
  const now = currentThemeId(), themes = allThemes();
  const fill = (id, options, picked) => {
    const list = document.getElementById(id);
    list.replaceChildren(...options.map(([value, name]) => new Option(name, value)));
    list.value = picked;
  };
  fill('themeList', Object.keys(themes).map(id => [id, themes[id].name || id]), now);
  fill('pieceList', [['', "Theme's own"], ...Object.keys(PIECE_SETS).map(id => [id, PIECE_SETS[id].label])], currentPieces() || '');
  document.getElementById('boardColors').classList.toggle('hidden', !themes[now].boardChoice);
}
function closeThemeMaker() {
  document.getElementById('themeMaker').classList.add('hidden');
  document.querySelector('#themeMaker iframe').src = 'about:blank';
  applyTheme();
  renderThemePicker();
}
document.addEventListener('themechange', () => {
  renderIcons();
  renderCoachPanel();
  renderBoard();
  renderPlayerBars();
  for (const k in state.charts) { if (state.charts[k]) state.charts[k].destroy(); state.charts[k] = null; }
  renderCharts();
});
window.addEventListener('load', () => {
  renderThemePicker();
  document.getElementById('themeList').addEventListener('change', e => { setTheme(e.target.value); renderThemePicker(); });
  document.getElementById('pieceList').addEventListener('change', e => { setPieces(e.target.value || null); renderThemePicker(); });
  document.getElementById('btnMakeTheme').addEventListener('click', () => {
    document.getElementById('settingsModal').classList.add('hidden');
    document.getElementById('themeMaker').classList.remove('hidden');
    document.querySelector('#themeMaker iframe').src = 'theme-maker.html';
  });
});
