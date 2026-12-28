// =========================================================================
// PLAY A FRIEND ON TWO DEVICES: inviting, joining, and keeping both boards the same.
// The connection is in friend-link.js and the screen in friend.js. state.friend.online holds:
//   code, id (this device), host, seat (the friend's device, once they joined), name, them,
//   n (which game this is: rematches count up, and 0 means joined but not started)
//   offer, theirOffer (a draw offer, as the number of moves when it was made), declined, delivered, link, status, gone (away longer than AWAY_LIMIT)
//
// There is one kind of message: everything one side knows about the game. It is sent after each change and each time
// the devices connect, so a lost message or a phone that was away never matters: the next one brings everything.
// =========================================================================
const AWAY_LIMIT = 120000; // a friend who is away this long, on their own turn, can be given up on
const ONLINE_VERSION = 1; // raise it when devices with the old and the new messages can't play each other
const otherSide = side => side === 'w' ? 'b' : 'w';
const readGameCode = text => {
  const c = String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[2-9A-HJKMNP-Z]{8}$/.test(c) ? `${c.slice(0, 4)}-${c.slice(4)}` : null;
};
const savedOnline = ({ code, id, host, seat, name, them, n, delivered }) => ({ code, id, host, seat, name, them, n, delivered });

// ---- Starting ----
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
function newOnline(fields) { return { id: randomId(), seat: null, them: '', ...fields }; }
function onlineGame(online, me) {
  const mine = online.name || (me === 'b' ? 'Black' : 'White'), theirs = online.them || 'Friend';
  return new FriendGame({ white: me === 'b' ? theirs : mine, black: me === 'b' ? mine : theirs, me });
}
async function hostOnlineGame(me, name) {
  if (!await loadOnlineScripts()) return;
  const online = newOnline({ code: FriendLink.newCode(), host: true, name, n: 1 });
  openFriendGame(onlineGame(online, me), false, online);
  showInvite();
}
async function joinOnlineGame(code, name) {
  if (!await loadOnlineScripts()) return;
  const online = newOnline({ code, host: false, name, n: 0 });
  openFriendGame(onlineGame(online, null), false, online);
}
// The next game with the same friend, over the same connection
function nextOnlineGame(n, me) {
  const online = state.friend.online;
  state.friend.online = null; // so that leaving the old game doesn't disconnect
  Object.assign(online, { n, offer: null, theirOffer: null, declined: null, delivered: false });
  openFriendGame(onlineGame(online, me), false, online);
}

// Only needed for this, so they are loaded when a game starts
let onlineScripts = null;
function loadOnlineScripts() {
  const load = src => new Promise((done, fail) => {
    const el = document.createElement('script');
    Object.assign(el, { src, onload: done, onerror: fail });
    document.head.append(el);
  });
  onlineScripts ??= Promise.all(['trystero-0.27.0.js', 'qrcode.js', `friend-link.js?v=${APP_VERSION}`].map(load)).then(() => true, () => {
    onlineScripts = null;
    showToast('Could not load online play. Check your connection.');
    return false;
  });
  return onlineScripts;
}

// ---- The connection ----
async function connectOnline(online) {
  if (online.link || !await loadOnlineScripts() || state.friend?.online !== online || online.link) return;
  online.link = new FriendLink(online.code, {
    onStatus: status => {
      online.status = status;
      if (state.friend?.online !== online) return;
      if (status === 'connected') sendOnline();
      watchAway(online);
      renderCoachPanel();
      renderInvite();
    },
    onMessage: data => { if (state.friend?.online === online) receiveOnline(data); }
  });
}
// Times how long the friend has been away. restart: this device was away itself, so count again from now
function watchAway(online, restart = false) {
  if (restart || online.status === 'connected') { clearTimeout(online.awayTimer); online.awayTimer = null; online.gone = false; }
  if (online.status === 'connected' || online.awayTimer) return;
  online.awayTimer = setTimeout(() => {
    if (state.friend?.online !== online || document.hidden || !navigator.onLine) return;
    online.gone = true;
    renderCoachPanel();
  }, AWAY_LIMIT);
}
function disconnectOnline(online) {
  clearTimeout(online.awayTimer);
  online.awayTimer = null;
  online.link?.close();
  online.link = null;
  hideInvite();
}

function sendOnline() {
  const { game, online } = state.friend, { id, name, n, offer, declined } = online;
  const result = game.result;
  online.link?.send({
    v: ONLINE_VERSION, id, name, n, side: game.me, offer: offer ?? null, declined: declined ?? null, over: !!result,
    end: result && ['resignation', 'agreement', 'left'].includes(result.reason) ? { reason: result.reason, winner: result.winner } : null,
    moves: game.moves.map(({ from, to, promotion }) => ({ from, to, promotion }))
  });
}

// Takes over what the friend's device knows and we don't. Every move goes through the chess rules.
function receiveOnline(data) {
  const { game, online } = state.friend;
  if (data?.full) { online.full = true; online.link.close(); return renderCoachPanel(); }
  if (!data || data.v !== ONLINE_VERSION) { online.outdated = true; return renderCoachPanel(); }
  if (typeof data.id !== 'string' || !Number.isInteger(data.n) || !Array.isArray(data.moves)) return;
  if (online.host && online.n === 1 && !game.moves.length && online.seat !== data.id) online.seat = null; // until the first move, a friend can switch devices
  if (online.seat && online.seat !== data.id) { // a third device with the same link
    if (online.host) { online.link.send({ full: true }); online.link.refuse(); }
    return;
  }
  if (!online.host && data.n === 0) return; // someone else who is waiting for the host
  online.outdated = false;

  const joined = !online.seat;
  online.seat = data.id;
  const them = playerName(data.name);
  if (them !== online.them || joined) {
    online.them = them;
    if (game.me) {
      const key = game.me === 'w' ? 'black' : 'white';
      game[key] = state.gameMeta[key] = them || 'Friend';
    }
  }

  if (data.n > online.n) {
    // A new game starts only after the last one is over on this device too
    if ((online.n && !game.result) || !['w', 'b'].includes(data.side)) return;
    nextOnlineGame(data.n, otherSide(data.side));
    if (data.n > 1 && !joined) showToast(`${friendName(data.side)} started a rematch.`);
    playSound('move');
    return receiveOnline(data);
  }
  if (data.n < online.n) { // they just joined, or missed the start of a rematch
    if (joined) { playSound('move'); showToast(`${them || 'Your friend'} joined.`); hideInvite(); }
    showFriendPosition();
    return sendOnline();
  }

  const same = (a, b) => a && b && a.from === b.from && a.to === b.to && (a.promotion || '') === (b.promotion || '');
  const shared = Math.min(data.moves.length, game.moves.length);
  if (!data.moves.slice(0, shared).every((m, i) => same(m, game.moves[i]))) { online.broken = true; return renderCoachPanel(); }

  // We gave up on them, but they had moved, or accepted our draw, before the connection dropped. That counts, so play on from there
  if (game.result?.reason === 'left' && (data.moves.length > game.moves.length || (data.end?.reason === 'agreement' && online.offer === game.moves.length))) {
    saveJsonLS(LS_GAMES_KEY, loadJsonLS(LS_GAMES_KEY, []).filter(g => g.pgn !== state.pgn));
    renderSavedLibrary();
    game.reopen();
    online.delivered = false;
    hideGameOver();
    showToast(`${friendName(otherSide(game.me))} is back.`);
  }

  const before = game.moves.length, hadResult = !!game.result, theirs = otherSide(game.me);
  for (const m of data.moves.slice(before)) if (game.result || !game.play(m)) break;
  const moved = game.moves.length > before, level = data.moves.length === game.moves.length;
  if (moved) online.offer = online.theirOffer = null;

  // Someone resigned or agreed to a draw. A friend can't resign for us, agree to a draw we didn't offer,
  // or say that we left when it was their turn
  if (!game.result && data.end && data.moves.length <= game.moves.length) {
    if (data.end.reason === 'resignation' && data.end.winner === game.me) game.resign(theirs);
    else if (data.end.reason === 'agreement' && level && online.offer === game.moves.length) game.agreeDraw();
    else if (data.end.reason === 'left' && level && data.end.winner === theirs && game.turn === game.me) game.leave();
  }
  if (!game.result && level) {
    if (online.offer !== null && online.offer !== undefined && data.declined === online.offer) {
      online.offer = null;
      showToast(`${friendName(theirs)} wants to play on.`);
    }
    online.theirOffer = data.offer === game.moves.length && online.declined !== data.offer ? data.offer : null;
    if (online.theirOffer !== null && online.offer === online.theirOffer) game.agreeDraw(); // both offered
  }
  if (game.result && data.over) online.delivered = true;

  if (moved) {
    const last = game.moves[game.moves.length - 1];
    playSound(/[+#]/.test(last.san) ? 'check' : last.captured ? 'capture' : 'move');
  }
  const ended = game.result && !hadResult;
  if (ended) friendGameOver();
  else if (moved) { state.friend.ask = null; showFriendPosition(); }
  else { saveFriendGame(); renderPlayerBars(); renderCoachPanel(); }
  // Answer if we learned something, or if they are missing something
  if (moved || ended || joined || data.moves.length < game.moves.length || (game.result && !data.over)) sendOnline();
}

// Called after a move on this device
function onlineMoved() {
  const { online } = state.friend;
  online.offer = online.theirOffer = null;
  sendOnline();
}

// ---- Drawing ----
// Headline, text and buttons for the coach's box
function onlinePanel(friend, keep, ask) {
  const { game, online } = friend, them = online.them || 'Your friend', here = online.status === 'connected';
  const ply = game.moves.length, last = game.moves[ply - 1];
  const close = label => [label, closeFriendGame];
  const act = run => () => { run(); friend.ask = null; sendOnline(); renderCoachPanel(); };
  if (online.full) return ['This game is full', 'Two other devices are already playing it.', [close('Close')]];
  if (online.outdated) return ['Update needed', 'Close and reopen KnightReview on both devices.', [close('Close')]];
  if (online.broken) return ['The boards don\'t match', 'Please start a new game.', [close('Close')]];
  if (!online.seat) {
    const blocked = online.status === 'blocked' && 'Can\'t connect. One of you could try other Wi-Fi or cellular.';
    return online.host
      ? ['Waiting for your friend', blocked || 'The game starts when they open your link.', [['Show invite', showInvite, true], close('Cancel game')]]
      : ['Joining the game', blocked || 'Your friend needs to have it open too.', [close('Cancel')]];
  }
  if (game.result) {
    const [headline, text] = friendResultText(game.result), buttons = [...friendOverButtons(friend), close('Close')];
    return [headline, online.delivered || game.result.reason === 'left' ? text : `Keep this open until ${them} is back to see it.`, buttons];
  }
  if (friend.ask === 'resign') return ['Resign?', `${them} wins the game.`, [['Resign', () => { game.resign(game.me); friendGameOver(); sendOnline(); }, true], keep]];
  if (friend.ask === 'draw') return ['Offer a draw?', `${them} can accept or play on.`, [['Offer draw', act(() => { online.offer = ply; }), true], keep]];
  const gone = online.gone && !here && ply && game.turn !== game.me;
  if (friend.ask === 'left' && gone) return ['End the game?', `You win, because ${them} left.`, [['End game', () => { game.leave(); friendGameOver(); }, true], keep]];
  if (online.theirOffer === ply) return [`${them} offers a draw`, 'Accept, or play on.', [
    ['Accept', () => { game.agreeDraw(); friendGameOver(); sendOnline(); }, true],
    ['Play on', act(() => { online.declined = ply; online.theirOffer = null; })]]];

  const mine = game.turn === game.me;
  const text = gone ? `${them} has been away for a while. Wait, or end the game.` : !here ? (mine ? `${them} is away. You can still move.` : `${them} is away. The game waits.`)
    : online.offer === ply ? 'You offered a draw.'
    : last ? `${last.color === game.me ? 'You' : them} played ${last.san}.${game.check ? ' Check!' : ''}`
    : mine ? 'Tap or drag a piece to start.' : `${them} starts.`;
  const buttons = [['Resign', ask('resign')]];
  if (online.offer !== ply) buttons.unshift(['Draw', ask('draw')]);
  if (gone) buttons.unshift(['End game', ask('left')]);
  return [mine ? 'Your move' : `${them} to move`, text, ply ? buttons : [close('Cancel game')]];
}

// ---- The invite ----
const inviteLink = code => `${location.origin}${location.pathname}#play=${code}`;
function showInvite() {
  const { code } = state.friend.online, qr = qrcode(0, 'M');
  qr.addData(inviteLink(code));
  qr.make();
  document.getElementById('inviteQr').innerHTML = qr.createSvgTag({ scalable: true, margin: 0 });
  document.getElementById('inviteCode').textContent = code;
  document.getElementById('friendInvite').classList.remove('hidden');
  renderInvite();
}
function hideInvite() { document.getElementById('friendInvite').classList.add('hidden'); }
function renderInvite() {
  const status = state.friend?.online?.status;
  document.getElementById('inviteStatus').textContent = status === 'blocked'
    ? 'Your friend is trying to join, but a network is blocking it. One of you could try other Wi-Fi or cellular.'
    : status === 'connected' ? 'Connecting...' : 'Waiting for your friend...';
}

// A link opens in Safari, even if the app is on the Home Screen, and the two don't share saved games
function homeScreenHint(code) {
  const iPhone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return iPhone && !document.documentElement.classList.contains('installed')
    ? `Is KnightReview on your Home Screen? To keep this game there, open it, tap Play a friend, and enter ${code}.` : '';
}

window.addEventListener('load', () => {
  document.getElementById('btnInviteClose').addEventListener('click', hideInvite);
  document.getElementById('friendInvite').addEventListener('click', e => { if (e.target.id === 'friendInvite') hideInvite(); });
  document.getElementById('btnInviteShare').addEventListener('click', async () => {
    const url = inviteLink(state.friend.online.code);
    try {
      if (navigator.share) return await navigator.share({ title: 'Play chess with me', url });
      await navigator.clipboard.writeText(url);
      showToast('Link copied.');
    } catch (e) { if (e.name !== 'AbortError') showToast('Could not share. Send the code instead.'); }
  });
  // iOS drops the screen lock when the app is left
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state.friend?.online) keepScreenOn(friendNeedsScreen()); });
  // Our own time away doesn't count as theirs
  const backAgain = () => { if (!document.hidden && state.friend?.online) { watchAway(state.friend.online, true); renderCoachPanel(); } };
  document.addEventListener('visibilitychange', backAgain);
  window.addEventListener('online', backAgain);
});
