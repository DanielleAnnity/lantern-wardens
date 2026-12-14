// Painting one tile: its raised block (top face and two shaded sides), the detail its terrain
// carries (grass tufts, thicket pines, water ripples, standing stones, planks, flagstones) and,
// when it burns, the flames.

import { TILE } from '../config.js';

function hash(x, y, k = 0) {
  let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function diamondPath(ctx, cx, cy, w = TILE.w, h = TILE.h) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

function drawSides(ctx, tile, cx, cy) {
  const depth = Math.max(0, tile.height) * TILE.rise + TILE.base + (tile.terrain.water ? -3 : 0);
  const hw = TILE.w / 2;
  const hh = TILE.h / 2;
  ctx.fillStyle = tile.terrain.left;
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx, cy + hh + depth);
  ctx.lineTo(cx - hw, cy + depth);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = tile.terrain.right;
  ctx.beginPath();
  ctx.moveTo(cx, cy + hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx + hw, cy + depth);
  ctx.lineTo(cx, cy + hh + depth);
  ctx.closePath();
  ctx.fill();
  // Strata lines on tall blocks read as height at a glance.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  for (let level = 1; level <= tile.height; level += 1) {
    const y = cy + level * TILE.rise;
    ctx.beginPath();
    ctx.moveTo(cx - hw, y);
    ctx.lineTo(cx, y + hh);
    ctx.lineTo(cx + hw, y);
    ctx.stroke();
  }
}

function pine(ctx, x, y, s, dark, light) {
  ctx.fillStyle = '#3b2a1c';
  ctx.fillRect(x - 1.5, y - 4 * s, 3, 5 * s);
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(x, y - 22 * s);
  ctx.lineTo(x + 8 * s, y - 4 * s);
  ctx.lineTo(x - 8 * s, y - 4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(x, y - 22 * s);
  ctx.lineTo(x + 6 * s, y - 10 * s);
  ctx.lineTo(x, y - 12 * s);
  ctx.closePath();
  ctx.fill();
}

function drawDetail(ctx, tile, cx, cy, time) {
  const id = tile.terrain.id;
  const r = (k) => hash(tile.x, tile.y, k);
  if (id === 'grass' || id === 'ash') {
    ctx.strokeStyle = id === 'grass' ? 'rgba(160, 200, 110, 0.55)' : 'rgba(120, 110, 100, 0.6)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i += 1) {
      const px = cx + (r(i) - 0.5) * TILE.w * 0.55;
      const py = cy + (r(i + 9) - 0.5) * TILE.h * 0.5;
      ctx.beginPath();
      ctx.moveTo(px - 2, py + 2);
      ctx.lineTo(px, py - 3);
      ctx.lineTo(px + 2, py + 2);
      ctx.stroke();
    }
  } else if (id === 'forest') {
    pine(ctx, cx - 14, cy - 2, 0.85, '#2d5a32', '#4f8a4a');
    pine(ctx, cx + 12, cy - 4, 0.75, '#2a5230', '#4a8245');
    pine(ctx, cx + 2, cy + 8, 0.6, '#336238', '#5a9650');
  } else if (id === 'char') {
    ctx.fillStyle = '#1e1a17';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(cx - 14 + i * 12, cy - 10 + (i % 2) * 6, 3, 10);
  } else if (id === 'path') {
    ctx.fillStyle = 'rgba(70, 58, 40, 0.5)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + (r(i) - 0.5) * 34, cy + (r(i + 4) - 0.5) * 14, 2.4, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'ruin') {
    ctx.strokeStyle = 'rgba(60, 56, 48, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - TILE.w / 4, cy - TILE.h / 4);
    ctx.lineTo(cx + TILE.w / 4, cy + TILE.h / 4);
    ctx.moveTo(cx + TILE.w / 4, cy - TILE.h / 4);
    ctx.lineTo(cx - TILE.w / 4, cy + TILE.h / 4);
    ctx.stroke();
  } else if (id === 'bridge') {
    ctx.strokeStyle = 'rgba(60, 38, 20, 0.7)';
    ctx.lineWidth = 1.5;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx - TILE.w / 4 + i * 7, cy - TILE.h / 4 + i * -3.5 + 8);
      ctx.lineTo(cx + TILE.w / 4 + i * 7 - 22, cy + TILE.h / 4 + i * -3.5 - 6);
      ctx.stroke();
    }
  } else if (id === 'bog') {
    ctx.fillStyle = 'rgba(120, 140, 80, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const pulse = 1.5 + Math.sin(time * 2 + i * 2 + tile.x) * 0.8;
      ctx.beginPath();
      ctx.arc(cx + (r(i) - 0.5) * 30, cy + (r(i + 3) - 0.5) * 12, pulse, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tile.terrain.water) {
    ctx.strokeStyle = tile.terrain.water === 'deep' ? 'rgba(140, 190, 230, 0.35)' : 'rgba(190, 230, 240, 0.45)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 2; i += 1) {
      const off = Math.sin(time * 1.6 + tile.x * 0.9 + tile.y * 0.7 + i * 2) * 5;
      const py = cy - 4 + i * 8;
      ctx.beginPath();
      ctx.moveTo(cx - 12 + off, py);
      ctx.quadraticCurveTo(cx - 6 + off, py - 3, cx + off, py);
      ctx.quadraticCurveTo(cx + 6 + off, py + 3, cx + 12 + off, py);
      ctx.stroke();
    }
  } else if (id === 'rock') {
    const g = ctx.createLinearGradient(cx - 14, 0, cx + 14, 0);
    g.addColorStop(0, '#8d909a');
    g.addColorStop(1, '#4e5058');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 4);
    ctx.lineTo(cx - 11, cy - 30);
    ctx.quadraticCurveTo(cx, cy - 42, cx + 11, cy - 30);
    ctx.lineTo(cx + 14, cy + 4);
    ctx.quadraticCurveTo(cx, cy + 10, cx - 14, cy + 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 30, 36, 0.5)';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160, 230, 220, 0.5)';
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy - 24);
    ctx.lineTo(cx + 3, cy - 18);
    ctx.lineTo(cx - 2, cy - 10);
    ctx.stroke();
  }
}

/** Animated flames on a burning tile: drawn after the tile, before whoever stands on it. */
export function drawFire(ctx, tile, cx, cy, time) {
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, TILE.w * 0.5);
  glow.addColorStop(0, 'rgba(255, 150, 60, 0.55)');
  glow.addColorStop(1, 'rgba(255, 90, 30, 0)');
  ctx.fillStyle = glow;
  diamondPath(ctx, cx, cy);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const px = cx + (hash(tile.x, tile.y, i + 20) - 0.5) * 34;
    const py = cy + (hash(tile.x, tile.y, i + 30) - 0.5) * 12;
    const flick = Math.sin(time * 9 + i * 1.7 + tile.x) * 0.2 + 1;
    const hgt = (12 + hash(tile.x, tile.y, i) * 8) * flick;
    ctx.fillStyle = i % 2 ? '#ff7a2a' : '#ffb347';
    ctx.beginPath();
    ctx.moveTo(px - 5, py);
    ctx.quadraticCurveTo(px - 4, py - hgt * 0.6, px, py - hgt);
    ctx.quadraticCurveTo(px + 4, py - hgt * 0.6, px + 5, py);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a0';
    ctx.beginPath();
    ctx.moveTo(px - 2, py);
    ctx.quadraticCurveTo(px, py - hgt * 0.5, px + 2, py);
    ctx.fill();
  }
}

/** The block and its top face, without the terrain detail (drawn separately so overlays sit between). */
export function drawTileBlock(ctx, tile, cx, cy) {
  drawSides(ctx, tile, cx, cy);
  const g = ctx.createLinearGradient(cx, cy - TILE.h / 2, cx, cy + TILE.h / 2);
  g.addColorStop(0, tile.terrain.top2);
  g.addColorStop(1, tile.terrain.top);
  ctx.fillStyle = g;
  diamondPath(ctx, cx, cy);
  ctx.fill();
  // A faint checker makes single tiles countable at a glance.
  if ((tile.x + tile.y) % 2 === 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fill();
  }
  // Rim light on the top edges facing the moon.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - TILE.w / 2, cy);
  ctx.lineTo(cx, cy - TILE.h / 2);
  ctx.lineTo(cx + TILE.w / 2, cy);
  ctx.stroke();
  diamondPath(ctx, cx, cy);
  ctx.strokeStyle = 'rgba(10, 12, 18, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawTileDetail(ctx, tile, cx, cy, time) {
  drawDetail(ctx, tile, cx, cy, time);
}
