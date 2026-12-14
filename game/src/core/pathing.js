// Movement: which tiles a unit can reach this turn (terrain cost, jump height, blocking foes,
// allies it may pass but not stop on), and the path that gets it there.

import { neighbours, tileAt, tileKey } from './board.js';

/** Can a unit with this jump step from one tile onto the next? Dropping down allows one more. */
export function canStep(from, to, jump) {
  if (!to.terrain.passable) return false;
  const rise = to.height - from.height;
  return rise <= jump && -rise <= jump + 1;
}

/**
 * Every tile the unit can end its move on, keyed "x,y", with the cost and the previous key of
 * the cheapest way there. `budget` overrides the unit's move.
 */
export function reachableTiles(battle, unit, budget = unit.moveLeft) {
  const board = battle.board;
  const start = tileAt(board, unit.x, unit.y);
  const best = new Map([[tileKey(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, prev: null }]]);
  const open = [{ tile: start, cost: 0 }];
  while (open.length > 0) {
    open.sort((a, b) => a.cost - b.cost);
    const { tile, cost } = open.shift();
    if (cost > (best.get(tileKey(tile.x, tile.y))?.cost ?? Infinity)) continue;
    for (const next of neighbours(board, tile.x, tile.y)) {
      if (!canStep(tile, next, unit.jump)) continue;
      const blocker = battle.unitAt(next.x, next.y);
      if (blocker && blocker.team !== unit.team) continue;
      const nextCost = cost + next.terrain.cost;
      if (nextCost > budget) continue;
      const key = tileKey(next.x, next.y);
      if (nextCost < (best.get(key)?.cost ?? Infinity)) {
        best.set(key, { x: next.x, y: next.y, cost: nextCost, prev: tileKey(tile.x, tile.y) });
        open.push({ tile: next, cost: nextCost });
      }
    }
  }
  // Allies may be passed through, never stood on: the tiles to stop on are kept apart from the
  // whole search, which pathTo still walks back through.
  const endable = new Map();
  for (const [key, node] of best) {
    const other = battle.unitAt(node.x, node.y);
    if (!other || other === unit) endable.set(key, node);
  }
  endable.all = best;
  return endable;
}

/** The tiles from the unit's tile to (x, y), start included, or null when it is out of reach. */
export function pathTo(reach, x, y) {
  let node = reach.get(tileKey(x, y));
  if (!node) return null;
  const all = reach.all ?? reach;
  const path = [];
  while (node) {
    path.unshift({ x: node.x, y: node.y });
    node = node.prev ? all.get(node.prev) ?? null : null;
  }
  return path;
}

/**
 * Walking distance from every tile to the nearest of the goal tiles, ignoring units: how the AI
 * judges which way to advance when nothing is in reach.
 */
export function distanceField(battle, goals, jump) {
  const board = battle.board;
  const dist = new Map();
  const open = [];
  for (const g of goals) {
    dist.set(tileKey(g.x, g.y), 0);
    open.push({ tile: tileAt(board, g.x, g.y), cost: 0 });
  }
  while (open.length > 0) {
    open.sort((a, b) => a.cost - b.cost);
    const { tile, cost } = open.shift();
    if (cost > dist.get(tileKey(tile.x, tile.y))) continue;
    for (const next of neighbours(board, tile.x, tile.y)) {
      if (!canStep(next, tile, jump)) continue;
      const nextCost = cost + tile.terrain.cost;
      const key = tileKey(next.x, next.y);
      if (nextCost < (dist.get(key) ?? Infinity)) {
        dist.set(key, nextCost);
        open.push({ tile: next, cost: nextCost });
      }
    }
  }
  return dist;
}
