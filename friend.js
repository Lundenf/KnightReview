// =========================================================================
// PLAY A FRIEND: the screen for a game between two people. For two devices, friend-online.js adds state.friend.online.
// The game itself is in friend-game.js. While one is played, state.friend holds it, and state.moves and state.fens
// follow it, so the board, the names and the move list draw it like any other game. The engine stays out of it.
// =========================================================================
const LS_FRIEND_KEY = 'kr_friend_game_v1';        // the game in progress
const LS_FRIEND_SETUP_KEY = 'kr_friend_setup_v1'; // names and choices for the next one
const TURN_DELAY = 650;                           // long enough to see your own move before the board turns

const friendSetup = () => ({ me: '', them: '', side: 'w', time: '', turn: true, where: 'here', ...loadJsonLS(LS_FRIEND_SETUP_KEY, {}) });
const friendName = side => state.friend.game[side === 'w' ? 'white' : 'black'];
const friendNow = () => state.currentPly === state.friend.game.moves.length; // looking at the latest position?
const friendIsLive = () => !state.friend.game.result && friendNow() && friendMayMove();
const friendMayMove = () => { const { online, game } = state.friend; return !online || (!!online.seat && !online.elsewhere && !online.quit && game.turn === game.me); };
const playerName = text => [...clean(text).replace(/[\p{C}\p{Zl}\p{Zp}[\]{}();\\]/gu, '').trim()].slice(0, 16).join('');

// ---- Starting, continuing and leaving ----
function newFriendGame(setup) {
  const [base, inc] = setup.time.split('+').map(Number);
  const me = setup.side === 'r' ? (Math.random() < .5 ? 'w' : 'b') : setup.side;
  if (setup.where === 'away') return hostOnlineGame(me, playerName(setup.me));
  const name = side => playerName(side === me ? setup.me : setup.them) || (side === 'w' ? 'White' : 'Black');
  openFriendGame(new FriendGame({ white: name('w'), black: name('b'), time: base ? { base, inc } : null, me }), setup.turn);
}

function openFriendGame(game, turnBoard, online = null) {
  if (state.friend?.online && state.friend.online !== online) sayGoodbye(state.friend.online); // this one takes its place
  if (state.friend) leaveFriendGame();
  leaveParkedGame(online);
  stopAutoPlay();
  restoreArrow();
  state.analysisToken++; // stops a review that is still running
  document.getElementById('analysisBanner').classList.add('hidden');
  Object.assign(state, {
    friend: { game, turnBoard, online, ask: null, turnTimer: null, ticker: setInterval(tickFriendGame, 200) },
    isAnalyzing: false, retryMode: false, playReviewMode: false, playReviewDone: false, drillId: null, vaultSeen: null,
    whiteAccuracy: null, blackAccuracy: null, spent: null, pgn: '',
    flipped: (turnBoard ? game.turn : game.me) === 'b',
    gameMeta: { white: game.white, black: game.black, whiteRating: '', blackRating: '', result: '*', mySide: game.me || '',
      timeClass: game.time ? `${game.time.base / 60}+${game.time.inc}` : 'No clock', opening: 'Starting Position' }
  });
  clearRetry();
  document.documentElement.classList.add('playing');
  document.getElementById('btnShowDetails').textContent = 'Moves';
  setListView('moves');
  showFriendPosition();
  setTab('review');
  if (online) connectOnline(online);
}

// The game stays saved unless it is over, so it can be continued from Games
function leaveFriendGame() {
  const { game, ticker, turnTimer, online } = state.friend;
  if (online?.parked) parkGame(online);
  else if (online) disconnectOnline(online);
  clearInterval(ticker);
  clearTimeout(turnTimer);
  hideGameOver();
  game.pause();
  saveFriendGame();
  state.friend = null;
  closePromotionPicker();
  keepScreenOn(false);
  document.documentElement.classList.remove('playing', 'live');
  document.getElementById('btnShowDetails').textContent = 'Moves and graph';
  ['top', 'bottom'].forEach(pos => {
    document.getElementById(pos + 'PlayerBar').classList.remove('to-move');
    document.getElementById(pos + 'AccuracyBadge').classList.remove('clock', 'running', 'low');
  });
  renderFriendCard();
}

// keep: it can still be continued from Games
function closeFriendGame(keep = false) {
  if (state.friend.online && !keep) sayGoodbye(state.friend.online);
  leaveFriendGame();
  Object.assign(state, { moves: [], fens: [new Chess().fen()], analysis: [], currentPly: 0, flipped: false, pgn: '',
    gameMeta: { white: 'White', whiteRating: '', black: 'Black', blackRating: '', result: '*', timeClass: '', opening: 'Starting Position' } });
  resetExploreState();
  renderAll();
}

function saveFriendGame() {
  const { game, turnBoard, online } = state.friend;
  if (online?.elsewhere) return; // the other tab has the latest
  // A finished game on two devices is kept until the friend knows the result
  const keep = online ? !online.discard && !(game.result && online.delivered) : game.moves.length && !game.result;
  if (keep) saveJsonLS(LS_FRIEND_KEY, { game, turnBoard, online: online && savedOnline(online) });
  else try { localStorage.removeItem(LS_FRIEND_KEY); } catch (_) {}
}
function savedFriendGame() {
  const saved = loadJsonLS(LS_FRIEND_KEY, null), game = saved && FriendGame.from(saved.game);
  return game && (!game.result || saved.online) ? { game, turnBoard: !!saved.turnBoard, online: saved.online || null } : null;
}

// ---- Playing ----
// Puts the game's latest position on the board
function showFriendPosition() {
  const { game } = state.friend;
  closePromotionPicker();
  clearDragGhosts();
  Object.assign(state, { moves: [...game.moves], fens: [...game.fens], analysis: new Array(game.moves.length).fill(null), currentPly: game.moves.length });
  let opening = 'Starting Position', line = '';
  for (const m of game.moves.slice(0, 20)) { line = `${line} ${m.san}`.trim(); opening = OPENING_BOOK[line] || opening; }
  state.gameMeta.opening = opening;
  state.gameMeta.result = game.score();
  resetExploreState();
  keepScreenOn(friendNeedsScreen());
  saveFriendGame();
  renderAll();
}

// Called before a tap on the board does anything
function friendCanMove() {
  const { game } = state.friend;
  if (game.result) return false;
  if (!friendNow()) {
    goToPly(game.moves.length);
    showToast('Back to the current position.');
    return false;
  }
  if (!friendMayMove()) return false;
  if (game.paused) resumeFriendGame();
  return true;
}

function playFriendMove(input) {
  const { game } = state.friend, move = game.play(input);
  state.friend.ask = null;
  if (!move) return game.result ? friendGameOver() : renderBoard();
  if (state.friend.online) onlineMoved();
  if (/[+#]/.test(move.san)) playSound('check');
  else playSound(move.captured ? 'capture' : 'move');
  showFriendPosition();
  if (game.result) friendGameOver();
  else turnToPlayer(TURN_DELAY);
}

// Turns the board to the player whose move it is, but never under a finger that is already dragging or choosing a piece
function turnToPlayer(delay) {
  const friend = state.friend;
  clearTimeout(friend.turnTimer);
  if (!friend.turnBoard) return;
  friend.turnTimer = setTimeout(() => {
    if (friend !== state.friend || friend.game.result) return;
    if (dragState || !document.getElementById('promoOverlay').classList.contains('hidden')) return turnToPlayer(TURN_DELAY);
    if (state.flipped !== (friend.game.turn === 'b')) flipBoard();
  }, delay);
}

function undoFriendMove() {
  const { game } = state.friend;
  if (!game.undo()) return game.result && friendGameOver();
  showFriendPosition();
  turnToPlayer(0);
}

function resumeFriendGame() {
  state.friend.game.resume();
  keepScreenOn(true);
  renderPlayerBars();
  renderCoachPanel();
}
function pauseFriendGame() {
  const { game } = state.friend;
  if (game.since === null) return;
  game.pause();
  if (game.result) return friendGameOver();
  keepScreenOn(false);
  saveFriendGame();
  renderPlayerBars();
  renderCoachPanel();
}
// On phones the other tabs cover the board
function pauseIfBoardHidden() {
  if (!document.getElementById('chessBoard').offsetWidth) pauseFriendGame();
}

function tickFriendGame() {
  const { game } = state.friend;
  if (game.since === null) return;
  if (game.tick()) friendGameOver();
  else renderFriendClocks();
}

function friendGameOver() {
  const { game, turnTimer } = state.friend;
  clearTimeout(turnTimer);
  showFriendPosition();
  playSound(state.friend.online && otherSide(game.me) === game.result.winner ? 'error' : 'brilliant');
  state.pgn = game.pgn();
  if (game.moves.length) saveCurrentGameToLibrary();
  document.getElementById('main').scrollTop = 0;
  showGameOver(['resignation', 'agreement', 'left'].includes(game.result.reason) ? 250 : 1100);
}

// The screen stays on while a clock runs, and during a game on two devices, because locking a phone cuts the connection
const friendNeedsScreen = () => !!state.friend && (state.friend.game.since !== null || (!!state.friend.online && !state.friend.game.result));
let screenLock = null, screenAsked = false;
async function keepScreenOn(on) {
  if (!on) { screenLock?.release().catch(() => {}); screenLock = null; return; }
  if (screenAsked || (screenLock && !screenLock.released)) return;
  screenAsked = true;
  try {
    const lock = await navigator.wakeLock?.request('screen');
    if (friendNeedsScreen()) screenLock = lock;
    else lock?.release();
  } catch (_) {}
  screenAsked = false;
}

// ---- Drawing ----
// 9:59, and tenths in the last ten seconds
function clockText(ms) {
  if (ms > 0 && ms < 10000) return `0:0${(Math.floor(ms / 100) / 10).toFixed(1)}`;
  const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0');
  return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
function renderFriendClocks() {
  const { game } = state.friend;
  document.documentElement.classList.toggle('live', friendNow());
  ['top', 'bottom'].forEach(pos => {
    const side = (pos === 'top') === state.flipped ? 'w' : 'b', turn = !game.result && game.turn === side;
    const badge = document.getElementById(pos + 'AccuracyBadge'), left = game.timeLeft(side);
    document.getElementById(pos + 'PlayerBar').classList.toggle('to-move', turn);
    badge.textContent = game.time ? clockText(left) : '';
    badge.classList.toggle('clock', !!game.time);
    badge.classList.toggle('running', turn && game.since !== null);
    badge.classList.toggle('low', turn && game.since !== null && left < 20000);
  });
}

function friendResultText({ winner, reason }) {
  const n = Math.ceil(state.friend.game.moves.length / 2), after = `after ${n} move${n === 1 ? '' : 's'}`;
  if (winner) {
    const loser = friendName(winner === 'w' ? 'b' : 'w');
    return [{ checkmate: 'Checkmate!', time: 'Time is up', resignation: `${loser} resigned`, left: `${loser} left` }[reason], `${friendName(winner)} wins${n ? ` ${after}` : ''}.`];
  }
  return ['Draw', {
    stalemate: `Stalemate: ${friendName(state.friend.game.turn)} has no legal move.`,
    material: 'Neither side has enough pieces left to checkmate.',
    repetition: 'The same position came up three times.',
    fifty: 'Fifty moves each without a capture or a pawn move.',
    time: 'Time is up, but the other side has too little left to checkmate.',
    agreement: `You agreed to a draw${n ? ` ${after}` : ''}.`
  }[reason]];
}

// The coach's box during a game: whose turn it is, and what they can do
function renderFriendPanel() {
  const friend = state.friend, { game } = friend, name = friendName(game.turn), last = game.moves[game.moves.length - 1];
  let headline = `${name} to move`, text, buttons;
  const keep = ['Keep playing', () => { friend.ask = null; renderCoachPanel(); }];
  const ask = what => () => { friend.ask = what; renderCoachPanel(); };
  if (friend.online) {
    [headline, text, buttons] = onlinePanel(friend, keep, ask);
  } else if (game.result) {
    [headline, text] = friendResultText(game.result);
    buttons = [...friendOverButtons(friend), ['Close', () => closeFriendGame()]];
  } else if (friend.ask === 'resign') {
    headline = `${name} resigns?`;
    text = `${friendName(game.turn === 'w' ? 'b' : 'w')} wins the game.`;
    buttons = [['Resign', () => { game.resign(); friendGameOver(); }, true], keep];
  } else if (friend.ask === 'draw') {
    headline = 'Agree to a draw?';
    text = 'Both players have to agree.';
    buttons = [['Draw', () => { game.agreeDraw(); friendGameOver(); }, true], keep];
  } else if (!last) {
    text = game.time ? 'The clock starts after the first move.' : 'Tap or drag a piece to start.';
    buttons = [['Cancel game', () => closeFriendGame()]];
  } else {
    text = `${friendName(last.color)} played ${last.san}.${game.check ? ' Check!' : ''}`;
    buttons = [['Undo', undoFriendMove], ['Draw', ask('draw')], ['Resign', ask('resign')]];
    if (game.paused) { text = 'Paused. Tap Resume or move a piece.'; buttons.unshift(['Resume', resumeFriendGame, true]); }
    else if (game.time) buttons.unshift(['Pause', pauseFriendGame]);
  }
  document.getElementById('coachHeadline').textContent = headline;
  document.getElementById('coachText').textContent = text;
  friendButtons(document.getElementById('friendActions'), buttons);
  document.getElementById('coachActionRow').classList.add('hidden'); // the review's buttons take up room here
  renderGameOver();
  updatePlayReviewCard();
}
// buttons: [label, what it does, is it the main one?]
function friendButtons(row, buttons) {
  row.innerHTML = '';
  for (const [label, run, primary] of buttons) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn' + (primary ? ' primary' : '');
    b.textContent = label;
    b.addEventListener('click', run);
    row.append(b);
  }
}

// Same players and time, other colors
function rematch() {
  const { game, turnBoard } = state.friend;
  const flip = { w: 'b', b: 'w' };
  openFriendGame(new FriendGame({ white: game.black === 'Black' ? 'White' : game.black, black: game.white === 'White' ? 'Black' : game.white, time: game.time, me: flip[game.me] || null }), turnBoard);
}

// ---- Games tab and setup ----
const friendTitle = ({ game, online }) => online && !online.seat ? 'Waiting for your friend to join' : `${game.white} vs ${game.black}, move ${Math.floor(game.moves.length / 2) + 1}`;
function renderFriendCard() {
  const saved = savedFriendGame(), asked = parkedGame?.online.wants, go = document.getElementById('btnFriendContinue');
  document.getElementById('friendInfo').textContent = asked ? `${parkedGame.online.them || 'Your friend'} wants a rematch` : saved ? friendTitle(saved) : 'On this device or on two';
  go.textContent = asked ? 'Play' : 'Continue';
  go.classList.toggle('hidden', !saved && !asked);
  document.getElementById('btnFriendNew').classList.toggle('primary', !saved && !asked);
}

window.addEventListener('load', () => {
  const $ = id => document.getElementById(id), dialog = $('friendSetup');
  let setup, joining = null; // joining: the code from a link
  const show = () => {
    $('friendMe').value = setup.me;
    $('friendThem').value = setup.them;
    $('friendTurn').checked = setup.turn;
    dialog.dataset.mode = joining ? 'join' : setup.where;
    dialog.querySelector('h1').textContent = joining ? 'Join a game' : 'Play a friend';
    $('btnFriendStart').textContent = joining ? 'Join game' : setup.where === 'away' ? 'Invite a friend' : 'Start game';
    $('friendSafari').textContent = joining ? homeScreenHint(joining) : '';
    for (const [id, key] of [['friendWhere', 'where'], ['friendSide', 'side'], ['friendTime', 'time']]) {
      for (const b of $(id).children) {
        b.classList.toggle('active', b.dataset.value === setup[key]);
        b.setAttribute('aria-pressed', b.dataset.value === setup[key]);
        b.onclick = () => { read(); setup[key] = b.dataset.value; show(); };
      }
    }
  };
  const read = () => Object.assign(setup, { me: clean($('friendMe').value).trim(), them: clean($('friendThem').value).trim(), turn: $('friendTurn').checked });
  const open = code => {
    joining = code;
    if (state.friend) pauseFriendGame();
    setup = friendSetup();
    show();
    const saved = savedFriendGame();
    $('friendReplaces').textContent = saved ? saved.online && !saved.online.seat ? 'This cancels your last invite.' : `This replaces your unfinished game, ${saved.game.white} vs ${saved.game.black}.` : '';
    dialog.classList.remove('hidden');
  };
  const close = () => dialog.classList.add('hidden');
  $('btnFriendNew').addEventListener('click', () => open(null));
  $('btnFriendMenu').addEventListener('click', () => open(null));
  $('btnFriendCancel').addEventListener('click', close);
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
  const start = code => {
    read();
    saveJsonLS(LS_FRIEND_SETUP_KEY, setup);
    close();
    if (code) joinOnlineGame(code, playerName(setup.me));
    else newFriendGame(setup);
  };
  $('btnFriendStart').addEventListener('click', () => start(joining));
  $('friendJoin').addEventListener('submit', e => {
    e.preventDefault();
    const code = readGameCode($('friendCode').value);
    if (code) start(code);
    else showToast('That code doesn\'t look right. It has 4 letters and numbers.');
  });
  $('btnFriendContinue').addEventListener('click', () => {
    if (parkedGame?.online.wants) return playParkedRematch();
    if (state.friend) return setTab('review');
    const saved = savedFriendGame();
    if (saved) openFriendGame(saved.game, saved.turnBoard, saved.online);
  });

  // The app went to the background, or is about to close
  document.addEventListener('visibilitychange', () => { if (document.hidden && state.friend) pauseFriendGame(); });
  window.addEventListener('pagehide', () => { if (state.friend) pauseFriendGame(); });

  // Pick up an unfinished game where it was
  const saved = savedFriendGame();
  if (saved) openFriendGame(saved.game, saved.turnBoard, saved.online);
  renderFriendCard();

  // Opened from a friend's link
  const followLink = () => {
    const code = /^#play=/.test(location.hash) && readGameCode(location.hash.slice(6));
    if (!code) return;
    history.replaceState(null, '', location.pathname + location.search);
    if (state.friend?.online?.code !== code) open(code);
  };
  window.addEventListener('hashchange', followLink);
  followLink();
});
