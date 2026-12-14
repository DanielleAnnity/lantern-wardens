// The battlefield grid: tiles with terrain, height and fire, built from a mission's rows, and the
// questions the rules ask of it (bounds, footing, neighbours, line of sight, burning).

import { TERRAIN, terrainForChar } from '../data/terrain.js';

export const DIRS = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

export function createBoard(mission) {
  const height = mission.terrain.length;
  const width = mission.terrain[0].length;
  const tiles = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const terrain = terrainForChar(mission.terrain[y][x]);
      tiles.push({ x, y, terrain, height: Number(mission.heights[y][x]), fire: 0 });
    }
  }
  return { width, height, tiles };
}

export function inBounds(board, x, y) {
  return x >= 0 && y >= 0 && x < board.width && y < board.height;
}

export function tileAt(board, x, y) {
  return inBounds(board, x, y) ? board.tiles[y * board.width + x] : null;
}

export function tileKey(x, y) {
  return `${x},${y}`;
}

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function neighbours(board, x, y) {
  const out = [];
  for (const d of DIRS) {
    const t = tileAt(board, x + d.x, y + d.y);
    if (t) out.push(t);
  }
  return out;
}

/** The facing (0-3) that best points from one tile toward another. */
export function facingToward(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 0 : 2;
  return dy >= 0 ? 1 : 3;
}

/** True when no standing stone sits on the straight line between two tiles. */
export function lineOfSight(board, from, to) {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) * 2;
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const x = Math.round(from.x + (to.x - from.x) * t);
    const y = Math.round(from.y + (to.y - from.y) * t);
    if ((x === from.x && y === from.y) || (x === to.x && y === to.y)) continue;
    const tile = tileAt(board, x, y);
    if (tile && tile.terrain.blocksSight) return false;
  }
  return true;
}

/** Set a flammable tile alight for the given rounds; returns true when it caught. */
export function ignite(tile, rounds) {
  if (!tile.terrain.flammable) return false;
  tile.fire = Math.max(tile.fire, rounds);
  return true;
}

/** Advance every fire by one round; a fire that dies leaves its burnt terrain. Returns burnt-out tiles. */
export function tickFires(board) {
  const burnt = [];
  for (const tile of board.tiles) {
    if (tile.fire <= 0) continue;
    tile.fire -= 1;
    if (tile.fire === 0) {
      tile.terrain = TERRAIN[tile.terrain.burnsTo] ?? tile.terrain;
      burnt.push(tile);
    }
  }
  return burnt;
}
