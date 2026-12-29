// =========================================================================
// A game between two people: turns, clocks, draws and results.
// Nothing here touches the page or knows where a move came from. friend.js passes in moves tapped on this
// device; moves from another device can go through the same play(), resign(), leave() and agreeDraw().
//
//   const game = new FriendGame({ white: 'Ann', black: 'Ben', time: { base: 600, inc: 5 } });   // seconds, or no time
//   game.play({ from: 'e2', to: 'e4' })   returns the move, or null if it isn't allowed
//   game.result                           null while playing, then { winner: 'w', 'b' or null, reason }
//
// Every method that depends on the time takes it as its last argument, in milliseconds.
// =========================================================================
// How often the last of these positions has come up. En passant only makes a position different if it can be played.
function timesSeen(fens) {
  const key = fen => {
    const [board, turn, castling, ep] = fen.split(' ');
    const real = ep !== '-' && new Chess(fen).moves({ verbose: true }).some(m => m.flags === 'e');
    return [board, turn, castling, real ? ep : '-'].join(' ');
  };
  const last = fens[fens.length - 1], now = key(last), board = last.split(' ')[0];
  return fens.filter(f => f.split(' ')[0] === board && key(f) === now).length;
}

class FriendGame {
  constructor({ white = 'White', black = 'Black', time = null, me = null, date = Date.now() } = {}) {
    Object.assign(this, { white, black, time, date });
    this.me = me; // the side of this device's owner ('w' or 'b'), so that a review knows whose mistakes to keep
    this.moves = [];
    this.fens = [new Chess().fen()];
    const start = time ? time.base * 1000 : 0;
    this.clocks = [{ w: start, b: start }]; // time left after each move
    this.left = { w: start, b: start };     // time left now, not counting the turn that is running
    this.since = null;                      // when the running clock was started, or null while it stands still
    this.result = null;
  }

  get fen() { return this.fens[this.fens.length - 1]; }
  get turn() { return this.fen.split(' ')[1]; }
  get check() { return new Chess(this.fen).in_check(); }
  get paused() { return !!this.time && !this.result && this.moves.length > 0 && this.since === null; }

  // ---- Clocks. They start after White's first move, so there is time to sit down ----
  timeLeft(side, now = Date.now()) {
    const spent = this.since !== null && this.turn === side ? Math.max(0, now - this.since) : 0;
    return Math.max(0, this.left[side] - spent);
  }
  pause(now = Date.now()) {
    if (this.since === null || this.tick(now)) return;
    this.left[this.turn] = this.timeLeft(this.turn, now);
    this.since = null;
  }
  resume(now = Date.now()) { if (this.paused) this.since = now; }
  // Ends the game if the running clock is at zero. Call it often. Returns the result, if there is one.
  tick(now = Date.now()) {
    if (!this.result && this.since !== null && this.timeLeft(this.turn, now) === 0) {
      const loser = this.turn, winner = loser === 'w' ? 'b' : 'w';
      this.finish(FriendGame.canWin(this.fen, winner) ? winner : null, 'time', now);
    }
    return this.result;
  }

  // ---- Playing ----
  play({ from, to, promotion }, now = Date.now()) {
    if (this.tick(now)) return null;
    const chess = new Chess(this.fen), side = this.turn;
    const move = chess.move({ from, to, promotion });
    if (!move) return null;
    if (this.time) {
      this.left[side] = this.timeLeft(side, now) + this.time.inc * 1000;
      this.since = now;
    }
    this.moves.push(move);
    this.fens.push(chess.fen());
    this.clocks.push({ ...this.left });
    if (chess.in_checkmate()) this.finish(side, 'checkmate', now);
    else if (chess.in_stalemate()) this.finish(null, 'stalemate', now);
    else if (!FriendGame.canMate(this.fen)) this.finish(null, 'material', now);
    else if (this.repeats() >= 3) this.finish(null, 'repetition', now);
    else if (+this.fen.split(' ')[4] >= 100) this.finish(null, 'fifty', now);
    return move;
  }
  // Takes the last move back, and the clocks with it
  undo(now = Date.now()) {
    if (this.tick(now) || !this.moves.length) return false;
    const running = this.since !== null;
    this.moves.pop(); this.fens.pop(); this.clocks.pop();
    this.left = { ...this.clocks[this.clocks.length - 1] };
    this.since = running && this.moves.length ? now : null;
    return true;
  }
  resign(side = this.turn, now = Date.now()) { if (!this.tick(now)) this.finish(side === 'w' ? 'b' : 'w', 'resignation', now); }
  // A player went away and didn't come back. If they do return, reopen() plays on
  leave(side = this.turn, now = Date.now()) { if (!this.tick(now)) this.finish(side === 'w' ? 'b' : 'w', 'left', now); }
  reopen() { this.result = null; }
  agreeDraw(now = Date.now()) { if (!this.tick(now)) this.finish(null, 'agreement', now); }
  finish(winner, reason, now = Date.now()) {
    if (this.time) this.left[this.turn] = this.timeLeft(this.turn, now);
    this.since = null;
    this.result = { winner, reason };
  }

  // ---- Draw rules ----
  repeats() {
    return timesSeen(this.fens);
  }
  // False if nobody can be checkmated: bare kings, one knight or bishop, or only bishops on one color
  static canMate(fen) {
    const pieces = [];
    fen.split(' ')[0].split('/').forEach((row, r) => {
      let c = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) { c += +ch; continue; }
        if (!/k/i.test(ch)) pieces.push({ type: ch.toLowerCase(), color: (r + c) % 2 });
        c++;
      }
    });
    if (pieces.length === 1 && pieces[0].type === 'n') return false;
    return !pieces.every(p => p.type === 'b' && p.color === pieces[0].color);
  }
  // When time runs out, the other side only wins with something to win with
  static canWin(fen, side) {
    return (side === 'w' ? /[QRBNP]/ : /[qrbnp]/).test(fen.split(' ')[0]) && FriendGame.canMate(fen);
  }

  // ---- Saving ----
  score() { return !this.result ? '*' : this.result.winner === 'w' ? '1-0' : this.result.winner === 'b' ? '0-1' : '1/2-1/2'; }
  pgn() {
    const d = new Date(this.date), two = n => String(n).padStart(2, '0');
    const tags = { Event: 'Game with a friend', Date: `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`,
      White: this.white, Black: this.black, Result: this.score(), TimeControl: this.time ? `${this.time.base}+${this.time.inc}` : '-' };
    if (this.me) tags.ReviewSide = this.me;
    const clock = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
    const body = this.moves.map((m, i) => (i % 2 ? '' : `${i / 2 + 1}. `) + m.san + (this.time ? ` {[%clk ${clock(this.clocks[i + 1][m.color])}]}` : ''));
    return Object.entries(tags).map(([k, v]) => `[${k} "${v}"]`).join('\n') + '\n\n' + [...body, this.score()].join(' ');
  }
  toJSON() {
    const { white, black, time, me, date, clocks, result } = this;
    const left = { w: this.timeLeft('w'), b: this.timeLeft('b') };
    return { white, black, time, me, date, clocks, left, result, moves: this.moves.map(({ from, to, promotion }) => ({ from, to, promotion })) };
  }
  // A saved game comes back with its clock paused. Returns null if the data is not a game.
  static from(data) {
    try {
      const game = new FriendGame(data), chess = new Chess();
      for (const m of data.moves) {
        const move = chess.move(m);
        if (!move) return null;
        game.moves.push(move);
        game.fens.push(chess.fen());
      }
      if (data.clocks.length !== game.fens.length) return null;
      return Object.assign(game, { clocks: data.clocks, left: data.left, result: data.result });
    } catch (_) { return null; }
  }
}
