// The openings of the trainer, in the order of its menu. This list is the only place that names them: the app and the
// service worker both read it. Each has its opening-<id>.json.
//
// To add one: put the file next to this one, add its line here, raise the version (see sw.js), and run
//   node check-openings.js
// GitHub runs the same check on every push. Never change the id of an opening or a line: progress is saved under it.
const OPENINGS = [
  ['As White', [['london', 'London System'], ['italian', 'Italian Game'], ['italian-ng5', 'Italian with Ng5'], ['open-sicilian', 'Open Sicilian'], ['e4-others', '1.e4 against the rest']]],
  ['As Black against e4', [['dragon', 'Sicilian Dragon'], ['najdorf', 'Sicilian Najdorf'], ['sveshnikov', 'Sicilian Sveshnikov'], ['sicilian-e6', 'Sicilian with ...e6'], ['anti-sicilian', 'When White avoids the Sicilian']]],
  ['As Black against d4 and the rest', [['qgd', "Queen's Gambit Declined"], ['qgd-flank', 'Same setup against Nf3, c4, others']]]
];
const OPENING_IDS = OPENINGS.flatMap(([, list]) => list.map(([id]) => id));
