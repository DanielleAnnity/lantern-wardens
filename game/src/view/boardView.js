// The battlefield picture: tiles back to front with their overlays, terrain detail and fire,
// each unit drawn right after the tile it stands on (so a cliff in front hides it), then HP bars,
// the planned path, flying effects and the turn banner over everything.

import { PALETTE, TILE, VIEW } from '../config.js';
import { tileKey } from '../core/board.js';
import { facingVector, project, tileCenter } from './iso.js';
import { drawFire, drawTileBlock, drawTileDetail } from './terrainArt.js';
import { drawCursor, drawOverlayEdges, drawOverlayFill, drawPathArrow } from './overlays.js';
import { drawUnit, drawUnitBar } from './unitArt.js';
import { displayOf } from './playback.js';
import { drawEffects } from './effects.js';

/** Night over the fen: a moonlit sky, a glow behind the board, mist banks and drifting motes. */
function drawBackdrop(ctx, time, layout, board) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#1d2740');
  g.addColorStop(0.5, '#141b2c');
  g.addColorStop(1, '#0a0d15');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const mid = project(layout, (board.width - 1) / 2, (board.height - 1) / 2, 0);
  const halo = ctx.createRadialGradient(mid.x, mid.y - 40, 40, mid.x, mid.y - 40, 520);
  halo.addColorStop(0, 'rgba(120, 170, 190, 0.22)');
  halo.addColorStop(0.6, 'rgba(60, 90, 120, 0.08)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // the moon, low over the far corner
  const moon = ctx.createRadialGradient(1150, 120, 4, 1150, 120, 90);
  moon.addColorStop(0, 'rgba(240, 236, 210, 0.5)');
  moon.addColorStop(0.15, 'rgba(240, 236, 210, 0.18)');
  moon.addColorStop(1, 'rgba(240, 236, 210, 0)');
  ctx.fillStyle = moon;
  ctx.fillRect(1060, 30, 180, 180);
  // the board's shadow on the marsh below
  const corners = [
    project(layout, -0.5, -0.5, -1.6),
    project(layout, board.width - 0.5, -0.5, -1.6),
    project(layout, board.width - 0.5, board.height - 0.5, -1.6),
    project(layout, -0.5, board.height - 0.5, -1.6),
  ];
  ctx.save();
  ctx.filter = 'blur(14px)';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  corners.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y + 14) : ctx.moveTo(p.x, p.y + 14)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // mist banks drifting along the bottom
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 300 + time * (6 + i * 2)) % (VIEW.width + 400)) - 200;
    const y = 540 + (i % 3) * 40;
    const mist = ctx.createRadialGradient(x, y, 10, x, y, 220);
    mist.addColorStop(0, 'rgba(150, 190, 200, 0.08)');
    mist.addColorStop(1, 'rgba(150, 190, 200, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(x - 220, y - 220, 440, 440);
  }
  // drifting fen motes and fireflies
  for (let i = 0; i < 46; i += 1) {
    const x = (i * 197 + time * (8 + (i % 5) * 3)) % VIEW.width;
    const y = ((i * 131) % VIEW.height) + Math.sin(time + i) * 6;
    const firefly = i % 4 === 0;
    ctx.fillStyle = firefly ? `rgba(255, 220, 120, ${0.25 + Math.sin(time * 3 + i) * 0.2})` : 'rgba(160, 220, 200, 0.12)';
    ctx.fillRect(x, y, firefly ? 2.5 : 2, firefly ? 2.5 : 2);
  }
}

/** Darken the screen's edges so the eye stays on the board. */
function drawVignette(ctx) {
  const v = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 280, VIEW.width / 2, VIEW.height / 2, 820);
  v.addColorStop(0, 'rgba(0, 0, 0, 0)');
  v.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/**
 * scene: { battle, layout, order, overlays (Map from buildOverlayMap), hover, path, pathCost,
 * playback, fx, time, activeId }
 */
export function drawBoard(ctx, scene) {
  const { battle, layout, order, overlays, playback: pb, time } = scene;
  drawBackdrop(ctx, time, layout, battle.board);
  ctx.save();
  if (scene.fx.shake > 0) ctx.translate((Math.random() - 0.5) * scene.fx.shake, (Math.random() - 0.5) * scene.fx.shake);

  const buckets = new Map();
  const shown = [];
  for (const unit of battle.units) {
    const d = displayOf(pb, battle, unit);
    if (!d) continue;
    const key = tileKey(Math.ceil(d.x - 0.01), Math.ceil(d.y - 0.01));
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push({ unit, d });
    shown.push({ unit, d });
  }

  for (const tile of order) {
    const c = tileCenter(layout, tile);
    drawTileBlock(ctx, tile, c.x, c.y);
    const entries = overlays?.get(tileKey(tile.x, tile.y));
    if (entries) drawOverlayFill(ctx, entries, c.x, c.y);
    drawTileDetail(ctx, tile, c.x, c.y, time);
    if (entries) drawOverlayEdges(ctx, entries, tile, c.x, c.y);
    if (scene.hover && scene.hover.x === tile.x && scene.hover.y === tile.y) drawCursor(ctx, c.x, c.y, time);
    if (tile.fire > 0) drawFire(ctx, tile, c.x, c.y, time);
    const here = buckets.get(tileKey(tile.x, tile.y));
    if (here) {
      for (const { unit, d } of here) {
        const p = project(layout, d.x, d.y, d.h);
        const active = unit.id === scene.activeId;
        if (active) {
          const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 30);
          glow.addColorStop(0, 'rgba(255, 220, 120, 0.45)');
          glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(p.x - 30, p.y - 20, 60, 40);
        }
        drawUnit(ctx, unit, p.x, p.y, {
          time,
          active,
          alpha: pb.lingering.get(unit.id) ?? 1,
          flash: pb.flashes.get(unit.id) ?? 0,
          flip: unit.facing === 1 || unit.facing === 2,
          facingVec: facingVector(unit.facing),
        });
      }
    }
  }

  drawVignette(ctx);
  for (const { unit, d } of shown) {
    const p = project(layout, d.x, d.y, d.h);
    drawUnitBar(ctx, unit, p.x, p.y, pb.shownHp.get(unit.id) ?? unit.hp);
    if (unit.id === scene.activeId) {
      ctx.fillStyle = PALETTE.gold;
      const bob = Math.sin(time * 5) * 3;
      const top = p.y - (unit.boss ? 108 : 84) + bob;
      ctx.beginPath();
      ctx.moveTo(p.x - 7, top);
      ctx.lineTo(p.x + 7, top);
      ctx.lineTo(p.x, top + 9);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (scene.path && scene.path.length > 1) {
    const pts = scene.path.map((s) => {
      const tile = battle.board.tiles[s.y * battle.board.width + s.x];
      return tileCenter(layout, tile);
    });
    drawPathArrow(ctx, pts, scene.pathCost ?? scene.path.length - 1);
  }
  drawEffects(ctx, scene.fx);
  ctx.restore();
}

export const BOARD_TILE = TILE;
