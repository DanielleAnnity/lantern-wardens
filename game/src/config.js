// Shared constants: the fixed logical canvas, the isometric tile geometry and the palette every
// view module draws with. Nothing here changes at run time.

export const VIEW = { width: 1280, height: 720 };

/** Isometric tile: the top diamond's width and height, and the rise of one height level. */
export const TILE = { w: 72, h: 36, rise: 15, base: 10 };

/** Where the board's top corner sits on the canvas. */
export const BOARD_ORIGIN = { x: 640, y: 118 };

export const TEAM_PLAYER = 'wardens';
export const TEAM_ENEMY = 'hollow';

export const PALETTE = {
  ink: '#0e1016',
  night: '#141824',
  panel: 'rgba(16, 20, 32, 0.9)',
  panelEdge: '#3a4560',
  panelLight: '#26304a',
  text: '#e9e4d4',
  textDim: '#9aa3b8',
  gold: '#f3c55b',
  ember: '#ff8a3d',
  warden: '#5fb3ff',
  wardenDark: '#2a5f99',
  hollow: '#e0546b',
  hollowDark: '#8a2638',
  move: 'rgba(84, 170, 255, 0.28)',
  moveEdge: '#7cc4ff',
  attack: 'rgba(255, 86, 96, 0.26)',
  attackEdge: '#ff7a82',
  assist: 'rgba(110, 230, 150, 0.26)',
  assistEdge: '#8af0a8',
  area: 'rgba(255, 170, 60, 0.34)',
  areaEdge: '#ffc266',
  heal: '#7ef0a0',
  miss: '#c9d3ea',
  crit: '#ffe066',
};

export const STORAGE_KEY = 'lantern-wardens-progress-v1';
