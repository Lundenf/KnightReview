// =========================================================================
// PLAY A FRIEND ON TWO DEVICES: inviting, joining, and keeping both boards the same.
// The connection is in friend-link.js and the screen in friend.js. state.friend.online holds:
//   code, id (this device), host, seat (the friend's device, once they joined), name, them,
//   n (which game this is: rematches count up, and 0 means joined but not started)
//   offer, theirOffer (a draw offer, as the number of moves when it was made), offered (our last offer, still answerable after our next move),
//   declined (their offer we turned down), refused (our offer they turned down), delivered, wants (their message asking for a rematch),
//   link, status, gone (away longer than AWAY_LIMIT), quit (they closed the game), elsewhere (the game is open in another tab)
//
// There is one kind of message: everything one side knows about the game. It is sent after each change and each time
// the devices connect, so a lost message or a phone that was away never matters: the next one brings everything.
// =========================================================================
const AWAY_LIMIT = 120000; // a friend who is away this long, on their own turn, can be given up on
const ONLINE_VERSION = 1; // raise it when devices with the old and the new messages can't play each other
const otherSide = side => side === 'w' ? 'b' : 'w';
// The same as FriendLink.readCode, which is only loaded once an online game starts. Games from before v4.30 have 8 letters
const readGameCode = text => {
  const c = String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^([2-9A-HJKMNP-Z]{4}){1,2}$/.test(c)) return null;
  return c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
};
const savedOnline = ({ code, id, host, seat, name, them, n, delivered, offered }) => ({ code, id, host, seat, name, them, n, delivered, offered });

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
  startOnlineGame(online, n, me);
}
function startOnlineGame(online, n, me) {
  Object.assign(online, { n, offer: null, theirOffer: null, offered: null, declined: null, refused: null, delivered: false, wants: null, parked: false });
  openFriendGame(onlineGame(online, me), false, online);
}
// A friend's rematch: theirs is the message that asked for it
function takeRematch(data) {
  nextOnlineGame(data.n, otherSide(data.side));
  receiveOnline(data);
  sendOnline();
}

// While you review a finished game, the connection stays open for a while, so that a friend who wants a rematch can still ask
const PARK_LIMIT = 900000;
let parkedGame = null; // { online, timer }
function parkGame(online) {
  leaveParkedGame();
  parkedGame = { online, timer: setTimeout(leaveParkedGame, PARK_LIMIT) };
}
// next: the connection of the game that is starting, which stays
function leaveParkedGame(next = null) {
  if (!parkedGame) return;
  const { online, timer } = parkedGame;
  clearTimeout(timer);
  parkedGame = null;
  if (online !== next) disconnectOnline(online);
  renderFriendCard();
}
function parkedMessage(data) {
  const { online } = parkedGame;
  if (!wellFormed(data) || data.id !== online.seat) return;
  if (data.bye) return leaveParkedGame();
  if (data.n <= online.n || !['w', 'b'].includes(data.side)) return;
  if (!online.wants) { playSound('move'); showToast(`${online.them || 'Your friend'} wants a rematch. Open Games to play.`); }
  online.wants = data;
  renderFriendCard();
}
function playParkedRematch() {
  const { online } = parkedGame, data = online.wants;
  startOnlineGame(online, data.n, otherSide(data.side));
  receiveOnline(data);
  sendOnline();
}

// Only needed for this, so they are loaded when a game starts. What fails to load is tried again the next time.
const onlineScripts = {};
async function loadOnlineScripts(quiet = false) {
  const load = src => onlineScripts[src] ??= new Promise((done, fail) => {
    const el = document.createElement('script');
    Object.assign(el, { src, onload: done, onerror: () => { delete onlineScripts[src]; el.remove(); fail(); } });
    document.head.append(el);
  });
  try {
    await Promise.all(['trystero-0.27.0.js', 'qrcode.js', `friend-link.js?v=${APP_VERSION}`].map(load));
    return true;
  } catch (_) {
    if (!quiet) showToast('Could not load online play. Check your connection.');
    return false;
  }
}

// ---- The connection ----
// Two tabs with the same game would push each other off the line, so only one connects. take: this one, from now on
function holdGame(online, take = false) {
  if (!navigator.locks) return true;
  return new Promise(done => {
    const lost = () => {
      done(false);
      if (online.elsewhere || online.released) return;
      online.elsewhere = true; // before anything here is saved over what the other tab has
      disconnectOnline(online);
      if (state.friend?.online === online) renderCoachPanel();
    };
    // A page that is reloading can take a moment to let go
    navigator.locks.request(`kr-online-${online.id}`, take ? { steal: true } : { signal: AbortSignal.timeout(2500) },
      () => { done(true); return new Promise(release => { online.release = () => { online.released = true; release(); }; }); }).catch(lost);
  });
}
async function connectOnline(online, take = false) {
  const wanted = () => state.friend?.online === online && !online.link;
  if (!wanted() || online.connecting) return;
  online.connecting = true;
  online.released = false;
  const ready = await holdGame(online, take) && await loadOnlineScripts(true);
  online.connecting = false;
  if (!ready || !wanted()) {
    online.release?.();
    if (wanted() && !online.elsewhere) setTimeout(connectOnline, 15000, online);
    return;
  }
  online.link = new FriendLink(online.code, {
    onStatus: status => {
      online.status = status;
      if (state.friend?.online !== online) return;
      if (status === 'connected') sendOnline();
      watchAway(online);
      renderCoachPanel();
      renderInvite();
    },
    onMessage: data => {
      if (state.friend?.online === online) receiveOnline(data);
      else if (parkedGame?.online === online) parkedMessage(data);
    }
  });
}
// From another tab to this one, with what the other tab saved
function playHere() {
  const { online, game } = state.friend, saved = savedFriendGame();
  if (saved?.online?.id !== online.id) return closeFriendGame(true);
  Object.assign(online, saved.online, { elsewhere: false });
  state.friend.game = Object.assign(saved.game, { me: game.me ?? saved.game.me });
  showFriendPosition();
  connectOnline(online, true);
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
  const { link } = online;
  online.link = null;
  if (online.discard) setTimeout(() => link?.close(), 400); // let the goodbye out first
  else link?.close();
  online.release?.();
  hideInvite();
}
// The game is over for this device: forget it, and tell the friend, who would otherwise wait
function sayGoodbye(online) {
  online.discard = true;
  if (online.seat) online.link?.send({ ...onlineMessage(), bye: true });
}

function onlineMessage() {
  const { game, online } = state.friend, { id, name, n, offer, declined } = online;
  // Whether a friend who is away has left is only this device's view. If they are back, they are back
  const result = game.result?.reason === 'left' ? null : game.result;
  return {
    v: ONLINE_VERSION, id, name, n, side: game.me, offer: offer ?? null, declined: declined ?? null, over: !!result,
    end: result && ['resignation', 'agreement'].includes(result.reason) ? { reason: result.reason, winner: result.winner } : null,
    moves: game.moves.map(({ from, to, promotion }) => ({ from, to, promotion }))
  };
}
function sendOnline() {
  const { online } = state.friend, message = onlineMessage();
  online.sent = JSON.stringify(message);
  online.link?.send(message);
}
// An answer that says nothing new is left out, or two devices that disagree would keep answering each other
function answerOnline() {
  if (state.friend.online.sent !== JSON.stringify(onlineMessage())) sendOnline();
}

const SQUARE = /^[a-h][1-8]$/;
const wellFormed = data => !!data && typeof data.id === 'string' && /^[0-9a-f]{24}$/.test(data.id) && Number.isSafeInteger(data.n) && data.n >= 0
  && Array.isArray(data.moves) && data.moves.length < 2000
  && data.moves.every(m => m && SQUARE.test(m.from) && SQUARE.test(m.to) && (m.promotion == null || /^[qrbn]$/.test(m.promotion)));

// A result that turned out not to stand: play on, and take the game out of the saved ones
function reopenOnline() {
  const { game, online } = state.friend;
  saveJsonLS(LS_GAMES_KEY, loadJsonLS(LS_GAMES_KEY, []).filter(g => g.pgn !== state.pgn));
  renderSavedLibrary();
  game.reopen();
  online.delivered = false;
  hideGameOver();
}

// Takes over what the friend's device knows and we don't. Every move goes through the chess rules.
function receiveOnline(data) {
  const { game, online } = state.friend;
  if (data?.full) { online.full = true; online.link.close(); return renderCoachPanel(); }
  if (!data || data.v !== ONLINE_VERSION) {
    online.outdated = true;
    navigator.serviceWorker?.getRegistration().then(reg => reg?.update()).catch(() => {}); // see watchForUpdates
    return renderCoachPanel();
  }
  if (!wellFormed(data) || data.id === online.id) return;
  if (!online.n && !data.n) return; // someone else who is waiting for the host
  if (online.n && !game.moves.length && !data.n && online.seat !== data.id) online.seat = null; // until the first move, a friend can switch devices
  if (online.seat && online.seat !== data.id) { // a third device with the same link
    if (online.host) { online.link.send({ full: true }); online.link.refuse(); }
    return;
  }
  online.outdated = false;
  online.quit = !!data.bye;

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
    if (data.bye) { online.wants = null; return friendQuit(); } // they asked for a rematch and thought better of it
    // A new game starts only after the last one is over on this device too
    if ((online.n && !game.result) || !['w', 'b'].includes(data.side)) return;
    // It starts by itself if you played in the last one. Otherwise it waits for a tap on Rematch
    const willing = !online.n || game.moves.some(m => m.color === game.me);
    if (!willing) { if (!online.wants) showToast(`${them || 'Your friend'} wants a rematch.`); online.wants = data; return; }
    playSound('move');
    takeRematch(data);
    if (data.n > 1 && !joined) showToast(`${friendName(data.side)} started a rematch.`);
    return;
  }
  if (data.n < online.n) { // they just joined, or missed the start of a rematch
    if (joined) { playSound('move'); showToast(`${them || 'Your friend'} joined.`); hideInvite(); }
    showFriendPosition();
    return sendOnline();
  }

  const same = (a, b) => a && b && a.from === b.from && a.to === b.to && (a.promotion || '') === (b.promotion || '');
  const shared = Math.min(data.moves.length, game.moves.length);
  if (!data.moves.slice(0, shared).every((m, i) => same(m, game.moves[i]))) { online.broken = true; return renderCoachPanel(); }

  if (data.bye) return friendQuit();
  // We gave up on them, and here they are
  if (game.result?.reason === 'left') {
    reopenOnline();
    showToast(`${friendName(otherSide(game.me))} is back.`);
  }

  const theirs = otherSide(game.me), end = data.end, had = game.result;
  // They accepted the draw we offered, perhaps before our next move reached them. Then that move didn't count
  if (end?.reason === 'agreement' && had?.reason !== 'agreement' && online.offered === data.moves.length && game.moves.length - online.offered <= 1) {
    if (had) reopenOnline();
    if (game.moves.length > online.offered) game.undo();
    game.agreeDraw();
  }
  // Both resigned at the same moment: White's counts, on both devices
  if (had?.reason === 'resignation' && end?.reason === 'resignation' && end.winner !== had.winner) game.result = { winner: 'b', reason: 'resignation' };

  // Only their own moves: nobody else can play ours
  const before = game.moves.length;
  for (const m of data.moves.slice(before)) {
    if (game.result) break;
    if (game.turn !== theirs) { online.broken = true; break; }
    if (!game.play(m)) break;
  }
  const moved = game.moves.length > before, level = data.moves.length === game.moves.length;
  if (moved) online.offer = online.offered = online.theirOffer = null;

  // A friend can resign, but not for us
  if (!game.result && end?.reason === 'resignation' && end.winner === game.me && data.moves.length <= game.moves.length) game.resign(theirs);
  if (!game.result && level) {
    if (online.offer !== null && online.offer !== undefined && data.declined === online.offer) {
      online.refused = online.offer;
      online.offer = online.offered = null;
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
  const ended = game.result && (game.result.reason !== had?.reason || game.result.winner !== had?.winner);
  if (ended) friendGameOver();
  else if (moved) { state.friend.ask = null; showFriendPosition(); }
  else { saveFriendGame(); renderPlayerBars(); renderCoachPanel(); }
  // Answer if we learned something, or if they are missing something
  if (moved || ended || joined || data.moves.length < game.moves.length || (game.result && !data.over)) answerOnline();
}

// The friend closed the game
function friendQuit() {
  const { game, online } = state.friend;
  if (!game.result) showToast(`${online.them || 'Your friend'} closed the game.`);
  state.friend.ask = null;
  saveFriendGame();
  renderCoachPanel();
}

// Called after a move on this device
function onlineMoved() {
  const { online } = state.friend;
  online.offer = online.theirOffer = null; // an answer to our offer can still be on its way, so 'offered' stays
  sendOnline();
}

// ---- Drawing ----
// Headline, text and buttons for the coach's box
function onlinePanel(friend, keep, ask) {
  const { game, online } = friend, them = online.them || 'Your friend', here = online.status === 'connected';
  const ply = game.moves.length, last = game.moves[ply - 1];
  const close = label => [label, () => closeFriendGame()];
  const act = run => () => { run(); friend.ask = null; sendOnline(); renderCoachPanel(); };
  // A game that can't go on is kept with the saved games
  const closeAndSave = ['Close', () => {
    state.pgn = game.pgn();
    if (ply && !game.result) saveCurrentGameToLibrary();
    closeFriendGame();
  }];
  if (online.elsewhere) return ['Open in another tab', 'This game is already open in another tab or window.', [['Play here', playHere, true], ['Close', () => closeFriendGame(true)]]];
  if (online.full) return ['This game is full', 'Two other devices are already playing it.', [closeAndSave]];
  if (online.outdated) return ['Update needed', 'Close and reopen KnightReview on both devices. Your game stays saved.', [['Reload', () => location.reload(), true], ['Close', () => closeFriendGame(true)]]];
  if (online.broken) return ['The boards don\'t match', 'Please start a new game. Closing this one puts it in Saved games.', [closeAndSave]];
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
  if (online.quit) return [`${them} left`, ply ? 'They closed this game.' : 'They cancelled this game.',
    ply ? [['End game', () => { game.leave(otherSide(game.me)); friendGameOver(); }, true]] : [close('Close')]];
  if (friend.ask === 'resign') return ['Resign?', `${them} wins the game.`, [['Resign', () => { game.resign(game.me); friendGameOver(); sendOnline(); }, true], keep]];
  if (friend.ask === 'draw') return ['Offer a draw?', `${them} can accept or play on.`, [['Offer draw', act(() => { online.offer = online.offered = ply; }), true], keep]];
  const gone = online.gone && !here && ply && game.turn !== game.me;
  if (friend.ask === 'left' && gone) return ['End the game?', `You win, unless ${them} comes back.`, [['End game', () => { game.leave(); friendGameOver(); }, true], keep]];
  if (online.theirOffer === ply) return [`${them} offers a draw`, 'Accept, or play on.', [
    ['Accept', () => { game.agreeDraw(); friendGameOver(); sendOnline(); }, true],
    ['Play on', act(() => { online.declined = ply; online.theirOffer = null; })]]];

  const mine = game.turn === game.me;
  const text = gone ? `${them} has been away for a while. Wait, or end the game.` : !here ? (mine ? `${them} is away. You can still move.` : `${them} is away. The game waits.`)
    : online.offer === ply ? 'You offered a draw.'
    : last ? `${last.color === game.me ? 'You' : them} played ${last.san}.${game.check ? ' Check!' : ''}`
    : mine ? 'Tap or drag a piece to start.' : `${them} starts.`;
  const buttons = [['Resign', ask('resign')]];
  if (online.offer !== ply && online.refused !== ply) buttons.unshift(['Draw', ask('draw')]);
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
  const backAgain = () => {
    const online = state.friend?.online;
    if (document.hidden || !online) return;
    if (!online.elsewhere) connectOnline(online); // if it couldn't before
    watchAway(online, true);
    renderCoachPanel();
  };
  document.addEventListener('visibilitychange', backAgain);
  window.addEventListener('online', backAgain);
});
