// =========================================================================
// DRAWING ON THE BOARD, with the right mouse button, like on Chess.com:
//   right-click            marks a square, and again removes the mark
//   right-click and drag   draws an arrow, bent like an L for a knight's move
//   Ctrl, Shift or Alt     picks another color (a plain arrow has the color of the theme's best-move arrow)
//   left-click             clears everything, and so does going to another position
//
// Only for a mouse. Fingers and pens never draw.
// =========================================================================
const DRAW_COLORS = {
  mark: { plain: 'red', ctrl: 'yellow', shift: 'green', alt: 'blue' },
  arrow: { plain: 'best', ctrl: 'red', shift: 'green', alt: 'blue' }
};
const drawings = { marks: new Map(), arrows: new Map(), position: null }; // square or 'from-to' -> color
let stroke = null;        // the right-click under way: { from, to, color, buttons, ctrlClick }
let strokeEnded = false;  // Windows opens its menu after the button is let go

function drawColor(kind, e, ctrlClick) {
  const c = DRAW_COLORS[kind];
  return e.ctrlKey && !ctrlClick ? c.ctrl : e.shiftKey ? c.shift : e.altKey ? c.alt : c.plain;
}

function squareUnder(e) {
  const box = document.getElementById('chessBoard').getBoundingClientRect();
  let col = Math.floor((e.clientX - box.left) / box.width * 8), row = Math.floor((e.clientY - box.top) / box.height * 8);
  if (!(col >= 0 && col < 8 && row >= 0 && row < 8)) return null;
  if (state.flipped) { col = 7 - col; row = 7 - row; }
  return 'abcdefgh'[col] + (8 - row);
}

// The outline of an arrow on a board of 800 x 800. One shape, so a see-through arrow has no darker spots
function arrowShape(from, to) {
  const a = squareToCoords(from, state.flipped), b = squareToCoords(to, state.flipped);
  const dx = b.col - a.col, dy = b.row - a.row, wide = Math.abs(dx), high = Math.abs(dy);
  const START = 36, HALF = 11, HEAD = 36, HEAD_HALF = 26;
  let along, side, points;
  if (wide * high === 2) { // a knight's move: two squares, then one to the side
    along = wide > high ? [dx / 2, 0] : [0, dy / 2];
    side = wide > high ? [0, dy] : [dx, 0];
    const neck = 100 - HEAD;
    points = [[START, -HALF], [200 + HALF, -HALF], [200 + HALF, neck], [200 + HEAD_HALF, neck], [200, 100],
      [200 - HEAD_HALF, neck], [200 - HALF, neck], [200 - HALF, HALF], [START, HALF]];
  } else {
    const squares = Math.hypot(dx, dy), end = squares * 100, neck = end - HEAD;
    along = [dx / squares, dy / squares];
    side = [-along[1], along[0]];
    points = [[START, -HALF], [neck, -HALF], [neck, -HEAD_HALF], [end, 0], [neck, HEAD_HALF], [neck, HALF], [START, HALF]];
  }
  const place = ([p, q], i) => +(a[i ? 'row' : 'col'] * 100 + 50 + along[i] * p + side[i] * q).toFixed(1);
  return points.map(pt => place(pt, 0) + ',' + place(pt, 1)).join(' ');
}

function paintDrawings() {
  const arrows = new Map(drawings.arrows);
  if (stroke && stroke.to && stroke.to !== stroke.from) arrows.set(stroke.from + '-' + stroke.to, stroke.color);
  document.getElementById('drawLayer').innerHTML = [...arrows]
    .map(([key, color]) => `<polygon points="${arrowShape(...key.split('-'))}" style="fill:var(--draw-${color})"/>`).join('');
  document.querySelectorAll('#chessBoard .square').forEach(el => {
    const color = drawings.marks.get(el.dataset.square);
    el.classList.toggle('marked', !!color);
    if (color) el.style.setProperty('--mark', `var(--draw-${color})`);
  });
}

function clearDrawings() {
  if (!drawings.marks.size && !drawings.arrows.size) return;
  drawings.marks.clear();
  drawings.arrows.clear();
  paintDrawings();
}

// Called by renderBoard, which has just made new squares
function redrawDrawings(fen) {
  const position = fen.split(' ')[0];
  if (position !== drawings.position) {
    drawings.position = position;
    drawings.marks.clear();
    drawings.arrows.clear();
    stroke = null;
  }
  paintDrawings();
}

// The same thing in the same color again takes it away
function toggleDrawing(map, key, color) {
  if (map.get(key) === color) map.delete(key);
  else map.set(key, color);
}

(() => {
  const board = document.getElementById('chessBoard');
  const isMac = /Mac/.test(navigator.platform);

  window.addEventListener('pointerdown', () => { strokeEnded = false; }, true);
  // In the capture phase, so it comes before the squares' own handlers
  board.addEventListener('pointerdown', e => {
    const ctrlClick = isMac && e.button === 0 && e.ctrlKey; // a right-click on a Mac without a second button
    if (e.pointerType === 'mouse' && (e.button === 2 || ctrlClick)) {
      e.stopPropagation();
      const from = squareUnder(e);
      if (!from) return;
      stroke = { from, to: from, color: drawColor('arrow', e, ctrlClick), buttons: e.buttons, ctrlClick };
      try { board.setPointerCapture(e.pointerId); } catch (err) { /* it still works inside the window */ }
    } else if (e.button === 0) clearDrawings();
  }, true);

  window.addEventListener('pointermove', e => {
    if (!stroke) return;
    if (e.buttons !== stroke.buttons) { // another button pressed on the way calls it off
      stroke = null;
      strokeEnded = true;
      return paintDrawings();
    }
    const to = squareUnder(e), color = drawColor('arrow', e, stroke.ctrlClick);
    if (to === stroke.to && color === stroke.color) return;
    Object.assign(stroke, { to, color });
    paintDrawings();
  });

  window.addEventListener('pointerup', e => {
    if (!stroke) return;
    const { from, ctrlClick } = stroke, to = squareUnder(e);
    stroke = null;
    strokeEnded = true;
    setTimeout(() => { strokeEnded = false; }, 100);
    if (to === from) toggleDrawing(drawings.marks, from, drawColor('mark', e, ctrlClick));
    else if (to) toggleDrawing(drawings.arrows, from + '-' + to, drawColor('arrow', e, ctrlClick));
    paintDrawings();
  });

  const callOff = () => { if (stroke) { stroke = null; paintDrawings(); } };
  window.addEventListener('pointercancel', callOff);
  window.addEventListener('blur', callOff);

  // No browser menu for a right-click that draws, also when it ends beside the board
  window.addEventListener('contextmenu', e => { if (stroke || strokeEnded) e.preventDefault(); }, true);
  board.addEventListener('click', e => { if (strokeEnded) e.stopPropagation(); }, true);
})();
