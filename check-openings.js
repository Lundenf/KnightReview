// Checks the trainer's openings before they go out: node check-openings.js
// It needs nothing but Node. GitHub runs it on every push (.github/workflows/openings.yml).
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const dir = process.argv[2] || __dirname, read = f => fs.readFileSync(path.join(dir, f), 'utf8');
const Chess = vm.runInThisContext(read('chess.js') + ';Chess'), OPENINGS = vm.runInNewContext(read('openings.js') + ';OPENINGS');
const problems = [], bad = (where, what) => problems.push(`${where}: ${what}`);
const plain = san => san.replace(/[+#]/g, '');
// The same as positionId() in trainer.js
function positionId(fen) {
  let h = 2166136261;
  for (const c of fen.split(' ').slice(0, 3).join(' ')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}
const unique = (list, where, what) => list.filter((x, i) => list.indexOf(x) !== i).forEach(x => bad(where, `${what} "${x}" is there twice`));

// ---- The menu and the files belong together ----
const menu = OPENINGS.flatMap(([, list]) => list), ids = menu.map(([id]) => id);
unique(ids, 'openings.js', 'the id');
unique(menu.map(([, name]) => name), 'openings.js', 'the name');
for (const [id, name] of menu) {
  if (!/^[a-z0-9-]+$/.test(id)) bad('openings.js', `the id "${id}" can only have small letters, digits and hyphens`);
  if (!name || name.length > 36) bad('openings.js', `"${name}" is too long for the menu (36 characters)`);
  if (!fs.existsSync(path.join(dir, `opening-${id}.json`))) bad('openings.js', `opening-${id}.json is missing`);
}
for (const f of fs.readdirSync(dir)) {
  const id = /^opening-(.+)\.json$/.exec(f)?.[1];
  if (id && !ids.includes(id)) bad(f, 'is not in the menu of openings.js');
}

// ---- One version everywhere, or phones mix old and new files ----
const version = /VERSION = '([^']+)'/.exec(read('sw.js'))[1];
if (!read('app.js').includes(`APP_VERSION = '${version}'`)) bad('app.js', `APP_VERSION is not ${version}, as in sw.js`);
for (const f of ['index.html', 'theme-maker.html']) {
  for (const [, file, v] of read(f).matchAll(/"([\w.-]+\.(?:js|css))\?v=([\d.]+)"/g)) if (v !== version) bad(f, `${file} has version ${v}, not ${version}`);
}

// ---- Each opening ----
let count = 0;
for (const id of ids) {
  const file = `opening-${id}.json`;
  if (!fs.existsSync(path.join(dir, file))) continue;
  let op;
  try { op = JSON.parse(read(file)); } catch (e) { bad(file, `can't be read: ${e.message}`); continue; }
  if (op.id !== id) bad(file, `says its id is "${op.id}"`);
  if (!['w', 'b'].includes(op.side)) { bad(file, 'side must be w or b'); continue; }
  if (!Number.isInteger(op.entry)) bad(file, 'entry must be a whole number');
  if (op.plays !== undefined && !(op.plays >= 5 && op.plays <= 15)) bad(file, 'plays must be from 5 to 15');
  if (!Array.isArray(op.lines) || op.lines.length < 2) { bad(file, 'needs at least two lines, because Play opens after two'); continue; }
  if (read(file).length > 200000) bad(file, 'is over 200 KB');
  for (const part of ['why', 'good', 'replies']) if (!op[part] || typeof op[part] !== 'object') { bad(file, `${part} is missing`); op[part] = {}; }
  unique(op.lines.map(l => l.id), file, 'the line id');
  unique(op.lines.map(l => l.name), file, 'the line name');
  unique(op.lines.map(l => l.moves), file, 'the line');
  for (const [at, note] of Object.entries(op.why)) if (typeof note !== 'string' || !note || note.length > 105) bad(file, `the note at ${at} must have 1 to 105 characters: ${note}`);

  const taught = new Map();
  for (const line of op.lines) {
    const where = `${file}, ${line.name || line.id}`, chess = new Chess(), sans = (line.moves || '').split(' ');
    count++;
    if (!line.id || !line.name) { bad(where, 'needs an id and a name'); continue; }
    if (line.name.length > 32) bad(where, 'the name is over 32 characters');
    if (sans.length > 30 || (sans.length < 12 && !sans[sans.length - 1].endsWith('#'))) bad(where, `has ${sans.length} half-moves, not 12 to 30`);
    for (const [i, san] of sans.entries()) {
      const at = positionId(chess.fen()), mine = chess.turn() === op.side, move = chess.move(san);
      if (!move || move.san !== san) { bad(where, `half-move ${i + 1}, ${san}, ${move ? `should be written ${move.san}` : 'is not legal'}`); break; }
      if (mine) {
        if (!taught.has(at)) taught.set(at, san);
        const other = taught.get(at) !== san;
        if (!op.why[other ? at + plain(san) : at]) bad(where, `half-move ${i + 1}, ${san}, has no note${other ? ' of its own' : ''}`);
        if (other && !(op.good[at] || '').split(' ').includes(plain(san))) bad(where, `half-move ${i + 1}, ${san}, is not under "good", so Play would call it a mistake`);
      } else if (!(op.replies[at] || '').split(' ').some(x => x.split(':')[0] === plain(san))) bad(where, `half-move ${i + 1}, ${san}, never comes up in Play`);
    }
  }
  // Everything Play can reach: are the stored moves legal there?
  const seen = new Set(), todo = [new Chess().fen()], reported = new Set();
  while (todo.length) {
    const fen = todo.pop(), at = positionId(fen), chess = new Chess(fen);
    if (seen.has(at)) continue;
    seen.add(at);
    const mine = chess.turn() === op.side;
    const moves = mine ? [...(op.good[at] || '').split(' '), taught.get(at) || ''].filter(Boolean) : (op.replies[at] || '').split(' ').filter(Boolean).map(x => {
      const [san, n] = x.split(':');
      if (!/^\d*(,\d*){3}$/.test(n || '') || !n.split(',').some(Number)) bad(file, `the numbers of ${x} at ${fen}`);
      return san;
    });
    if (mine && moves.length && !taught.has(at) && !chess.moves().length) bad(file, `a move after the end of the game at ${fen}`);
    for (const san of moves) {
      const next = new Chess(fen), move = next.move(san);
      if (move) todo.push(next.fen());
      // En passant is not part of a position's id, so a pawn may take here in one game and not in another. The app allows for it
      else if (!/^[a-h]x[a-h][36]$/.test(san) && !reported.has(at + san)) { reported.add(at + san); bad(file, `${san} is not legal at ${fen}`); }
    }
  }
}

// ---- Progress is saved under the ids, so none may go away ----
const base = process.env.BASE || 'origin/main', git = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 });
let before = [];
try { before = git('ls-tree', '--name-only', base).split('\n').filter(f => /^opening-.+\.json$/.test(f)); } catch (_) { console.log(`(No ${base} here, so ids were not compared with the published version.)`); }
for (const f of before) {
  if (!fs.existsSync(path.join(dir, f))) { bad(f, 'is gone. Progress saved for it would be lost'); continue; }
  const now = new Set(); try { JSON.parse(read(f)).lines.forEach(l => now.add(l.id)); } catch (_) { continue; }
  for (const l of JSON.parse(git('show', `${base}:${f}`)).lines) if (!now.has(l.id)) bad(f, `the line "${l.id}" is gone. Progress saved for it would be lost`);
}

if (problems.length) {
  console.log(problems.slice(0, 40).join('\n') + (problems.length > 40 ? `\nand ${problems.length - 40} more` : '') + `\n\n${problems.length} problem${problems.length === 1 ? '' : 's'}.`);
  process.exit(1);
}
console.log(`All good: ${ids.length} openings, ${count} lines, version ${version}.`);
