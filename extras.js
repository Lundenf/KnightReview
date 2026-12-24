
const DAY = 864e5;
['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6','e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5','e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7','e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5','d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7','d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4','d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O','d4 d5 Bf4 Nf6 e3 c5 c3 Nc6'].forEach(line => {
  let key = '', name = 'Opening';
  line.split(' ').forEach(san => { key = (key + ' ' + san).trim(); name = OPENING_BOOK[key] || (OPENING_BOOK[key] = name); });
});
function phaseCounts() {
  const me = (localStorage.getItem('kr_last_user') || '').toLowerCase();
  const mine = state.gameMeta.white.toLowerCase() === me ? 'w' : state.gameMeta.black.toLowerCase() === me ? 'b' : null;
  const out = { opening: 0, middlegame: 0, endgame: 0 };
  state.analysis.forEach((a, i) => {
    if (!a || !['mistake', 'miss', 'blunder'].includes(a.classification) || (mine && state.moves[i].color !== mine)) return;
    const pieces = state.fens[i].split(' ')[0].replace(/[^qrbn]/gi, '').length;
    out[pieces <= 6 ? 'endgame' : i < 20 ? 'opening' : 'middlegame']++;
  });
  return out;
}
function openVault(v) {
  const c = new Chess(v.fenBefore);
  const mv = c.move(v.playedSan);
  if (!mv) return showToast('Could not open that position.');
  state.analysisToken++; state.isAnalyzing = false;
  document.getElementById('analysisBanner').classList.add('hidden');
  Object.assign(state, { moves: [mv], fens: [v.fenBefore, c.fen()], currentPly: 1, spent: [], pgn: '', playReviewMode: false, flipped: mv.color === 'b', drillId: v.id,
    analysis: [{ evalBefore: v.evalBefore, evalAfter: v.evalBefore, bestMove: v.bestMove, classification: v.classification, comment: 'Find a stronger move.' }] });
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
function listGames(text) {
  const box = document.getElementById('extraGames');
  box.innerHTML = '';
  text.trim().split(/\r?\n\s*\n(?=\[Event )/).filter(Boolean).forEach(pgn => {
    const tag = k => (pgn.match(new RegExp(`\\[${k} "([^"]*)"`)) || [])[1] || '?';
    const b = document.createElement('button');
    b.className = 'move-cell text-left';
    b.textContent = `${tag('White')} vs ${tag('Black')} (${tag('Result')})`;
    b.onclick = () => loadGameFromPgn(pgn);
    box.appendChild(b);
  });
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
  const tactics = {};
  loadJsonLS(LS_GAMES_KEY, []).forEach(g => { for (const k in g.tactics || {}) tactics[k] = (tactics[k] || 0) + g.tactics[k]; });
  document.getElementById('extraStats').textContent = `Mistake types: ${Object.entries(tactics).map(x => x.join(' ')).join(', ') || 'no data yet'}\n` + `Due for review: ${due}\nMistakes by phase: ${Object.entries(total).map(x => x.join(' ')).join(', ') || 'no data yet'}\n` +
    worst.map(([name, [n, games]]) => `${name}: ${(n / games).toFixed(1)} per game`).join('\n');
}
window.addEventListener('load', () => {
  const btn = 'class="move-cell" type="button"';
  document.getElementById('tab-review').insertAdjacentHTML('beforeend', `<button ${btn} id="xPlay">Play this position vs engine</button>`);
  document.getElementById('tab-import').insertAdjacentHTML('beforeend', `<div class="flex flex-col gap-2 text-xs text-white p-2">
    <label>Open PGN file <input type="file" id="xFile" accept=".pgn,.txt"></label>
    <input id="xUser" placeholder="Lichess username" class="bg-[#262421] rounded p-2"><button ${btn} id="xLichess">Get Lichess games</button>
    <div id="extraGames" class="flex flex-col gap-1"></div>
    <div id="extraStats" class="whitespace-pre-line"></div><button ${btn} id="xDue">Review next due mistake</button>
    <button ${btn} id="xBackup">Download backup</button><label>Restore backup <input type="file" id="xRestore" accept=".json"></label></div>`);
  const on = (id, ev, fn) => document.getElementById(id).addEventListener(ev, fn);
  on('xPlay', 'click', () => {
    if (state.retryMode || state.playReviewMode) return showToast('Exit practice first.');
    const turn = new Chess(getCurrentExploreFen()).turn();
    state.vsEngine = turn === 'w' ? 'b' : 'w';
    showToast('Your move. The engine will reply.');
  });
  on('xFile', 'change', async e => e.target.files[0] && listGames(await e.target.files[0].text()));
  on('xLichess', 'click', async () => {
    try {
      const r = await fetch(`https://lichess.org/api/games/user/${encodeURIComponent(document.getElementById('xUser').value.trim())}?max=20&clocks=true`);
      if (!r.ok) throw 0;
      listGames(await r.text());
    } catch (_) { showToast('Could not get Lichess games.'); }
  });
  on('xDue', 'click', () => {
    const v = loadJsonLS(LS_VAULT_KEY, []).filter(x => (x.due || 0) <= Date.now()).sort((a, b) => (a.due || 0) - (b.due || 0))[0];
    v ? openVault(v) : showToast('Nothing due.');
  });
  const keys = [LS_GAMES_KEY, LS_VAULT_KEY, LS_SETTINGS_KEY];
  on('xBackup', 'click', () => {
    const payload = Object.fromEntries(keys.map(k => [k, loadJsonLS(k, null)]));
    try { payload.kr_theme = localStorage.getItem('kr_theme'); } catch (_) {}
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
      if (data.kr_theme === 'retro' || data.kr_theme === 'classic') {
        try { localStorage.setItem('kr_theme', data.kr_theme); } catch (_) {}
      }
      location.reload();
    } catch (_) { showToast('That backup could not be read.'); }
  });
  document.querySelectorAll('[data-tab="import"],[data-rail-tab="import"],#btnOpenImportTop,#btnOpenImportRail').forEach(b => b.addEventListener('click', renderStats));
  renderStats();

  // Keep Stockfish depth slider, label, and runtime value in sync on initial load
  const dSlider = document.getElementById('sfDepthSlider');
  const dVal = document.getElementById('sfDepthValue');
  if (dSlider && dVal) {
    const savedDepth = state && state.settings && parseInt(state.settings.sfDepth, 10);
    const depth = savedDepth || parseInt(dSlider.value, 10) || 16;
    dSlider.value = String(depth);
    dVal.textContent = `d${depth}`;
    window.KR_SF_DEPTH = depth;
  }

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
});

function tacticCounts() {
  const out = {};
  const me = (localStorage.getItem('kr_last_user') || '').toLowerCase();
  const mine = state.gameMeta.white.toLowerCase() === me ? 'w' : state.gameMeta.black.toLowerCase() === me ? 'b' : null;
  state.analysis.forEach((a, i) => {
    if (!a || !['mistake', 'miss', 'blunder'].includes(a.classification) || (mine && state.moves[i].color !== mine)) return;
    const sign = state.moves[i].color === 'w' ? 1 : -1;
    const best = (a.bestMove && a.bestMove.san) || '', reply = (a.afterLine && a.afterLine[0] && a.afterLine[0].san) || '';
    const kind = a.evalAfter * sign <= -90000 ? 'allowed mate' : a.evalBefore * sign >= 90000 ? 'missed mate'
      : reply.includes('x') ? 'allowed a capture' : best.includes('x') ? 'missed a capture' : best.includes('+') ? 'missed a check' : 'positional';
    out[kind] = (out[kind] || 0) + 1;
  });
  return out;
}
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
  const panel = document.getElementById('settingsModal').firstElementChild;
  panel.insertAdjacentHTML('beforeend', '<div id="xVersion" class="text-[11px] text-center opacity-70 p-2"></div>');
  document.getElementById('btnOpenSettings').addEventListener('click', show);
  const inline = document.getElementById('btnOpenSettingsInline');
  if (inline) inline.addEventListener('click', show);
  function show() {
    document.getElementById('xVersion').textContent = `Version ${APP_VERSION} · Engine: ${window.KR_ENGINE || 'not loaded yet'} · Openings: ${openingCount}`;
  }
});

window.addEventListener('load', () => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'move-cell w-full';
  const label = () => b.textContent = document.documentElement.classList.contains('retro') ? 'Theme: Retro amber' : 'Theme: Classic';
  b.onclick = () => {
    const on = document.documentElement.classList.toggle('retro');
    document.documentElement.classList.toggle('themed', on);
    try { localStorage.setItem('kr_theme', on ? 'retro' : 'classic'); } catch (_) {}
    label();
  };
  label();
  const panel = document.getElementById('settingsModal').firstElementChild;
  const ver = document.getElementById('xVersion');
  if (ver && ver.parentElement === panel) panel.insertBefore(b, ver);
  else panel.appendChild(b);
});

// Original wireframe pieces for the retro theme: outline path, then inner facet lines
const WIRE_SHAPES = {
  p: ['M22.5 8L28 11.5V17.5L22.5 21L17 17.5V11.5ZM19 21H26L31 35H14Z', 'M22.5 8V21M17 11.5L28 17.5M19 21L22.5 35L26 21M17 28H28'],
  r: ['M12 9H17V12H20V9H25V12H28V9H33V17L29 20L31 35H14L16 20L12 17Z', 'M12 17H33M16 20H29M16 20L31 35M29 20L14 35'],
  n: ['M14 35L17 27L22 21L14 25L9 22L11 17L19 10L20 4L25 9L31 13L34 21V35Z', 'M19 10L22 21L31 13M22 21L34 35M22 21L34 21M17 27L34 35M16 16L18 17'],
  b: ['M22.5 2L25 4.5L22.5 7L20 4.5ZM22.5 7L30 17L27 25L31 35H14L18 25L15 17Z', 'M26 12L20 20M15 17L27 25M18 25H27M18 25L31 35M22.5 25L14 35'],
  q: ['M14 35L7 11L17 21L18 6L22.5 19L27 6L28 21L38 11L31 35Z', 'M14 28H31M17 21L22.5 35L28 21M7 11L14 28M38 11L31 28M22.5 19V35'],
  k: ['M22.5 2V13M18 6H27M14 35L8 19L16 13L22.5 17L29 13L37 19L31 35Z', 'M8 19L22.5 23L37 19M22.5 17V35M14 28H31M22.5 23L14 35M22.5 23L31 35']
};
const CLASSIC_PIECES = { ...PIECE_SVGS };

// Captured pieces: Option B solid silhouettes in Retro, Classic pieces in Classic
window.capturedIcon = function capturedIcon(code) {
  const color = code[0];
  if (document.documentElement.classList.contains('retro') && WIRE_SHAPES[code[1]]) {
    const fill = color === 'w' ? '#ffc266' : '#5dff92';
    return `<svg viewBox="0 0 45 45" class="cap-icon cap-${color} cap-solid" fill="${fill}" stroke="${fill}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="${WIRE_SHAPES[code[1]][0]}M10 39H35L32 35H13Z"/></svg>`;
  }
  const base = CLASSIC_PIECES[code] || PIECE_SVGS[code];
  return base.replace('class="piece-svg"', `class="cap-icon cap-${color}"`);
};

function usePieces() {
  const wire = document.documentElement.classList.contains('retro');
  for (const color of 'wb') {
    for (const [type, [outline, facets]] of Object.entries(WIRE_SHAPES)) {
      PIECE_SVGS[color + type] = wire
        ? `<svg viewBox="0 0 45 45" class="piece-svg wire wire-${color}" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${outline}M10 39H35L32 35H13Z" stroke-width="1.7" style="fill:#0a0501;fill-opacity:.8"/><path d="${facets}" stroke-width=".8" opacity=".8"/></svg>`
        : CLASSIC_PIECES[color + type];
    }
  }
  renderBoard();
  if (typeof renderPlayerBars === 'function') renderPlayerBars();
}
window.addEventListener('load', () => {
  usePieces();
  new MutationObserver(usePieces).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
});
