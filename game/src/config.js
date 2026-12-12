// Lentera Bambu — every number, level and colour the game uses, in one place.

export const VIEW = { width: 1280, height: 720 };

// The maze panel (left) and the map + HUD sidebar (right).
export const MAZE_BOX = { x: 24, y: 96, w: 856, h: 600 };
export const SIDE_BOX = { x: 904, y: 96, w: 352, h: 600 };

// Three nights in the bamboo garden: each maze is bigger, darker and hungrier
// for lantern oil, and from level 2 a locked bamboo gate guards the way out,
// so the brass key in a dead end becomes part of the route.
export const LEVELS = [
  { name: 'Night 1 · The Garden Path', cols: 15, rows: 11, fireflies: 6, lockedGate: false, oilSeconds: 110, braid: 5 },
  { name: 'Night 2 · The Locked Gate', cols: 19, rows: 13, fireflies: 8, lockedGate: true, oilSeconds: 130, braid: 7 },
  { name: 'Night 3 · The Deep Bamboo', cols: 23, rows: 15, fireflies: 10, lockedGate: true, oilSeconds: 150, braid: 9 },
];

export const STEP_SECONDS = 0.135; // one cell of walking
export const FIREFLY_OIL = 20; // oil a caught firefly pours back into the lantern
export const SIGHT_CELLS = 2; // how far the lantern paints the map

export const COLORS = {
  nightTop: '#0a1626',
  nightBottom: '#06101d',
  panel: '#10233a',
  panelEdge: '#2b4a6b',
  earthA: '#1d3325',
  earthB: '#19301f',
  earthSeen: '#2c4a2c',
  earthWalked: '#4a5a2e',
  bamboo: '#8fbf5f',
  bambooDark: '#4e7a35',
  bambooJoint: '#d8e6a3',
  lantern: '#ffd76a',
  lanternHot: '#fff3c4',
  exitGlow: '#5df2a0',
  exitDeep: '#0d5c38',
  gateRed: '#c0533f',
  keyGold: '#ffcf4d',
  ink: '#eaf3ff',
  inkDim: '#9db8d6',
  wood: '#2a1d16',
  woodEdge: '#5a3d28',
  parchment: '#14273d',
  mapUnseen: '#0d1a2b',
  mapSeen: '#c9a86a',
  mapWalked: '#ffd98a',
};
