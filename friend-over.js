// =========================================================================
// PLAY A FRIEND: the screen at the end of a game. friend.js opens it from friendGameOver().
// On two devices each player sees their own side of it: Victory or Defeat. On one device it names the winner.
// It is drawn from the theme's own colors, font, pieces and board squares (section 9 of styles.css), and themes with
// an "ending" or a scene add their own backdrop, so a new theme needs nothing here.
// =========================================================================
const OVER_TAP_GUARD = 450; // the tap that ended the game, or the next one, must not press a button that just appeared
let overTimer = null, overShownAt = 0;

const movesText = n => `${n} move${n === 1 ? '' : 's'}`;

// What the screen says: { outcome: 'win', 'loss', 'draw' or 'won' (one device), title, reason, text }
function endingOf({ game, online }) {
  const { winner, reason } = game.result, n = movesText(Math.ceil(game.moves.length / 2));
  const label = {
    checkmate: 'Checkmate', time: 'Out of time', resignation: 'Resignation', left: 'Left the game', stalemate: 'Stalemate',
    material: 'Not enough pieces', repetition: 'Threefold repetition', fifty: '50-move rule', agreement: 'Draw agreed'
  }[reason];
  const name = side => game[side === 'w' ? 'white' : 'black'];
  if (!winner) {
    const stuck = online && game.turn === game.me ? "You have no legal move, but aren't in check." : `${name(game.turn)} has no legal move, but isn't in check.`;
    const text = reason === 'stalemate' ? stuck : friendResultText(game.result)[1];
    return { outcome: 'draw', title: 'Draw', reason: label, text };
  }
  const loser = name(otherSide(winner));
  if (!online) {
    return { outcome: 'won', title: label, reason: `${name(winner)} wins`, text: {
      checkmate: `${name(winner)} checkmated ${loser} in ${n}.`, time: `${loser} ran out of time after ${n}.`, resignation: `${loser} resigned after ${n}.`
    }[reason] };
  }
  const them = online.them || 'Your friend';
  return winner === game.me
    ? { outcome: 'win', title: 'Victory', reason: label, text: {
      checkmate: `You checkmated ${online.them || 'your friend'} in ${n}.`, time: `${them} ran out of time after ${n}.`,
      resignation: `${them} resigned after ${n}.`, left: `${them} left and didn't come back.` }[reason] }
    : { outcome: 'loss', title: 'Defeat', reason: label, text: {
      checkmate: `${them} checkmated you in ${n}.`, time: `You ran out of time after ${n}.`,
      resignation: `You resigned after ${n}.`, left: `${them} ended the game while you were away.` }[reason] };
}

// Waits a moment after a move, so that both players see it on the board first
function showGameOver(delay) {
  const friend = state.friend;
  clearTimeout(overTimer);
  overTimer = setTimeout(() => {
    if (state.friend !== friend || !friend.game.result) return;
    document.querySelectorAll('.backdrop:not(.hidden)').forEach(el => el.classList.add('hidden'));
    const screen = document.getElementById('gameOver');
    screen.classList.remove('hidden');
    overShownAt = Date.now();
    renderGameOver();
    screen.querySelector('.modal').focus({ preventScroll: true });
  }, delay);
}
function hideGameOver() {
  clearTimeout(overTimer);
  document.getElementById('gameOver').classList.add('hidden');
}

function renderGameOver() {
  const $ = id => document.getElementById(id), screen = $('gameOver'), friend = state.friend;
  if (!friend?.game.result || screen.classList.contains('hidden')) return;
  const { game, online } = friend, { outcome, title, reason, text } = endingOf(friend), { winner } = game.result;
  const left = game.me || 'w', right = otherSide(left);
  screen.dataset.outcome = outcome;
  $('overTitle').textContent = title;
  $('overReason').textContent = reason;
  $('overText').textContent = text;
  // The kings: the loser's lies down. Drawn again only when they change, so the fall plays once
  const kings = [left, right].map(side => `<div class="over-king ${!winner || side === winner ? 'stands' : game.result.reason === 'left' ? 'gone' : 'falls'}">${PIECE_SVGS[side + 'k']}</div>`).join('');
  const key = [left, winner, game.result.reason, game.date].join();
  if ($('overKings').dataset.key !== key || !$('overKings').firstChild) { $('overKings').innerHTML = kings; $('overKings').dataset.key = key; }
  const points = side => !winner ? '½' : side === winner ? '1' : '0';
  [['Left', left], ['Right', right]].forEach(([at, side]) => {
    $('overName' + at).textContent = friendName(side);
    $('overName' + at).dataset.side = side;
    $('overPoints' + at).textContent = points(side);
  });
  const waiting = online && !online.delivered && !online.quit && game.result.reason !== 'left';
  $('overNote').textContent = online?.quit && online.delivered ? `${online.them || 'Your friend'} has closed the game.` : waiting ? `Keep this open until ${online.them || 'your friend'} is back to see it.` : '';
  friendButtons($('overActions'), [...friendOverButtons(friend), ['See the board', hideGameOver]]);
}

// What can be done after a game, here and in the coach's box
function friendOverButtons({ game, online }) {
  const buttons = [];
  if (game.moves.length) buttons.push(['Review game', () => {
    if (online?.delivered && !online.quit) online.parked = true;
    else if (online && game.result.reason === 'left') online.discard = true;
    loadGameFromPgn(game.pgn());
  }, true]);
  if (!online) buttons.push(['Rematch', rematch]);
  else if (online.delivered && !online.quit) buttons.push(['Rematch', () => {
    if (online.wants) return takeRematch(online.wants);
    nextOnlineGame(online.n + 1, otherSide(game.me));
    sendOnline();
  }]);
  return buttons;
}

window.addEventListener('load', () => {
  const screen = document.getElementById('gameOver');
  screen.addEventListener('click', e => {
    if (Date.now() - overShownAt < OVER_TAP_GUARD) { e.stopPropagation(); e.preventDefault(); }
    else if (e.target === screen) hideGameOver();
  }, true);
  document.addEventListener('themechange', () => { document.getElementById('overKings').dataset.key = ''; renderGameOver(); });
});
