// Range overlays that tint without hiding the board: a light fill under the terrain detail and a
// crisp edge only where a region ends, plus the hover cursor and the planned path's arrow.

import { TILE, PALETTE } from '../config.js';
import { tileKey } from '../core/board.js';
import { diamondPath } from './terrainArt.js';

export const OVERLAY_STYLES = {
  move: { fill: PALETTE.move, edge: PALETTE.moveEdge },
  attack: { fill: PALETTE.attack, edge: PALETTE.attackEdge },
  threat: { fill: 'rgba(255, 70, 90, 0.12)', edge: 'rgba(255, 110, 120, 0.7)' },
  assist: { fill: PALETTE.assist, edge: PALETTE.assistEdge },
  area: { fill: PALETTE.area, edge: PALETTE.areaEdge },
};

/** Merge named regions into one lookup: key -> list of style names, drawn in the given order. */
export function buildOverlayMap(regions) {
  const map = new Map();
  for (const [style, tiles] of regions) {
    if (!tiles) continue;
    const set = new Set(tiles.map((t) => tileKey(t.x, t.y)));
    for (const key of set) {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push({ style, set });
    }
  }
  return map;
}

export function drawOverlayFill(ctx, entries, cx, cy) {
  for (const { style } of entries) {
    ctx.fillStyle = OVERLAY_STYLES[style].fill;
    diamondPath(ctx, cx, cy, TILE.w - 2, TILE.h - 1);
    ctx.fill();
  }
}

/** Edges where the region ends: +x shares right-bottom, +y bottom-left, -x left-top, -y top-right. */
export function drawOverlayEdges(ctx, entries, tile, cx, cy) {
  const hw = TILE.w / 2 - 1;
  const hh = TILE.h / 2 - 0.5;
  const pts = { top: [cx, cy - hh], right: [cx + hw, cy], bottom: [cx, cy + hh], left: [cx - hw, cy] };
  const edges = [
    [1, 0, 'right', 'bottom'],
    [0, 1, 'bottom', 'left'],
    [-1, 0, 'left', 'top'],
    [0, -1, 'top', 'right'],
  ];
  for (const { style, set } of entries) {
    ctx.strokeStyle = OVERLAY_STYLES[style].edge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [dx, dy, a, b] of edges) {
      if (set.has(tileKey(tile.x + dx, tile.y + dy))) continue;
      ctx.moveTo(pts[a][0], pts[a][1]);
      ctx.lineTo(pts[b][0], pts[b][1]);
    }
    ctx.stroke();
  }
}

export function drawCursor(ctx, cx, cy, time, color = PALETTE.gold) {
  const pulse = 0.6 + Math.sin(time * 6) * 0.25;
  ctx.strokeStyle = color;
  ctx.globalAlpha = pulse + 0.2;
  ctx.lineWidth = 2.5;
  diamondPath(ctx, cx, cy, TILE.w - 4, TILE.h - 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The planned walk: a line through tile centres ending in an arrowhead, with its cost. */
export function drawPathArrow(ctx, points, cost) {
  if (points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 244, 200, 0.95)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 4;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.stroke();
  const a = points[points.length - 2];
  const b = points[points.length - 1];
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.fillStyle = 'rgba(255, 244, 200, 0.98)';
  ctx.beginPath();
  ctx.moveTo(b.x + Math.cos(ang) * 6, b.y + Math.sin(ang) * 6);
  ctx.lineTo(b.x + Math.cos(ang + 2.5) * 11, b.y + Math.sin(ang + 2.5) * 11);
  ctx.lineTo(b.x + Math.cos(ang - 2.5) * 11, b.y + Math.sin(ang - 2.5) * 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#10131c';
  ctx.beginPath();
  ctx.arc(b.x, b.y - 18, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(String(cost), b.x, b.y - 14);
  ctx.restore();
}
