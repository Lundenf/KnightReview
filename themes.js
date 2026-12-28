// =========================================================================
// THEMES. Everything a theme controls lives in this file.
//
// To add one: copy a theme below, give it a new id and name, and change the 12 colors.
// Easier still: Settings > Make a theme in the app, which previews and checks it for you.
//
//   font     a name from FONTS     corners  0 (square) to 14 (round), in pixels
//   pieces   a name from PIECE_SETS     glow  true or false
//   boardChoice  true lets the user pick one of BOARDS in Settings
//   scene    optional, a name from SCENES: scenery, tab icons and wording for special themes
//   ending   optional, a name from ENDINGS: the backdrop when a game with a friend ends. Without one it is plain
//   motion   optional, 'retro': copies of a moving piece trail behind it, and pixels fly up where it lands (see motion.js)
//
// The 12 colors, as #rrggbb. Any that are missing or mistyped fall back to Retro's.
//   background  text  accent (buttons, headings)  highlight (best-move arrow, selection)
//   white  black (each side's name; with pixel pieces, also the pieces)
//   boardLight  boardDark  lastMove     good  warn  bad (move ratings)
//
// The rest is worked out from those 12 (see fullColors). A theme can still set any of them itself.
// =========================================================================
const THEMES = {
  retro: {
    name: 'Retro', font: 'terminal', corners: 2, pieces: 'pixel', glow: true, ending: 'terminal', motion: 'retro',
    colors: {
      background: '#0d0702', text: '#ffd9a8', accent: '#ffa552', highlight: '#4de1ff',
      white: '#ffc266', black: '#5dff92',
      boardLight: '#2b1a08', boardDark: '#100902', lastMove: '#5c4310',
      good: '#9be564', warn: '#ffd966', bad: '#ff8a75',
      dim: '#c98a4a', active: '#3a2008', line: '#5a3510', border: '#b86a24', evalWhite: '#ffa552'
    }
  },
  classic: {
    name: 'Classic', font: 'modern', corners: 8, pieces: 'classic', glow: false, boardChoice: true,
    colors: {
      background: '#262421', text: '#f5f5f5', accent: '#81b64c', highlight: '#6fd3c0',
      white: '#ffffff', black: '#b8b4af',
      boardLight: '#ebecd0', boardDark: '#779556', lastMove: '#f6f669',
      good: '#a3d16f', warn: '#f7c631', bad: '#ff8f80',
      dim: '#b8b4af', active: '#45413b', line: '#4a4641', border: '#6d675f', onAccent: '#16210b',
      lastMoveDark: '#baca2b', dot: '#00000047', arrow: '#81b64c',
      evalWhite: '#f0f0f0', evalBlack: '#1a1816', graph: '#f5f5f5'
    }
  },
  snowday: {
    name: 'Snow day', font: 'storybook', corners: 14, pieces: 'toys', glow: false, scene: 'snow',
    colors: {
      background: '#fffaf0', text: '#17344a', accent: '#c81f33', highlight: '#17649b',
      white: '#a81a2c', black: '#1d5140',
      boardLight: '#d3e8f3', boardDark: '#7db1cf', lastMove: '#ffdf85',
      good: '#1d6a4e', warn: '#855600', bad: '#b3182b',
      dim: '#41606f', active: '#d3e9f4', line: '#b9d5e3', border: '#6ea6c3', onAccent: '#ffffff',
      arrow: '#d5293d', arrowStripe: '#ffffff', evalWhite: 'repeating-linear-gradient(-32deg, #d3273a 0 11px, #ffffff 11px 22px)', evalBlack: '#1d5140',
      graph: '#17649b'
    }
  },
  kingdom: {
    name: 'Pixel kingdom', font: 'quest', corners: 0, pieces: 'court', glow: false, scene: 'kingdom', motion: 'retro',
    colors: {
      background: '#301e16', text: '#fbeed3', accent: '#f4b942', highlight: '#7ad3ff',
      white: '#ffe2a0', black: '#a3bcff',
      boardLight: '#d3c8ac', boardDark: '#84917a', lastMove: '#f3d264',
      good: '#9ddc74', warn: '#ffd15c', bad: '#ff9080',
      dim: '#d2b48f', active: '#54331f', line: '#5d3c28', border: '#96683f', lastMoveDark: '#cda63c',
      dot: '#1a1c3399', arrow: '#c9344a', evalWhite: '#efe3c6', evalBlack: '#3a4470'
    }
  },
  desktop95: {
    name: 'Desktop 95', font: 'desktop', corners: 0, pieces: 'desktop', glow: false, scene: 'desktop95', motion: 'retro',
    colors: {
      background: '#c0c0c0', text: '#000000', accent: '#000080', highlight: '#005050',
      white: '#000000', black: '#000000',
      boardLight: '#dfdfdf', boardDark: '#008080', lastMove: '#ffff80',
      good: '#005000', warn: '#5c3a00', bad: '#900000',
      dim: '#404040', active: '#dfdfdf', line: '#808080', border: '#808080', onAccent: '#ffffff', lastMoveDark: '#d8d800',
      dot: '#000080a6', arrow: '#e00000', evalWhite: '#ffffff', evalBlack: '#000000', graph: '#000080'
    }
  },
  newspaper: {
    name: 'Newspaper', font: 'book', corners: 0, pieces: 'classic', glow: false, ending: 'press',
    colors: {
      background: '#f3f2ee', text: '#1b1b1b', accent: '#1b1b1b', highlight: '#1f50b5',
      white: '#66655f', black: '#111111',
      boardLight: '#ece9de', boardDark: '#9d9c94', lastMove: '#ffe169',
      good: '#1d6b34', warn: '#855600', bad: '#bf1b1b',
      active: '#dddcd5', line: '#c6c5be', border: '#1b1b1b', lastMoveDark: '#dcb93a',
      dot: '#1f50b5b3', graph: '#6e6d66',
      evalWhite: '#ffffff', evalBlack: '#1b1b1b'
    }
  },
  midnight: {
    name: 'Midnight', font: 'modern', corners: 10, pieces: 'classic', glow: false, ending: 'stars',
    colors: {
      background: '#000000', text: '#e6e9f4', accent: '#8fa8ff', highlight: '#b552ee',
      white: '#ffffff', black: '#9aa3bd',
      boardLight: '#b4bdd8', boardDark: '#6574a3', lastMove: '#e3c878',
      good: '#86dca0', warn: '#f5cd5c', bad: '#ff9191',
      dim: '#98a1bb', lastMoveDark: '#bd9a4c', dot: '#00000059', arrow: '#4320a8',
      evalWhite: '#ccd3e8', evalBlack: '#3a4260'
    }
  },
  walnut: {
    name: 'Walnut library', font: 'book', corners: 4, pieces: 'classic', glow: false, ending: 'shelf',
    colors: {
      background: '#2a1710', text: '#f6e7cf', accent: '#d9a45b', highlight: '#8fd0b4',
      white: '#fff1da', black: '#e0905f',
      boardLight: '#ecd3a6', boardDark: '#a8683c', lastMove: '#e9c04f',
      good: '#a9cf7c', warn: '#f0c654', bad: '#ff9a80',
      dim: '#c4ab8d', lastMoveDark: '#c9942c', dot: '#0d4a37a6', arrow: '#0d4a37', evalWhite: '#f3e2c0', evalBlack: '#7a4b2e'
    }
  }
};

// Scenes turn a theme into a whole look. Each has a stylesheet, scene-<name>.css, loaded only when it is used.
//   icons  replace the tab and tool icons (24 x 24 line drawings)     words  replace the coach's comment for a move rating
//   sounds  replace the sounds. Each is a list of notes: [wave, start pitch, end pitch, when, how long, how loud], in Hz and seconds
const SCENES = {
  // The icons are 16 x 16 pixel drawings in 16 colors
  desktop95: {
    icons: {
      'list': '<g stroke="none" shape-rendering="crispEdges" transform="scale(1.5)"><path fill="#000000" d="M2 1h5v1h-5zM1 2h1v1h-1zM7 2h1v1h-1zM1 3h1v1h-1zM7 3h7v1h-7zM1 4h1v1h-1zM13 4h1v1h-1zM1 5h1v1h-1zM13 5h1v1h-1zM1 6h1v1h-1zM13 6h1v1h-1zM1 7h1v1h-1zM13 7h1v1h-1zM1 8h1v1h-1zM5 8h3v1h-3zM13 8h1v1h-1zM1 9h1v1h-1zM6 9h3v1h-3zM13 9h1v1h-1zM1 10h1v1h-1zM5 10h4v1h-4zM13 10h1v1h-1zM1 11h1v1h-1zM4 11h6v1h-6zM13 11h1v1h-1zM1 12h1v1h-1zM13 12h1v1h-1zM1 13h1v1h-1zM13 13h1v1h-1zM1 14h13v1h-13z"/><path fill="#ffff00" d="M2 2h5v1h-5zM2 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM3 4h1v1h-1zM5 4h1v1h-1zM7 4h6v1h-6zM2 5h1v1h-1zM4 5h1v1h-1zM6 5h1v1h-1zM8 5h1v1h-1zM10 5h1v1h-1zM12 5h1v1h-1zM3 6h1v1h-1zM5 6h1v1h-1zM7 6h1v1h-1zM9 6h1v1h-1zM11 6h2v1h-2zM2 7h1v1h-1zM4 7h1v1h-1zM6 7h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM12 7h1v1h-1zM3 8h1v1h-1zM9 8h1v1h-1zM11 8h2v1h-2zM2 9h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM12 9h1v1h-1zM3 10h1v1h-1zM9 10h1v1h-1zM11 10h2v1h-2zM2 11h1v1h-1zM10 11h1v1h-1zM12 11h1v1h-1zM3 12h1v1h-1zM5 12h1v1h-1zM7 12h1v1h-1zM9 12h1v1h-1zM11 12h2v1h-2zM2 13h11v1h-11z"/><path fill="#ffffff" d="M3 3h1v1h-1zM5 3h1v1h-1zM2 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM3 5h1v1h-1zM5 5h1v1h-1zM7 5h1v1h-1zM9 5h1v1h-1zM11 5h1v1h-1zM2 6h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM3 7h1v1h-1zM5 7h1v1h-1zM7 7h1v1h-1zM9 7h1v1h-1zM11 7h1v1h-1zM2 8h1v1h-1zM4 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM3 9h1v1h-1zM5 9h1v1h-1zM9 9h1v1h-1zM11 9h1v1h-1zM2 10h1v1h-1zM4 10h1v1h-1zM10 10h1v1h-1zM3 11h1v1h-1zM11 11h1v1h-1zM2 12h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM8 12h1v1h-1zM10 12h1v1h-1z"/></g>',
      'sparkles': '<g stroke="none" shape-rendering="crispEdges" transform="scale(1.5)"><path fill="#000000" d="M0 0h11v1h-11zM0 1h1v1h-1zM10 1h1v1h-1zM0 2h1v1h-1zM10 2h1v1h-1zM0 3h1v1h-1zM6 3h5v1h-5zM0 4h1v1h-1zM5 4h1v1h-1zM10 4h2v1h-2zM0 5h1v1h-1zM4 5h1v1h-1zM11 5h2v1h-2zM0 6h1v1h-1zM4 6h1v1h-1zM12 6h1v1h-1zM0 7h1v1h-1zM4 7h1v1h-1zM11 7h2v1h-2zM0 8h1v1h-1zM4 8h1v1h-1zM11 8h2v1h-2zM0 9h1v1h-1zM5 9h1v1h-1zM11 9h1v1h-1zM0 10h1v1h-1zM6 10h7v1h-7zM0 11h8v1h-8zM10 11h1v1h-1zM13 11h1v1h-1zM11 12h1v1h-1zM14 12h1v1h-1zM12 13h1v1h-1zM15 13h1v1h-1zM13 14h2v1h-2z"/><path fill="#ffffff" d="M1 1h2v1h-2zM5 1h2v1h-2zM9 1h1v1h-1zM1 2h2v1h-2zM5 2h2v1h-2zM9 2h1v1h-1zM3 3h3v1h-3zM3 4h2v1h-2zM1 5h2v1h-2zM7 5h1v1h-1zM1 6h2v1h-2zM6 6h1v1h-1zM3 7h1v1h-1zM3 8h1v1h-1zM1 9h2v1h-2zM1 10h2v1h-2zM5 10h1v1h-1z"/><path fill="#000080" d="M3 1h2v1h-2zM7 1h2v1h-2zM3 2h2v1h-2zM7 2h2v1h-2zM1 3h2v1h-2zM1 4h2v1h-2zM3 5h1v1h-1zM3 6h1v1h-1zM1 7h2v1h-2zM1 8h2v1h-2zM3 9h2v1h-2zM3 10h2v1h-2z"/><path fill="#00ffff" d="M6 4h4v1h-4zM5 5h2v1h-2zM8 5h3v1h-3zM5 6h1v1h-1zM7 6h5v1h-5zM5 7h6v1h-6zM5 8h6v1h-6zM6 9h5v1h-5z"/><path fill="#ffff00" d="M11 11h2v1h-2zM12 12h2v1h-2zM13 13h2v1h-2z"/></g>',
      'target': '<g stroke="none" shape-rendering="crispEdges" transform="scale(1.5)"><path fill="#000000" d="M5 0h5v1h-5zM3 1h2v1h-2zM10 1h2v1h-2zM2 2h1v1h-1zM12 2h1v1h-1zM1 3h1v1h-1zM13 3h1v1h-1zM1 4h1v1h-1zM13 4h1v1h-1zM0 5h1v1h-1zM14 5h1v1h-1zM0 6h1v1h-1zM14 6h1v1h-1zM0 7h1v1h-1zM7 7h1v1h-1zM14 7h1v1h-1zM0 8h1v1h-1zM8 8h1v1h-1zM14 8h1v1h-1zM0 9h1v1h-1zM9 9h1v1h-1zM14 9h1v1h-1zM1 10h1v1h-1zM10 10h1v1h-1zM13 10h1v1h-1zM1 11h1v1h-1zM11 11h1v1h-1zM13 11h1v1h-1zM2 12h1v1h-1zM12 12h4v1h-4zM3 13h2v1h-2zM10 13h3v1h-3zM15 13h1v1h-1zM5 14h5v1h-5zM12 14h1v1h-1zM15 14h1v1h-1zM12 15h4v1h-4z"/><path fill="#ff0000" d="M5 1h5v1h-5zM3 2h9v1h-9zM2 3h3v1h-3zM10 3h3v1h-3zM2 4h2v1h-2zM11 4h2v1h-2zM1 5h2v1h-2zM6 5h3v1h-3zM12 5h2v1h-2zM1 6h2v1h-2zM5 6h5v1h-5zM12 6h2v1h-2zM1 7h2v1h-2zM5 7h2v1h-2zM8 7h2v1h-2zM12 7h2v1h-2zM1 8h2v1h-2zM5 8h3v1h-3zM9 8h1v1h-1zM12 8h2v1h-2zM1 9h2v1h-2zM6 9h3v1h-3zM12 9h2v1h-2zM2 10h2v1h-2zM11 10h2v1h-2zM2 11h3v1h-3zM10 11h1v1h-1zM12 11h1v1h-1zM3 12h9v1h-9zM5 13h5v1h-5z"/><path fill="#ffffff" d="M5 3h5v1h-5zM4 4h7v1h-7zM3 5h3v1h-3zM9 5h3v1h-3zM3 6h2v1h-2zM10 6h2v1h-2zM3 7h2v1h-2zM10 7h2v1h-2zM3 8h2v1h-2zM10 8h2v1h-2zM3 9h3v1h-3zM10 9h2v1h-2zM4 10h6v1h-6zM5 11h5v1h-5z"/><path fill="#ffff00" d="M13 13h2v1h-2zM13 14h2v1h-2z"/></g>',
      'bar-chart-3': '<g stroke="none" shape-rendering="crispEdges" transform="scale(1.5)"><path fill="#000000" d="M0 0h15v1h-15zM0 1h1v1h-1zM14 1h1v1h-1zM0 2h15v1h-15zM0 3h1v1h-1zM14 3h1v1h-1zM0 4h1v1h-1zM11 4h1v1h-1zM14 4h1v1h-1zM0 5h1v1h-1zM11 5h1v1h-1zM14 5h1v1h-1zM0 6h1v1h-1zM7 6h1v1h-1zM11 6h1v1h-1zM14 6h1v1h-1zM0 7h1v1h-1zM7 7h1v1h-1zM11 7h1v1h-1zM14 7h1v1h-1zM0 8h1v1h-1zM4 8h1v1h-1zM7 8h1v1h-1zM11 8h1v1h-1zM14 8h1v1h-1zM0 9h1v1h-1zM4 9h1v1h-1zM7 9h1v1h-1zM11 9h1v1h-1zM14 9h1v1h-1zM0 10h1v1h-1zM4 10h1v1h-1zM7 10h1v1h-1zM11 10h1v1h-1zM14 10h1v1h-1zM0 11h1v1h-1zM4 11h1v1h-1zM7 11h1v1h-1zM11 11h1v1h-1zM14 11h1v1h-1zM0 12h1v1h-1zM2 12h11v1h-11zM14 12h1v1h-1zM0 13h1v1h-1zM14 13h1v1h-1zM0 14h15v1h-15z"/><path fill="#000080" d="M1 1h11v1h-11z"/><path fill="#c0c0c0" d="M12 1h2v1h-2z"/><path fill="#ffffff" d="M1 3h13v1h-13zM1 4h8v1h-8zM12 4h2v1h-2zM1 5h8v1h-8zM12 5h2v1h-2zM1 6h4v1h-4zM8 6h1v1h-1zM12 6h2v1h-2zM1 7h4v1h-4zM8 7h1v1h-1zM12 7h2v1h-2zM1 8h1v1h-1zM8 8h1v1h-1zM12 8h2v1h-2zM1 9h1v1h-1zM8 9h1v1h-1zM12 9h2v1h-2zM1 10h1v1h-1zM8 10h1v1h-1zM12 10h2v1h-2zM1 11h1v1h-1zM8 11h1v1h-1zM12 11h2v1h-2zM1 12h1v1h-1zM13 12h1v1h-1zM1 13h13v1h-13z"/><path fill="#ff0000" d="M9 4h2v1h-2zM9 5h2v1h-2zM9 6h2v1h-2zM9 7h2v1h-2zM9 8h2v1h-2zM9 9h2v1h-2zM9 10h2v1h-2zM9 11h2v1h-2z"/><path fill="#ffff00" d="M5 6h2v1h-2zM5 7h2v1h-2zM5 8h2v1h-2zM5 9h2v1h-2zM5 10h2v1h-2zM5 11h2v1h-2z"/><path fill="#0000ff" d="M2 8h2v1h-2zM2 9h2v1h-2zM2 10h2v1h-2zM2 11h2v1h-2z"/></g>',
      'lightbulb': '<g stroke="none" shape-rendering="crispEdges" transform="scale(1.5)"><path fill="#000000" d="M5 0h5v1h-5zM3 1h2v1h-2zM10 1h2v1h-2zM2 2h1v1h-1zM12 2h1v1h-1zM2 3h1v1h-1zM12 3h1v1h-1zM1 4h1v1h-1zM13 4h1v1h-1zM1 5h1v1h-1zM13 5h1v1h-1zM1 6h1v1h-1zM13 6h1v1h-1zM2 7h1v1h-1zM12 7h1v1h-1zM2 8h1v1h-1zM12 8h1v1h-1zM3 9h1v1h-1zM11 9h1v1h-1zM4 10h1v1h-1zM10 10h1v1h-1zM4 11h1v1h-1zM10 11h1v1h-1zM4 12h1v1h-1zM10 12h1v1h-1zM4 13h1v1h-1zM10 13h1v1h-1zM5 14h1v1h-1zM9 14h1v1h-1zM6 15h3v1h-3z"/><path fill="#ffff00" d="M5 1h5v1h-5zM3 2h4v1h-4zM8 2h4v1h-4zM3 3h3v1h-3zM8 3h4v1h-4zM2 4h3v1h-3zM7 4h6v1h-6zM2 5h3v1h-3zM6 5h7v1h-7zM2 6h11v1h-11zM3 7h9v1h-9zM3 8h9v1h-9zM4 9h7v1h-7zM5 10h5v1h-5z"/><path fill="#ffffff" d="M7 2h1v1h-1zM6 3h2v1h-2zM5 4h2v1h-2zM5 5h1v1h-1z"/><path fill="#c0c0c0" d="M5 11h3v1h-3zM5 13h3v1h-3z"/><path fill="#808080" d="M8 11h2v1h-2zM5 12h5v1h-5zM8 13h2v1h-2zM6 14h3v1h-3z"/></g>',
      'repeat': '<g stroke="none" shape-rendering="crispEdges" transform="scale(1.5)"><path fill="#000000" d="M11 1h1v1h-1zM11 2h2v1h-2zM2 3h12v1h-12zM2 4h13v1h-13zM2 5h2v1h-2zM11 5h3v1h-3zM2 6h2v1h-2zM11 6h2v1h-2zM2 7h2v1h-2zM11 7h1v1h-1zM4 8h1v1h-1zM12 8h2v1h-2zM3 9h2v1h-2zM12 9h2v1h-2zM2 10h3v1h-3zM12 10h2v1h-2zM1 11h13v1h-13zM2 12h12v1h-12zM3 13h2v1h-2zM4 14h1v1h-1z"/></g>',
      'arrow-left': '<g stroke="none" shape-rendering="crispEdges" transform="scale(1.5)"><path fill="#000000" d="M7 3h2v1h-2zM6 4h3v1h-3zM5 5h4v1h-4zM4 6h11v1h-11zM3 7h12v1h-12zM2 8h13v1h-13zM3 9h12v1h-12zM4 10h11v1h-11zM5 11h4v1h-4zM6 12h3v1h-3zM7 13h2v1h-2z"/></g>',
      'arrow-right': '<g stroke="none" shape-rendering="crispEdges" transform="scale(1.5)"><path fill="#000000" d="M7 3h2v1h-2zM7 4h3v1h-3zM7 5h4v1h-4zM1 6h11v1h-11zM1 7h12v1h-12zM1 8h13v1h-13zM1 9h12v1h-12zM1 10h11v1h-11zM7 11h4v1h-4zM7 12h3v1h-3zM7 13h2v1h-2z"/></g>',
      'ellipsis': '<g stroke="none" shape-rendering="crispEdges" transform="scale(1.5)"><path fill="#000000" d="M0 0h16v1h-16zM0 1h1v1h-1zM15 1h1v1h-1zM0 2h1v1h-1zM15 2h1v1h-1zM0 3h1v1h-1zM15 3h1v1h-1zM0 4h1v1h-1zM15 4h1v1h-1zM0 5h1v1h-1zM5 5h1v1h-1zM15 5h1v1h-1zM0 6h1v1h-1zM15 6h1v1h-1zM0 7h1v1h-1zM15 7h1v1h-1zM0 8h1v1h-1zM15 8h1v1h-1zM0 9h1v1h-1zM15 9h1v1h-1zM0 10h1v1h-1zM15 10h1v1h-1zM0 11h1v1h-1zM15 11h1v1h-1zM0 12h1v1h-1zM15 12h1v1h-1zM0 13h1v1h-1zM3 13h10v1h-10zM15 13h1v1h-1zM0 14h1v1h-1zM15 14h1v1h-1zM0 15h16v1h-16z"/><path fill="#008080" d="M1 1h7v1h-7zM1 2h5v1h-5zM7 2h1v1h-1zM1 3h4v1h-4zM1 4h3v1h-3zM1 5h2v1h-2zM1 6h1v1h-1zM13 8h2v1h-2zM13 9h2v1h-2zM13 10h2v1h-2zM13 11h2v1h-2zM13 12h2v1h-2zM13 13h2v1h-2zM14 14h1v1h-1z"/><path fill="#000080" d="M8 1h7v1h-7zM9 2h6v1h-6zM10 3h5v1h-5zM11 4h4v1h-4zM12 5h3v1h-3zM12 6h3v1h-3zM13 7h2v1h-2zM1 9h1v1h-1zM4 9h2v1h-2zM1 10h4v1h-4zM1 11h3v1h-3zM1 12h2v1h-2zM1 13h2v1h-2zM1 14h1v1h-1z"/><path fill="#ffffff" d="M6 2h1v1h-1zM8 2h1v1h-1zM5 3h5v1h-5zM4 4h7v1h-7zM3 5h2v1h-2zM6 5h4v1h-4zM11 5h1v1h-1zM2 6h8v1h-8zM11 6h1v1h-1zM1 7h10v1h-10zM12 7h1v1h-1zM1 8h10v1h-10zM12 8h1v1h-1zM2 9h2v1h-2zM6 9h5v1h-5zM12 9h1v1h-1zM5 10h6v1h-6zM12 10h1v1h-1zM4 11h7v1h-7zM12 11h1v1h-1zM3 12h10v1h-10zM2 14h12v1h-12z"/><path fill="#c0c0c0" d="M10 5h1v1h-1zM10 6h1v1h-1zM11 7h1v1h-1zM11 8h1v1h-1zM11 9h1v1h-1zM11 10h1v1h-1zM11 11h1v1h-1z"/></g>'
    },
    words: {
      brilliant: move => `${move} is brilliant! Saved to your permanent files.`,
      great: move => `${move} was the only good option in the menu. You found it!`,
      mistake: () => 'This move performed an illegal operation. Try finding a stronger one!',
      miss: (move, best) => `You have an unread message. ${best ? `It says ${best} would have won a strong advantage.` : 'It says there was a much stronger move.'}`,
      blunder: (move, best) => `This position has stopped responding. ${best ? `${best} kept it running.` : ''}`
    },
    sounds: {
      move: [['square', 1100, 900, 0, .018, .05], ['triangle', 300, 180, 0, .04, .16]],
      capture: [['square', 900, 700, 0, .02, .06], ['square', 600, 420, .035, .03, .06], ['triangle', 220, 110, .03, .07, .18]],
      check: [['triangle', 880, 880, 0, .5, .14], ['sine', 1320, 1320, 0, .35, .07]],
      brilliant: [['triangle', 392, 392, 0, .5, .09], ['triangle', 523, 523, .14, .5, .09], ['triangle', 659, 659, .28, .5, .09], ['triangle', 988, 988, .42, .9, .1], ['sine', 262, 262, .42, .9, .1]],
      error: [['triangle', 330, 330, 0, .35, .14], ['triangle', 247, 247, 0, .45, .14], ['sine', 124, 124, 0, .4, .12]]
    }
  },
  snow: {
    icons: {
      'list': '<path d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C9 8 6.500 7 6.500 5S10 2.500 12 8c2-5.500 5.500-5 5.500-3S15 8 12 8"/>',
      'sparkles': '<path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z"/>',
      'target': '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4M12 5V3"/>',
      'bar-chart-3': '<path d="M12 2l5 6h-3l5 6h-4l4 5H5l4-5H5l5-6H7zM12 19v3"/>'
    },
    words: {
      brilliant: move => `${move} is brilliant! That one goes on top of the tree.`,
      mistake: () => 'That one goes on the naughty list. Try finding a stronger move!',
      miss: (move, best) => `You left a present unopened. ${best ? `${best} would have won a strong advantage.` : 'There was a much stronger move.'}`,
      blunder: (move, best) => `A lump of coal for that one. ${best ? `${best} kept things together.` : ''}`
    }
  },
  kingdom: {
    icons: {
      'list': '<path d="M6 4h12v13a3 3 0 0 0 3 3H9a3 3 0 0 1-3-3zM6 4a2.500 2.500 0 0 0-3 2.500V8h3M10 8h5M10 12h5"/>',
      'sparkles': '<path d="M4 3l13 13M4 3v3l11 11M20 3L7 16M20 3v3L9 17M14 19l5-5M10 19l-5-5M17 17l3.500 3.500M7 17l-3.500 3.500"/>',
      'target': '<path d="M12 3l8 2v6c0 5-3 8-8 10-5-2-8-5-8-10V5zM12 3v18M4 11h16"/>',
      'bar-chart-3': '<path d="M3 7l4 5 5-7 5 7 4-5-2 12H5z"/>',
      'lightbulb': '<path d="M9.500 12h5L13 21h-2zM12 2c3 3 4 5 2.500 8h-5C8 7 10 6 12 2"/>'
    },
    words: {
      brilliant: move => `${move} is brilliant! The bards will sing of this one.`,
      great: move => `${move} was the only move to hold the field. Well fought!`,
      mistake: () => 'Your guard slipped. Find a stronger move, brave knight!',
      miss: (move, best) => `The gate stood open. ${best ? `${best} would have stormed it.` : 'There was a much stronger move.'}`,
      blunder: (move, best) => `The castle is breached! ${best ? `${best} would have held the wall.` : ''}`
    },
    sounds: {
      move: [['triangle', 210, 90, 0, .07, .2], ['square', 95, 60, 0, .04, .05]],
      capture: [['square', 1250, 820, 0, .05, .05], ['square', 1870, 1400, .03, .16, .035], ['sawtooth', 220, 70, 0, .09, .1]],
      check: [['square', 392, 392, 0, .11, .05], ['square', 587, 587, .12, .24, .05]],
      brilliant: [['square', 523, 523, 0, .08, .05], ['square', 523, 523, .1, .05, .05], ['square', 659, 659, .16, .1, .05], ['square', 784, 784, .27, .3, .05], ['triangle', 262, 262, .27, .3, .12]],
      error: [['square', 147, 139, 0, .12, .06], ['square', 104, 92, .13, .2, .06]]
    }
  }
};

// Backdrops for the screen at the end of a game with a friend (drawn in section 9 of styles.css). Scenes bring their own.
const ENDINGS = ['terminal', 'press', 'stars', 'shelf'];

// Board colors offered by themes with boardChoice
const BOARDS = {
  green: {},
  wood: { boardLight: '#f0d9b5', boardDark: '#b58863', lastMove: '#f7ec74', lastMoveDark: '#d9b63f' },
  blue: { boardLight: '#dee3e6', boardDark: '#8ca2ad', lastMove: '#c8e6f7', lastMoveDark: '#6da5c7' },
  emerald: { boardLight: '#d7e5d2', boardDark: '#527c5a', lastMove: '#e9f27a', lastMoveDark: '#93ba4d' }
};

// head: an optional second font for headings. size: normal text. tiny: board coordinates and side tabs. Both are tuned so every screen still fits.
const FONTS = {
  terminal: { label: 'Terminal', css: 'VT323, monospace', web: 'VT323', size: 19, tiny: 14, bold: 400 },
  modern: { label: 'Modern', css: "Inter, -apple-system, system-ui, sans-serif", web: 'Inter:wght@400;600;800', size: 15, tiny: 10, bold: 800 },
  tech: { label: 'Tech', css: "'Share Tech Mono', monospace", web: 'Share+Tech+Mono', size: 15, tiny: 10, bold: 400 },
  rounded: { label: 'Rounded', css: 'Nunito, system-ui, sans-serif', web: 'Nunito:wght@400;800', size: 15, tiny: 10, bold: 800 },
  storybook: { label: 'Storybook', css: 'Nunito, system-ui, sans-serif', head: 'Grandstander, Nunito, sans-serif', web: 'Nunito:wght@400;800&family=Grandstander:wght@800', size: 15, tiny: 10, bold: 800 },
  quest: { label: 'Quest', css: 'VT323, monospace', head: "'Jacquard 24', VT323, monospace", web: 'VT323&family=Jacquard+24', size: 19, tiny: 14, bold: 400 },
  desktop: { label: 'Desktop', css: "'Desktop Sans', 'Desktop Sans More', Arimo, Arial, sans-serif", web: 'Arimo:wght@400;700', size: 14.667, tiny: 11, bold: 700 },
  book: { label: 'Book', css: 'Georgia, serif', size: 14, tiny: 10, bold: 700 }
};

// A piece set is one of:
//   image: one picture with 6 columns (k q b n r p) and 2 rows (white, black), or
//   12 SVGs (wp, bp, ...) that have their own colors, or 6 pieces (p, r, n, b, q, k) drawn in the theme's colors:
//     pixel sprites, 13 x 13 marks each, or
//     line drawings on a 45 x 45 grid: [backing, outline, fine lines, solid dots]. No backing means the outline is filled.
//   weight: outline and fine line thickness. solid: always show the dark backing (otherwise only on boards that need it).
//   dark: main color of Black's pieces when they have their own colors, to check they show up on the board.
//   colors: used when the set is picked in Settings, in place of the theme's white and black.
const PIECE_SETS = {
  classic: {
    label: 'Classic', dark: '#232323',
  wp: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#fff" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  bp: `<svg viewBox="0 0 45 45" class="piece-svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#232323" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round"/><path d="M18 14c1-1.5 3-2 4.5-2" fill="none" stroke="#666" stroke-width="1.2" stroke-linecap="round"/></svg>`,
  wr: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#fff" fill-rule="evenodd" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" stroke-linecap="butt"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke-linejoin="miter"/></g></svg>`,
  br: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#232323" fill-rule="evenodd" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z" stroke-linecap="butt"/><path d="M14 29.5v-13h17v13H14z" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z" stroke-linecap="butt"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke="#888" stroke-width="1" stroke-linejoin="miter"/></g></svg>`,
  wn: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="#fff"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="#fff"/><circle cx="15" cy="15.5" r="0.8" fill="#1a1a1a"/><path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0z" fill="#1a1a1a"/></g></svg>`,
  bn: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="#232323"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="#232323"/><path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0z" fill="#d4d4d4" stroke="#d4d4d4"/><path d="M15 15.5a.5 1.5 30 1 1-.866-.5.5 1.5 30 0 1 .866.5z" fill="#d4d4d4" stroke="#d4d4d4"/><path d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z" fill="#7a7a7a" stroke="none"/></g></svg>`,
  wb: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><g fill="#fff" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-linejoin="miter"/></g></svg>`,
  bb: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#232323" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#c0c0c0" stroke-linejoin="miter"/></g></svg>`,
  wq: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#fff" fill-rule="evenodd" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0zm12.5-4.5a2 2 0 1 1 4 0 2 2 0 1 1-4 0zM33 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0zM14 9a2 2 0 1 1 4 0 2 2 0 1 1-4 0zm13 0a2 2 0 1 1 4 0 2 2 0 1 1-4 0z"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/></g></svg>`,
  bq: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="#232323" fill-rule="evenodd" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#232323" stroke="#0f0f0f"><circle cx="6" cy="12" r="2.75"/><circle cx="14" cy="9" r="2.75"/><circle cx="22.5" cy="8" r="2.75"/><circle cx="31" cy="9" r="2.75"/><circle cx="39" cy="12" r="2.75"/></g><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11 38.5a35 35 1 0 0 23 0" fill="none" stroke-linecap="butt"/><path d="M11 29a35 35 1 0 1 23 0m-21.5 2.5h20m-21 3a35 35 1 0 0 22 0m-23 3a35 35 1 0 0 24 0" fill="none" stroke="#999" stroke-width="1"/></g></svg>`,
  wk: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#1a1a1a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#fff" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#fff"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g></svg>`,
  bk: `<svg viewBox="0 0 45 45" class="piece-svg"><g fill="none" fill-rule="evenodd" stroke="#0f0f0f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#232323" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#232323"/><path d="M20 8h5" stroke-linejoin="miter"/><path d="M32 29.5s8.5-4 6.03-9.65C34.15 14 25 18 22.5 24.5l.01 2.1-.01-2.1C20 18 9.906 14 6.997 19.85c-2.497 5.65 4.853 9 4.853 9M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#999" stroke-width="1"/></g></svg>`
  },
  pixel: {
    label: 'Pixel',
    p: `
      .............
      .............
      .....###.....
      ....#####....
      ....#####....
      .....###.....
      ....#####....
      .....###.....
      .....###.....
      ....#####....
      ...#######...
      ..#########..
      ..#########..`,
    r: `
      .............
      ..##.###.##..
      ..##.###.##..
      ..#########..
      ...#######...
      ....#####....
      ....##.##....
      ....##.##....
      ....#####....
      ....#####....
      ...#######...
      ..#########..
      ..#########..`,
    n: `
      .............
      .....##......
      ....#####....
      ...##.####...
      ..#########..
      .##########..
      .###..#####..
      ......#####..
      .....#####...
      ....######...
      ...#######...
      ..#########..
      ..#########..`,
    b: `
      ......#......
      .....###.....
      ....##.##....
      ...##.####...
      ...#.#####...
      ...#######...
      ....#####....
      .....###.....
      .....###.....
      ....#####....
      ...#######...
      ..#########..
      ..#########..`,
    q: `
      .............
      .#...#.#...#.
      .#...#.#...#.
      .##..#.#..##.
      .##.##.##.##.
      .###########.
      ..#########..
      ..#########..
      ...#######...
      ....#####....
      ...#######...
      ..#########..
      ..#########..`,
    k: `
      ......#......
      ....#####....
      ......#......
      ..###.#.###..
      .#####.#####.
      .###########.
      .####.#.####.
      ..####.####..
      ...#######...
      ....#####....
      ...#######...
      ..#########..
      ..#########..`
  },
  toys: { label: 'Painted toys', dark: '#1d5140', image: 'pieces-toys.webp' },
  court: { label: 'Royal court', dark: '#454f7c', image: 'pieces-kingdom.webp', size: '99%', lift: '0%' },
  desktop: { label: 'Desktop', dark: '#383838', image: 'pieces-desktop95.webp', size: '94%', lift: '0%' },
  circuit: {
    label: 'Light circuit', weight: [1.9, 1], solid: true, colors: { white: '#ff9d2e', black: '#35e6ff', arrow: '#ffffff' },
    p: [
      '',
      'M22.5 11L28 14V20L25 22L29 34H16L20 22L17 20V14ZM10 40H35V37L31 34H14L10 37Z',
      'M22.5 25V34',
      'M20.5 15h4v4h-4Z'
    ],
    r: [
      '',
      'M12 9H17V13H20V9H25V13H28V9H33V17L30 20V34H15V20L12 17ZM10 40H35V37L31 34H14L10 37Z',
      'M19.5 34V23H25.5V34M15 20H30',
      'M21 26.5h3v3h-3Z'
    ],
    n: [
      '',
      'M15 34V28L22 21L14 24L10 20L18 10V5L25 9L32 17V34ZM10 40H35V37L31 34H14L10 37Z',
      'M27 34V19L23 14M20 34V29L27 24',
      'M18 13h3v3h-3Z'
    ],
    b: [
      '',
      'M22.5 5L30 15V21L26 25L29 34H16L19 25L15 21V15ZM10 40H35V37L31 34H14L10 37Z',
      'M26 10L20.5 18M22.5 34V22M19 25H26',
      'M21 20.5h3v3h-3Z'
    ],
    q: [
      '',
      'M8 11L16 20L17 7L22.5 17L28 7L29 20L37 11L31 34H14ZM10 40H35V37L31 34H14L10 37Z',
      'M22.5 34V24M17 34V28L22.5 24L28 28V34',
      'M20.5 21h4v4h-4ZM6.5 8h3v3h-3ZM15.5 4h3v3h-3ZM26.5 4h3v3h-3ZM35.5 8h3v3h-3Z'
    ],
    k: [
      '',
      'M21 3H24V7H28V10H24V14H32L36 20L30 34H15L9 20L13 14H21V10H17V7H21ZM10 40H35V37L31 34H14L10 37Z',
      'M22.5 34V20M15 21L19 27V34M30 21L26 27V34',
      'M20.5 17h4v4h-4Z'
    ]
  },
  wire: {
    label: 'Wireframe', weight: [1.15, .7],
    p: [
      'M21 10L18.5 12L17 15L18.5 19L19.5 21L14.5 33L11.5 37a11 3.3 0 0 0 22 0L33.5 37L30.5 33L25.5 21L26.5 19L28 15L26.5 12L24 10Z',
      'M21 10L18.5 12L17 15L18.5 19L19.5 21L14.5 33L11.5 37M24 10L26.5 12L28 15L26.5 19L25.5 21L30.5 33L33.5 37M17 15a5.5 1.6 0 1 0 11 0a5.5 1.6 0 1 0 -11 0M19.5 21a3 0.9 0 1 0 6 0a3 0.9 0 1 0 -6 0M14.5 33a8 2.4 0 1 0 16 0a8 2.4 0 1 0 -16 0M11.5 37a11 3.3 0 1 0 22 0a11 3.3 0 1 0 -22 0',
      'M21.8 10.4L20.7 13.1L20 16.5L20.7 20.1L21.1 21.8L18.9 35.1L17.6 39.9M23.2 10.4L24.3 13.1L25 16.5L24.3 20.1L23.9 21.8L26.1 35.1L27.4 39.9',
      ''
    ],
    r: [
      'M13.5 8L13.5 17L16.5 19L16.5 26L14.5 33L11.5 37a11 3.3 0 0 0 22 0L33.5 37L30.5 33L28.5 26L28.5 19L31.5 17L31.5 8Z',
      'M13.5 11L13.5 17L16.5 19L16.5 26L14.5 33L11.5 37M31.5 11L31.5 17L28.5 19L28.5 26L30.5 33L33.5 37M13.5 11a9 2.7 0 1 0 18 0a9 2.7 0 1 0 -18 0M13.5 17a9 2.7 0 1 0 18 0a9 2.7 0 1 0 -18 0M16.5 19a6 1.8 0 1 0 12 0a6 1.8 0 1 0 -12 0M16.5 26a6 1.8 0 1 0 12 0a6 1.8 0 1 0 -12 0M14.5 33a8 2.4 0 1 0 16 0a8 2.4 0 1 0 -16 0M11.5 37a11 3.3 0 1 0 22 0a11 3.3 0 1 0 -22 0M13.5 11V7M18 13V9M27 13V9M31.5 11V7',
      'M18.4 13.4L18.4 19.4L19.8 20.6L19.8 27.6L18.9 35.1L17.6 39.9M26.6 13.4L26.6 19.4L25.2 20.6L25.2 27.6L26.1 35.1L27.4 39.9',
      ''
    ],
    n: [
      'M16 33V28L22 21L14 24L10 20L18 10V5L27 8L34 16V31L30 33ZM14.5 33L11.5 37a11 3.3 0 0 0 22 0L33.5 37L30.5 33Z',
      'M16 33V28L22 21L14 24L10 20L18 10V5L25 9L30 17V33M20 5L27 8L34 16V31L30 33M18 5L20 5M25 9L27 8M30 17L34 16M14.5 33L11.5 37M30.5 33L33.5 37M14.5 33a8 2.4 0 1 0 16 0a8 2.4 0 1 0 -16 0M11.5 37a11 3.3 0 1 0 22 0a11 3.3 0 1 0 -22 0',
      'M18 10L25 9M22 21L30 17M10 20L22 15L25 9M16 28L30 25',
      ''
    ],
    b: [
      'M22 6L18.5 11L16 16L18.5 21L19.5 23L14.5 33L11.5 37a11 3.3 0 0 0 22 0L33.5 37L30.5 33L25.5 23L26.5 21L29 16L26.5 11L23 6Z',
      'M22 7L18.5 11L16 16L18.5 21L19.5 23L14.5 33L11.5 37M23 7L26.5 11L29 16L26.5 21L25.5 23L30.5 33L33.5 37M16 16a6.5 1.9 0 1 0 13 0a6.5 1.9 0 1 0 -13 0M19.5 23a3 0.9 0 1 0 6 0a3 0.9 0 1 0 -6 0M14.5 33a8 2.4 0 1 0 16 0a8 2.4 0 1 0 -16 0M11.5 37a11 3.3 0 1 0 22 0a11 3.3 0 1 0 -22 0M22.5 7V4M25 10L20 16',
      'M22.3 7.1L20.7 12.1L19.6 17.7L20.7 22.1L21.1 23.8L18.9 35.1L17.6 39.9M22.7 7.1L24.3 12.1L25.4 17.7L24.3 22.1L23.9 23.8L26.1 35.1L27.4 39.9',
      ''
    ],
    q: [
      'M13.5 17L10 8L17 14L18 5L22.5 13L27 5L28 14L35 8L31.5 17ZM13.5 17L18 23L18.5 26L14.5 33L11.5 37a11 3.3 0 0 0 22 0L33.5 37L30.5 33L26.5 26L27 23L31.5 17Z',
      'M13.5 17L18 23L18.5 26L14.5 33L11.5 37M31.5 17L27 23L26.5 26L30.5 33L33.5 37M13.5 17a9 2.7 0 1 0 18 0a9 2.7 0 1 0 -18 0M18.5 26a4 1.2 0 1 0 8 0a4 1.2 0 1 0 -8 0M14.5 33a8 2.4 0 1 0 16 0a8 2.4 0 1 0 -16 0M11.5 37a11 3.3 0 1 0 22 0a11 3.3 0 1 0 -22 0M13.5 17L10 8L17 14L18 5L22.5 13L27 5L28 14L35 8L31.5 17',
      'M18.4 19.4L20.5 24.2L20.7 27.1L18.9 35.1L17.6 39.9M26.6 19.4L24.5 24.2L24.3 27.1L26.1 35.1L27.4 39.9',
      ''
    ],
    k: [
      'M14 14L16.5 20L18.5 25L14.5 33L11.5 37a11 3.3 0 0 0 22 0L33.5 37L30.5 33L26.5 25L28.5 20L31 14ZM21 3H24V13H21ZM18 5H27V8H18Z',
      'M14 14L16.5 20L18.5 25L14.5 33L11.5 37M31 14L28.5 20L26.5 25L30.5 33L33.5 37M14 14a8.5 2.5 0 1 0 17 0a8.5 2.5 0 1 0 -17 0M18.5 25a4 1.2 0 1 0 8 0a4 1.2 0 1 0 -8 0M14.5 33a8 2.4 0 1 0 16 0a8 2.4 0 1 0 -16 0M11.5 37a11 3.3 0 1 0 22 0a11 3.3 0 1 0 -22 0M22.5 12V3M18 6.5H27',
      'M18.7 16.3L19.8 21.6L20.7 26.1L18.9 35.1L17.6 39.9M26.3 16.3L25.2 21.6L24.3 26.1L26.1 35.1L27.4 39.9',
      ''
    ]
  }
};

// ---- From here down is the machinery. A new theme never needs to change it. ----
const LS_THEME_KEY = 'kr_theme', LS_PIECES_KEY = 'kr_pieces', LS_MY_THEMES_KEY = 'kr_my_themes';
const CORE_COLORS = {
  background: 'Background', text: 'Text', accent: 'Buttons', highlight: 'Best-move arrow',
  white: 'White side', black: 'Black side', boardLight: 'Light squares', boardDark: 'Dark squares',
  lastMove: 'Last move', good: 'Good moves', warn: 'Inaccuracies', bad: 'Mistakes'
};
const PIECE_SVGS = {};   // the 12 pieces of the current theme, filled in by applyTheme

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const toHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => toHex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
function contrast(a, b) {
  const lum = hex => rgb(hex).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + .05) / (y + .05);
}
// Lighten or darken a color just enough to be readable on all of these backgrounds
function readable(color, backs, min) {
  const worst = c => Math.min(...backs.map(b => contrast(c, b)));
  const goal = worst('#ffffff') > worst('#000000') ? '#ffffff' : '#000000';
  let best = color;
  for (let step = 1; step <= 25 && worst(best) < min; step++) best = mix(color, goal, step / 25);
  return best;
}

// The 12 chosen colors plus everything derived from them
function fullColors(theme) {
  const own = theme.colors || {}, c = {};
  for (const k in CORE_COLORS) c[k] = /^#[0-9a-f]{6}$/i.test(own[k]) ? own[k] : THEMES.retro.colors[k];
  const bg = c.background, active = mix(bg, c.accent, .2);
  const ownColored = PIECE_SETS[theme.pieces] && !PIECE_SETS[theme.pieces].p; // white pieces really are white
  return Object.assign({
    active, line: mix(bg, c.accent, .3), border: mix(bg, c.accent, .65),
    dim: readable(mix(c.text, bg, .35), [bg, active], 4.5),
    onAccent: contrast(bg, c.accent) >= 4.5 ? bg : readable(c.accent, [c.accent], 4.5),
    lastMoveDark: c.lastMove, dot: c.highlight, arrow: c.highlight,
    evalWhite: ownColored ? '#f0f0f0' : c.white, evalBlack: ownColored ? '#1a1816' : mix(bg, c.accent, .1), graph: c.accent
  }, own, c);
}

function myThemes() {
  try { return JSON.parse(localStorage.getItem(LS_MY_THEMES_KEY)) || {}; } catch (_) { return {}; }
}
const allThemes = () => ({ ...myThemes(), ...THEMES });
function currentThemeId() {
  let id = null;
  try { id = localStorage.getItem(LS_THEME_KEY); } catch (_) {}
  return allThemes()[id] ? id : 'retro';
}
// The scenery of the theme on screen, or an empty one
const currentScene = () => SCENES[document.documentElement.dataset.scene] || {};
function setTheme(id) {
  try { localStorage.setItem(LS_THEME_KEY, id); } catch (_) {}
  applyTheme(allThemes()[id], currentPieces());
}
// The piece set picked in Settings, or null to use the theme's own
function currentPieces() {
  let id = null;
  try { id = localStorage.getItem(LS_PIECES_KEY); } catch (_) {}
  return Object.hasOwn(PIECE_SETS, id) ? id : null;
}
function setPieces(id) {
  try { id ? localStorage.setItem(LS_PIECES_KEY, id) : localStorage.removeItem(LS_PIECES_KEY); } catch (_) {}
  applyTheme(allThemes()[currentThemeId()], id);
}

// Each run of pixels becomes one bar; the gap between rows makes the scan lines
function pixelPath(sprite) {
  const u = 2.9;
  return sprite.trim().split('\n').map((row, y) =>
    [...row.trim().matchAll(/#+/g)].map(m => {
      const w = (m[0].length * u).toFixed(1);
      return `M${(3.6 + m.index * u).toFixed(1)} ${(3 + y * u).toFixed(1)}h${w}v2.3h-${w}Z`;
    }).join('')).join('');
}

// Solid shape of a sprite: each row filled from its first to its last pixel
const pixelBacking = sprite => pixelPath(sprite.replace(/#.*#/g, m => '#'.repeat(m.length))).replace(/v2\.3/g, 'v2.9');

const BACKING = '#07080a';
// Colors for a piece set on this board, and whether it needs the dark backing to be seen
function pieceLook(set, c, picked) {
  const squares = [c.boardLight, c.boardDark, c.lastMove, c.lastMoveDark || c.lastMove];
  const clear = (list, backs) => list.every(x => backs.every(b => contrast(x, b) >= 3));
  const apart = (a, b) => rgb(a).reduce((s, v, i) => s + Math.abs(v - rgb(b)[i]), 0) >= 150;
  let { white, black } = c;
  if (picked) {
    if (set.colors) ({ white, black } = set.colors);
    else if (!clear([white, black], [BACKING]) || !apart(white, black)) ({ white, black } = THEMES.retro.colors);
    else if (!clear([white, black], squares)) ({ white, black } = THEMES.retro.colors);
  }
  return { white, black, backing: !!set.solid || !clear([white, black], squares) };
}

// Picture pieces are canvases that are drawn once and then reused. The board is rebuilt on every move, and
// iOS unpacks plain images late, which made all the pieces blink (seen on iPhone Duo in 4.6).
const SHEETS = {}, SPARE = {};
function loadSheet(src) {
  if (SHEETS[src]) return SHEETS[src];
  const img = new Image(), sheet = SHEETS[src] = { waiting: [], img: null };
  img.onload = () => { sheet.img = img; sheet.waiting.splice(0).forEach(draw => draw()); };
  img.onerror = () => setTimeout(() => { img.src = src; }, 3000); // offline for a moment: try again
  img.src = src;
  return sheet;
}
customElements.define('piece-picture', class extends HTMLElement {
  connectedCallback() {
    const { sheet: src, cell } = this.dataset, key = src + cell;
    let canvas = (SPARE[key] ||= []).pop();
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const [x, y] = cell.split(','), sheet = loadSheet(src);
      const draw = () => canvas.getContext('2d', { willReadFrequently: true }).drawImage(sheet.img, x * 256, y * 256, 256, 256, 0, 0, 256, 256);
      if (sheet.img) draw(); else sheet.waiting.push(draw);
    }
    this.replaceChildren(canvas);
  }
  disconnectedCallback() {
    if (this.firstChild) SPARE[this.dataset.sheet + this.dataset.cell].push(this.firstChild);
    this.replaceChildren();
  }
});

function drawPiece(set, type, color, backing) {
  if (set.image) return `<piece-picture class="piece-svg picture side-${color}" data-sheet="${set.image}" data-cell="${'kqbnrp'.indexOf(type)},${color === 'w' ? 0 : 1}"></piece-picture>`;
  const art = set[type], open = `<svg viewBox="0 0 45 45" class="piece-svg side-${color}">`;
  if (!art) return set[color + type].replace('piece-svg', `piece-svg side-${color}`);
  const back = d => backing ? `<path d="${d}" fill="${BACKING}" stroke="${BACKING}" stroke-width="2.4" stroke-linejoin="round"/>` : '';
  if (typeof art === 'string') return `${open}${back(pixelBacking(art))}<path d="${pixelPath(art)}" fill="currentColor"/></svg>`;
  const [shape, outline, fine, dots] = art, line = (d, w, cls) => `<path class="${cls}" d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  return `${open}${back(shape || outline)}${line(outline, set.weight[0], 'outline')}${line(fine, set.weight[1], 'fine')}<path d="${dots}" fill="currentColor"/></svg>`;
}

// theme: a theme object. pieces: a set picked in Settings, or nothing for the theme's own.
function applyTheme(theme = allThemes()[currentThemeId()], pieces = arguments.length ? null : currentPieces()) {
  const font = FONTS[theme.font] || FONTS.terminal;
  const themeSet = PIECE_SETS[theme.pieces] || PIECE_SETS.pixel, set = PIECE_SETS[pieces] || themeSet;
  const picked = set !== themeSet, drawn = !!set.p;
  let c = fullColors(theme);
  if (theme.boardChoice) {
    try { c = { ...c, ...BOARDS[JSON.parse(localStorage.getItem('kr_settings_v1')).theme] }; } catch (_) {}
  }
  const twoTone = contrast(c.boardLight, c.boardDark) >= 2; // can coordinates use the other square's color?
  const look = pieceLook(set, c, picked);
  if (picked && drawn) {
    c.white = readable(look.white, [c.background], 4.5);
    c.black = readable(look.black, [c.background], 4.5);
    if (set.colors && contrast(set.colors.arrow, c.boardLight) > 2) c.arrow = set.colors.arrow;
  }
  // The coach's card: raised a little from the page, with a sunken panel for the engine lines. Its colors stay readable on both
  const onDark = contrast(c.background, '#ffffff') > contrast(c.background, '#000000');
  const card = { hi: mix(c.background, c.text, onDark ? .13 : .03), lo: mix(c.background, c.text, .07), in: onDark ? mix(c.background, '#000000', .26) : mix(c.background, '#ffffff', .65) };
  const onCard = (color, min = 4.5) => readable(color, Object.values(card), min);
  const shadow = 'drop-shadow(0 1px 1px #00000047)', halo = 'drop-shadow(0 0 1px #ffffffd9)';
  const glow = color => set.image ? 'none' : theme.glow && drawn ? `drop-shadow(0 0 2px ${color})` : shadow;
  const darkBoard = set.dark && contrast(set.dark, c.boardDark) < 2; // these black pieces need a light edge here
  const vars = {
    font: font.css, head: font.head || font.css, fs: font.size + 'px', tiny: font.tiny + 'px', bold: font.bold,
    radius: Math.max(0, Math.min(14, +theme.corners || 0)) + 'px',
    bg: c.background, text: c.text, dim: c.dim, accent: c.accent, 'on-accent': c.onAccent,
    active: c.active, line: c.line, edge: c.border, cool: c.highlight, good: c.good, warn: c.warn, bad: c.bad,
    'white-side': c.white, 'black-side': c.black, 'eval-white': c.evalWhite, 'eval-black': c.evalBlack,
    'sq-light': c.boardLight, 'sq-dark': c.boardDark, 'sq-last-light': c.lastMove, 'sq-last-dark': c.lastMoveDark,
    'coord-light': twoTone ? c.boardDark : c.dim, 'coord-dark': twoTone ? c.boardLight : c.dim,
    'card-hi': card.hi, 'card-lo': card.lo, 'card-in': card.in, 'card-text': onCard(mix(c.text, c.background, .12), 7), 'card-dim': onCard(c.dim),
    'card-good': onCard(c.good), 'card-warn': onCard(c.warn), 'card-bad': onCard(c.bad), 'card-cool': onCard(c.highlight),
    grid: themeSet.p ? c.line : 'transparent', dot: c.dot, arrow: c.arrow, 'arrow-stripe': c.arrowStripe || 'transparent', graph: c.graph,
    'piece-lift': set.lift || '-3%', 'piece-size': set.size || (set.image ? '106%' : drawn ? '90%' : '86%'), 'piece-w': look.white, 'piece-b': look.black,
    'streak-w': drawn ? look.white : '#ffffff', 'streak-b': drawn ? look.black : set.dark || '#1f1d1b',
    'glow-w': glow(look.white), 'glow-b': darkBoard ? `${halo} ${halo}` : glow(look.black)
  };
  for (const k in vars) document.documentElement.style.setProperty('--' + k, vars[k]);

  for (const color of 'wb') for (const type of 'pnbrqk') PIECE_SVGS[color + type] = drawPiece(set, type, color, look.backing);
  if (font.web && !document.getElementById('font-' + theme.font)) {
    document.head.insertAdjacentHTML('beforeend', `<link id="font-${theme.font}" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${font.web}&display=swap">`);
  }
  const scene = Object.hasOwn(SCENES, theme.scene) ? theme.scene : '';
  document.documentElement.dataset.scene = scene;
  document.documentElement.dataset.motion = theme.motion === 'retro' ? 'retro' : '';
  document.documentElement.dataset.ending = ENDINGS.includes(theme.ending) ? theme.ending : '';
  if (scene && !document.getElementById('scene-' + scene)) {
    document.head.insertAdjacentHTML('beforeend', `<link id="scene-${scene}" rel="stylesheet" href="scene-${scene}.css?v=4.29" blocking="render">`);
  }
  document.dispatchEvent(new Event('themechange')); // the app redraws its board and graphs
}
applyTheme();
