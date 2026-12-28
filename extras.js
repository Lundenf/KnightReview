const DAY = 864e5;
['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6','e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5','e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7','e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5','d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7','d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4','d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O','d4 d5 Bf4 Nf6 e3 c5 c3 Nc6'].forEach(line => {
  let key = '', name = 'Opening';
  line.split(' ').forEach(san => { key = (key + ' ' + san).trim(); name = OPENING_BOOK[key] || (OPENING_BOOK[key] = name); });
});
function phaseCounts() {
  const out = { opening: 0, middlegame: 0, endgame: 0 };
  myErrors().forEach(({ i }) => {
    const pieces = state.fens[i].split(' ')[0].replace(/[^qrbn]/gi, '').length;
    out[pieces <= 6 ? 'endgame' : i < 20 ? 'opening' : 'middlegame']++;
  });
  return out;
}
function tacticCounts() {
  const out = {};
  myErrors().forEach(({ a, i }) => {
    const sign = state.moves[i].color === 'w' ? 1 : -1;
    const best = (a.bestMove && a.bestMove.san) || '', reply = (a.afterLine && a.afterLine[0] && a.afterLine[0].san) || '';
    const kind = a.evalAfter * sign <= -90000 ? 'allowed mate' : a.evalBefore * sign >= 90000 ? 'missed mate'
      : reply.includes('x') ? 'allowed a capture' : best.includes('x') ? 'missed a capture' : best.includes('+') ? 'missed a check' : 'positional';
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
  Object.assign(state, { moves: [mv], fens: [v.fenBefore, c.fen()], currentPly: 1, spent: [], pgn: '', playReviewMode: false, flipped: mv.color === 'b', drillId: v.id,
    analysis: [{ evalBefore: v.evalBefore, evalAfter: v.evalBefore, bestMove: v.bestMove, topLines: v.topLines, classification: v.classification, comment: 'Find a stronger move.' }] });
  // Show the players from the game this puzzle came from
  const [white, black] = v.title.split(' vs ');
  Object.assign(state.gameMeta, { mySide: '', white: white || 'White', black: black || 'Black', whiteRating: '', blackRating: '' });
  state.whiteAccuracy = state.blackAccuracy = null;
  startRetryMode(); setTab('review'); renderAll();
}
function gradeVault(ok) {
  if (!state.drillId) return;
  const vault = loadJsonLS(LS_VAULT_KEY, []), v = vault.find(x => x.id === state.drillId);
  state.drillId = null;
  if (!v) return;
  v.box = ok ? Math.min((v.box || 0) + 1, 5) : 0;
  v.due = Date.now() + [0, 1, 3, 7, 16, 35][v.box] * DAY;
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
function listGames(games) {
  const box = document.getElementById('extraGames');
  box.innerHTML = '';
  games.forEach(pgn => {
    const tag = k => (pgn.match(new RegExp(`\\[${k} "([^"]*)"`)) || [])[1] || '?';
    const row = document.createElement('div');
    row.className = 'item';
    row.innerHTML = '<button type="button"><span></span><span class="end"></span></button>';
    const b = row.firstElementChild;
    b.children[0].textContent = `${tag('White')} vs ${tag('Black')}`;
    b.children[1].textContent = tag('Result');
    b.onclick = () => loadGameFromPgn(pgn);
    box.appendChild(row);
  });
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
  const rows = games.filter(g => !g.rules || g.rules === 'chess').map(g => {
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
window.addEventListener('load', () => {
  const on = (id, ev, fn) => document.getElementById(id).addEventListener(ev, fn);
  on('xPlay', 'click', () => {
    if (state.retryMode || state.playReviewMode) return showToast('Exit practice first.');
    const turn = new Chess(getCurrentExploreFen()).turn();
    state.vsEngine = turn === 'w' ? 'b' : 'w';
    showToast('Your move. The engine will reply.');
  });
  on('xFile', 'change', async e => e.target.files[0] && listGames(splitPgn(await e.target.files[0].text())));
  on('xLichess', 'click', async () => {
    const user = document.getElementById('xUser').value.trim();
    try {
      const r = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=20&clocks=true`);
      if (!r.ok) throw 0;
      try { localStorage.setItem('kr_lichess_user', user); } catch (_) {}
      listGames(splitPgn(await r.text()));
    } catch (_) { showToast('Could not get Lichess games.'); }
  });
  on('xDue', 'click', () => {
    const v = dueVault(loadJsonLS(LS_VAULT_KEY, []))[0];
    v ? startVaultPractice(v) : showToast('Nothing due.');
  });
  const keys = [LS_GAMES_KEY, LS_VAULT_KEY, LS_SETTINGS_KEY, LS_MY_THEMES_KEY];
  on('btnWinRate', 'click', async e => {
    const user = document.getElementById('chessComUsername').value.trim();
    if (!user) { setTab('games'); return document.getElementById('chessComUsername').focus(); }
    e.target.disabled = true;
    await fetchChessComGames(user);
    e.target.disabled = false;
    showToast(document.getElementById('fetchStatusMsg').textContent);
  });
  on('xBackup', 'click', () => {
    const payload = Object.fromEntries(keys.map(k => [k, loadJsonLS(k, null)]));
    try { payload.kr_theme = localStorage.getItem(LS_THEME_KEY); payload.kr_pieces = localStorage.getItem(LS_PIECES_KEY); } catch (_) {}
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'knightreview-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  on('xRestore', 'change', async e => {
    try {
      const data = JSON.parse(await e.target.files[0].text(), (k, v) => typeof v === 'string' && k !== 'pgn' ? clean(v) : v);
      keys.forEach(k => data[k] && saveJsonLS(k, data[k]));
      if (data.kr_pieces) try { localStorage.setItem(LS_PIECES_KEY, data.kr_pieces); } catch (_) {}
      if (data.kr_theme) try { localStorage.setItem(LS_THEME_KEY, data.kr_theme); } catch (_) {}
      location.reload();
    } catch (_) { showToast('That backup could not be read.'); }
  });
  renderStats();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
});

let openingCount = Object.keys(OPENING_BOOK).length;
async function loadOpenings() {
  for (const f of 'abcde') {
    try {
      const r = await fetch(`https://cdn.jsdelivr.net/gh/lichess-org/chess-openings@master/${f}.tsv`);
      if (!r.ok) continue;
      (await r.text()).split('\n').slice(1).forEach(row => {
        const [, name, pgn] = row.split('\t');
        if (!pgn) return;
        const moves = pgn.replace(/\d+\.\s*/g, '').trim().split(' ');
        moves.forEach((_, i) => { const k = moves.slice(0, i + 1).join(' '); OPENING_BOOK[k] ||= clean(name); });
        OPENING_BOOK[moves.join(' ')] = clean(name);
      });
    } catch (_) {}
  }
  openingCount = Object.keys(OPENING_BOOK).length;
}
window.addEventListener('load', () => {
  loadOpenings();
  document.getElementById('btnOpenSettings').addEventListener('click', show);
  function show() {
    document.getElementById('xVersion').textContent = `Version ${APP_VERSION} · Engine: ${window.KR_ENGINE || 'not loaded yet'} · Openings: ${openingCount}`;
  }
});

// Captured pieces next to the player names
function capturedIcon(code) {
  return PIECE_SVGS[code].replace('piece-svg', 'cap-icon' + (/outline|currentColor/.test(PIECE_SVGS[code]) ? '' : ' own-colors'));
}

// ---- Theme picker (the themes themselves are in themes.js) ----
function renderThemePicker() {
  const box = document.getElementById('themeList'), now = currentThemeId(), themes = allThemes();
  box.innerHTML = '';
  for (const id in themes) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn' + (id === now ? ' active' : '');
    b.textContent = themes[id].name || id;
    b.onclick = () => { setTheme(id); renderThemePicker(); };
    box.appendChild(b);
  }
  const pieces = currentPieces(), sets = document.getElementById('pieceList');
  sets.innerHTML = '';
  for (const id of [null, ...Object.keys(PIECE_SETS)]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn' + (id === pieces ? ' active' : '');
    b.textContent = id ? PIECE_SETS[id].label : "Theme's own";
    b.onclick = () => { setPieces(id); renderThemePicker(); };
    sets.appendChild(b);
  }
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
  document.getElementById('btnMakeTheme').addEventListener('click', () => {
    document.getElementById('settingsModal').classList.add('hidden');
    document.getElementById('themeMaker').classList.remove('hidden');
    document.querySelector('#themeMaker iframe').src = 'theme-maker.html';
  });
});
