// Isometric projection: where a tile's top face sits on the canvas, the painter's order the board
// is drawn in, and which tile the mouse is over (the front-most diamond under the pointer).

import { TILE, VIEW } from '../config.js';

/** Centre the board's footprint in the play area between the top bar and the bottom panels. */
export function layoutBoard(board) {
  const span = board.width + board.height;
  const maxH = Math.max(...board.tiles.map((t) => t.height));
  const top = -maxH * TILE.rise - TILE.h / 2;
  const bottom = (span - 1) * (TILE.h / 2) + TILE.h / 2 + TILE.base;
  const area = { top: 92, bottom: 596 };
  const oy = Math.round(area.top + (area.bottom - area.top - (bottom - top)) / 2 - top);
  const ox = Math.round(VIEW.width / 2 - 62 - ((board.width - board.height) * TILE.w) / 4);
  return { ox, oy };
}

/** The centre of a tile's top face at the given height (a float, for units mid-jump). */
export function project(layout, x, y, height) {
  return {
    x: layout.ox + ((x - y) * TILE.w) / 2,
    y: layout.oy + ((x + y) * TILE.h) / 2 - height * TILE.rise,
  };
}

export function tileCenter(layout, tile) {
  return project(layout, tile.x, tile.y, tile.height + (tile.terrain.water ? -0.25 : 0));
}

/** Back to front: tiles with a smaller x + y are farther away. */
export function drawOrder(board) {
  return board.tiles.slice().sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
}

export function pickTile(layout, order, px, py) {
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const tile = order[i];
    const c = tileCenter(layout, tile);
    if (Math.abs(px - c.x) / (TILE.w / 2) + Math.abs(py - c.y) / (TILE.h / 2) <= 1) return tile;
  }
  return null;
}

/** The on-screen step for a facing (0-3), for drawing which way a unit looks. */
export function facingVector(facing) {
  return [
    { x: TILE.w / 2, y: TILE.h / 2 },
    { x: -TILE.w / 2, y: TILE.h / 2 },
    { x: -TILE.w / 2, y: -TILE.h / 2 },
    { x: TILE.w / 2, y: -TILE.h / 2 },
  ][facing];
}
