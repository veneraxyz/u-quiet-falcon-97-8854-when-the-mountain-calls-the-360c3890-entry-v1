// world.js — seeded generation of the nine-region mountain pass and its return change.
import { makeRng } from './rng.js';

export const W = 54, H = 30;
export const REGION_NAMES = [
  'Gate Meadow', 'Pine Steps', 'Frozen Ford',
  'Lantern Hollow', 'Dark Gallery', 'Cursed Scree',
  'Wind Shelf', 'Beast Tracks', 'Summit Shrine',
];
export const GEAR = [
  { id: 'crampons', glyph: 'c', name: 'Crampons', gate: 'ice =', region: 2, x: 24, y: 4 },
  { id: 'lantern', glyph: 'l', name: 'Lantern', gate: 'dark :', region: 4, x: 5, y: 14 },
  { id: 'ward', glyph: 'o', name: 'Ward Charm', gate: 'curse %', region: 5, x: 27, y: 16 },
  { id: 'spear', glyph: '/', name: 'Iron Spear', gate: 'beast B', region: 7, x: 8, y: 24 },
];
export function regionAt(x, y) {
  const col = Math.min(2, Math.floor(x / 18)), row = Math.min(2, Math.floor(y / 10));
  return row * 3 + col + 1;
}
export function regionLabel(n) { return `Region ${n}/9 · ${REGION_NAMES[n - 1]}`; }

function carve(tiles, x0, y0, x1, y1, ch = '.') {
  let x = x0, y = y0;
  while (x !== x1) { tiles[y][x] = ch; x += Math.sign(x1 - x); }
  while (y !== y1) { tiles[y][x] = ch; y += Math.sign(y1 - y); }
  tiles[y][x] = ch;
}

export function generatePass(seed) {
  const rng = makeRng('pass-' + seed);
  const tiles = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      const r = regionAt(x, y), roll = rng.next();
      let ch = '.';
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) ch = '^';
      else if (r === 3 || r === 6) ch = roll < 0.30 ? '=' : roll < 0.42 ? '^' : roll < 0.55 ? '*' : '.';
      else if (r === 5) ch = roll < 0.55 ? ':' : roll < 0.68 ? '#' : '.';
      else if (r === 6) ch = roll < 0.25 ? '%' : '.';
      else if (roll < 0.16) ch = 'T';
      else if (roll < 0.24) ch = '^';
      else if (roll < 0.30) ch = '*';
      if (r === 6 && roll >= 0.68 && roll < 0.86) ch = '%';
      row.push(ch);
    }
    tiles.push(row);
  }
  // A guaranteed winding route visits all nine regions in order 1→9.
  const way = [[2, 5], [9, 5], [18, 5], [27, 4], [36, 5], [45, 5], [48, 9], [45, 14],
    [36, 15], [27, 15], [18, 14], [9, 15], [5, 19], [9, 24], [18, 25], [27, 24],
    [36, 25], [45, 24], [49, 24]];
  for (let i = 0; i + 1 < way.length; i++) carve(tiles, way[i][0], way[i][1], way[i + 1][0], way[i + 1][1]);
  // Frozen ford (Region 3) and the sealed stair (Region 2) — the causal pair.
  for (let x = 38; x <= 47; x++) { tiles[5][x] = '='; tiles[6][x] = '='; }
  carve(tiles, 36, 5, 49, 5);
  for (let x = 38; x <= 47; x++) tiles[5][x] = '=';
  tiles[2][27] = 'S'; tiles[3][27] = '#'; tiles[4][27] = '.';
  tiles[5][2] = '>';                       // home gate, Region 1
  tiles[24][49] = '§';                      // quest target, Region 9
  tiles[23][49] = '.'; tiles[24][48] = '.'; tiles[25][49] = '.';
  for (const g of GEAR) { tiles[g.y][g.x] = g.glyph; tiles[g.y][g.x - 1] = '.'; tiles[g.y][g.x + 1] = '.'; }
  // Region number markers in each region's corner.
  for (let r = 1; r <= 9; r++) {
    const cx = ((r - 1) % 3) * 18 + 1, cy = Math.floor((r - 1) / 3) * 10 + 1;
    if (tiles[cy][cx] !== '>' && tiles[cy][cx] !== '§') tiles[cy][cx] = String(r);
  }
  return { tiles, start: { x: 3, y: 5 }, ford: { x: 42, y: 5 }, stair: { x: 27, y: 3 } };
}

// The pass changed: quest resolution floods/buries the ford and opens the stair.
export function applyReturnChange(world, state) {
  const t = world.tiles;
  for (let x = 37; x <= 48; x++) { t[5][x] = '~'; t[6][x] = '~'; }
  t[4][42] = '%'; t[7][42] = '%'; t[5][42] = '~';
  t[3][27] = '=';                            // sealed stair cracks open as an ice stair
  t[2][27] = 'S';
  for (let x = 20; x <= 34; x++) if (t[8][x] === '.') t[8][x] = '*';
  if (state.bribedBandits) { t[15][27] = 'X'; t[14][27] = 'X'; } // bribe funded a barricade
  state.changed = true;
  state.changedTiles = new Set(['37,5','40,5','42,5','45,5','48,5','42,6','27,3','27,2','27,15']);
}
export function isWalkable(ch) { return !'^#TX'.includes(ch); }
export function terrainName(ch) {
  return { '.': 'path', '^': 'peak', 'T': 'pine', '*': 'snow', '=': 'ice', '~': 'floodwater',
    ':': 'dark', '%': 'cursed scree', '#': 'rock', 'S': 'sealed stair', '>': 'home gate',
    '§': 'quest target', 'X': 'bandit barricade' }[ch] || 'ground';
}
