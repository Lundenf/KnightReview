// =========================================================================
// MOVE ANIMATIONS: pieces glide to their square instead of jumping there.
//
// renderBoard rebuilds the whole board, sometimes in the middle of a glide (when Stockfish answers, for example).
// So the piece that moves is a copy on its own layer above the board, and the real one stays hidden until the copy is done.
// It works out what moved by comparing the position on screen with the new one, so nothing has to tell it about a move.
// A theme can pick the old computer style with motion: 'retro': copies of the piece follow it, and pixels fly up where it lands.
// =========================================================================
const GLIDE = { travel: 130, retroTravel: 190, settle: 140, landing: 270, lean: 14 }; // milliseconds, and degrees for a sideways move
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
let shownBoard = null;    // the position and direction last drawn
let glide = null;         // the glide on screen
let droppedOn = null;     // the square a dragged piece was just dropped on: it is already there

const motionOn = () => state.settings.animateMoves !== false && !calmMotion.matches;
const boardPart = fen => fen.split(' ')[0];

function squaresOf(fen) {
  const all = {};
  boardPart(fen).split('/').forEach((row, r) => {
    let c = 0;
    for (const ch of row) {
      if (+ch) c += +ch;
      else all['abcdefgh'[c++] + (8 - r)] = (ch === ch.toLowerCase() ? 'b' : 'w') + ch.toLowerCase();
    }
  });
  return all;
}

// The one legal move that leads from one position to the other, or null
function moveBetween(fromFen, toFen) {
  const before = squaresOf(fromFen), after = squaresOf(toFen);
  const changed = new Set(Object.keys({ ...before, ...after }).filter(sq => before[sq] !== after[sq]));
  if (changed.size < 2 || changed.size > 4) return null;
  return new Chess(fromFen).moves({ verbose: true }).find(m => {
    if (!changed.has(m.from) || !changed.has(m.to)) return false;
    const c = new Chess(fromFen);
    return c.move({ from: m.from, to: m.to, promotion: m.promotion }) && boardPart(c.fen()) === boardPart(toFen);
  }) || null;
}

// What has to move on screen: the piece, the rook when castling, and the piece that was taken
function planGlide(fromFen, toFen) {
  let move = moveBetween(fromFen, toFen);
  const back = !move;
  if (back) move = moveBetween(toFen, fromFen);
  if (!move) return null;
  const before = squaresOf(fromFen), after = squaresOf(toFen), rank = move.from[1];
  const trips = [[move.from, move.to]];
  if (before[back ? move.to : move.from][1] === 'k' && Math.abs(move.from.charCodeAt(0) - move.to.charCodeAt(0)) === 2) {
    trips.push(move.to[0] === 'g' ? ['h' + rank, 'f' + rank] : ['a' + rank, 'd' + rank]);
  }
  let taken = null;
  if (!back) {
    const sq = before[move.to] ? move.to : move.to[0] + move.from[1]; // en passant takes a pawn beside the target
    if (before[sq] && before[sq][0] !== before[move.from][0]) taken = { sq, piece: before[sq] };
  }
  return {
    taken,
    trips: trips.map(([a, b]) => back ? [b, a] : [a, b]).map(([from, to]) => ({ from, to, piece: before[from], becomes: after[to] }))
  };
}

// Called by renderBoard once the new position is drawn
function animateBoard(fen) {
  const last = shownBoard, dropped = droppedOn;
  shownBoard = { fen, flipped: state.flipped };
  if (last && boardPart(last.fen) === boardPart(fen) && last.flipped === state.flipped) {
    if (glide) hideLanding(); // the same position drawn again: carry on
    return;
  }
  stopGlide();
  if (!last || last.flipped !== state.flipped || !motionOn()) return;
  const plan = planGlide(last.fen, fen);
  if (plan) startGlide(plan, dropped);
}

function hideLanding() {
  for (const sq of glide.squares) document.querySelector(`#chessBoard [data-square=${sq}]`)?.classList.add('gliding');
}

function stopGlide() {
  if (!glide) return;
  const { layer, timer } = glide;
  glide = null;
  clearTimeout(timer);
  layer.replaceChildren();
  document.querySelectorAll('#chessBoard .gliding').forEach(el => el.classList.remove('gliding'));
}

function startGlide({ trips, taken }, dropped) {
  const layer = document.getElementById('glideLayer'), retro = document.documentElement.dataset.motion === 'retro';
  const travel = retro ? GLIDE.retroTravel : GLIDE.travel, rest = travel + GLIDE.settle;
  const side = document.getElementById('chessBoard').offsetWidth / 8;
  if (!side) return; // the board is behind another tab
  const at = sq => squareToCoords(sq, state.flipped);
  const put = (sq, cls, html = '') => {
    const el = document.createElement('div'), { row, col } = at(sq);
    el.className = cls;
    el.style.gridArea = `${row + 1} / ${col + 1}`;
    el.innerHTML = html;
    layer.append(el);
    return el;
  };
  const run = (el, frames, options) => el.animate(frames, { fill: 'both', ...options });
  const piece = code => `<div class="piece">${PIECE_SVGS[code]}</div>`;
  const moving = trips.filter(t => t.to !== dropped);
  glide = { layer, squares: moving.map(t => t.to), timer: setTimeout(stopGlide, travel + GLIDE.landing) };

  const target = trips[0].to, { row, col } = at(target);
  const landing = target === dropped ? 0 : travel;
  if (taken && target !== dropped) {
    run(put(taken.sq, 'glider', piece(taken.piece)), [{ opacity: 1 }, { opacity: 0 }], { duration: travel, easing: 'ease-in' });
  }
  const spot = put(target, `landing ${(row + col) % 2 ? 'dark' : 'light'}`);
  if (retro) {
    // Eight square pixels fly out from under the piece
    for (let i = 0; i < 8; i++) {
      const bit = document.createElement('i'), turn = (i + .5) * Math.PI / 4, reach = side * (i % 2 ? .62 : .8);
      const to = far => `translate(${Math.cos(turn) * reach * far}px, ${Math.sin(turn) * reach * far}px)`;
      bit.className = `bit side-${trips[0].piece[0]}`;
      spot.append(bit);
      run(bit, [{ opacity: 0, transform: to(.45) }, { opacity: 1, transform: to(.6), offset: .15 }, { opacity: 0, transform: to(1) }],
        { delay: Math.max(0, landing - 40), duration: GLIDE.landing, easing: 'ease-out' });
    }
  } else {
    spot.innerHTML = '<i class="ring"></i>';
    run(spot.firstChild, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: .5, transform: 'scale(.78)', offset: .1 }, { opacity: 0, transform: 'scale(1)' }],
      { delay: landing, duration: GLIDE.landing, easing: 'ease-out' });
  }

  for (const t of moving.reverse()) { // the king goes in front of the rook
    const a = at(t.from), b = at(t.to), dx = (a.col - b.col) * side, dy = (a.row - b.row) * side, length = Math.hypot(dx, dy);
    const promotes = t.piece[1] === 'p' && t.becomes[1] !== 'p';
    const shown = promotes ? t.piece : t.becomes;
    const path = [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }];
    const glideTo = { duration: travel, easing: retro ? 'cubic-bezier(.3, .5, .3, 1)' : 'cubic-bezier(.2, .7, .3, 1)' };
    if (retro) {
      // Copies follow the piece a moment later each, like the mouse trails of old computers, and slip in under it
      for (let i = 4; i > 0; i--) {
        const copy = put(t.to, 'glider', piece(shown));
        run(copy, path, { ...glideTo, delay: 17 * i });
        run(copy.firstChild, [{ opacity: .6 - .11 * i }, { opacity: .6 - .11 * i, offset: .7 }, { opacity: 0 }], { duration: travel + 17 * i });
      }
    }
    const el = put(t.to, 'glider', (retro ? '' : `<i class="streak side-${t.piece[0]}"></i>`) + piece(shown));
    run(el, path, glideTo);
    const body = el.querySelector('.piece');
    if (promotes) {
      setTimeout(() => {
        if (!body.isConnected) return; // another move came first
        body.innerHTML = PIECE_SVGS[t.becomes];
        run(body, [{ transform: 'scale(.6)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 200, easing: 'ease-out' });
      }, travel);
    }
    if (retro) continue;
    const streak = el.querySelector('.streak');
    streak.style.width = Math.min(length, side * 2.2) + 'px';
    streak.style.rotate = Math.atan2(dy, dx) + 'rad';
    run(streak, [{ scale: '0 1' }, { scale: '.85 1', offset: .4 }, { scale: '0 1' }], { duration: travel + 30 });
    if (promotes) continue;
    // Lean into a sideways move, sway back on landing, then stand still
    const lean = -GLIDE.lean * dx / length, tilt = (deg, ms) => ({ transform: `rotate(${deg}deg)`, offset: ms / rest });
    run(body, [tilt(0, 0), tilt(lean, 25), tilt(lean, travel - 15), tilt(-lean * .7, travel + 25), tilt(0, rest)], { duration: rest });
  }
  hideLanding();
}
