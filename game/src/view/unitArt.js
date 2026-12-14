// Unit silhouettes, drawn from shapes so each class reads apart at a glance: the Warden's tower
// shield, the Reedbow's hood and longbow, the Cinderseer's flame staff, the Lampwright's hat and
// lantern, the Mothblade's wing cloak; the Hollow's hunched husks, thorn bulbs, bog mounds,
// candle-eyed callers and the great Bellwraith. Also the team ring, facing chevron and HP bar.

import { PALETTE } from '../config.js';

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, fill, points) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fill();
}

function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 3, 0, Math.PI * 2);
  ctx.fill();
  ellipse(ctx, x, y, r, r, '#fffbe8');
}

const ART = {
  warden(ctx, t) {
    poly(ctx, '#2b3242', [-9, 0, -4, 0, -4, -14, -9, -14]);
    poly(ctx, '#2b3242', [4, 0, 9, 0, 9, -14, 4, -14]);
    poly(ctx, '#46618c', [-12, -14, 12, -14, 10, -34, -10, -34]);
    poly(ctx, '#7c9cc8', [-10, -34, 10, -34, 7, -38, -7, -38]);
    ellipse(ctx, 0, -44, 8, 8.5, '#aab6c8');
    poly(ctx, '#1d2230', [-6, -45, 6, -45, 6, -42, -6, -42]);
    poly(ctx, PALETTE.gold, [-2, -52, 2, -52, 4, -62, 0, -58, -4, -62]);
    // sword
    poly(ctx, '#d8dee8', [12, -20, 15, -20, 16, -46, 13, -50, 11, -46]);
    poly(ctx, '#7a5a2a', [9, -20, 18, -20, 18, -17, 9, -17]);
    // tower shield with lantern sigil
    poly(ctx, '#2f5c9a', [-20, -12, -6, -8, -6, -40, -20, -44]);
    poly(ctx, '#8fb4e8', [-20, -44, -6, -40, -6, -38, -20, -42]);
    glowDot(ctx, -13, -26, 2.2, 'rgba(255, 210, 110, 0.7)');
  },
  reedbow(ctx, t) {
    poly(ctx, '#2c3a24', [-6, 0, -2, 0, -2, -14, -6, -14]);
    poly(ctx, '#2c3a24', [2, 0, 6, 0, 6, -14, 2, -14]);
    poly(ctx, '#4f7a3c', [-11, -12, 11, -12, 6, -36, -6, -36]);
    poly(ctx, '#6b4a2a', [-12, -34, -8, -36, -4, -14, -8, -12]);
    ellipse(ctx, 0, -41, 6.5, 7, '#d9b48c');
    poly(ctx, '#3d6230', [-9, -38, 9, -38, 0, -58]);
    poly(ctx, '#2a4422', [-4, -42, 4, -42, 0, -36]);
    // longbow
    ctx.strokeStyle = '#a07038';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(8, -28, 22, -1.25, 1.25);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 230, 200, 0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8 + 22 * Math.cos(-1.25), -28 + 22 * Math.sin(-1.25));
    ctx.lineTo(8 + 22 * Math.cos(1.25), -28 + 22 * Math.sin(1.25));
    ctx.stroke();
  },
  cinderseer(ctx, t) {
    poly(ctx, '#7a2430', [-14, 0, 14, 0, 8, -36, -8, -36]);
    poly(ctx, '#a83a3a', [-6, 0, 6, 0, 4, -34, -4, -34]);
    poly(ctx, PALETTE.gold, [-14, 0, 14, 0, 13, -3, -13, -3]);
    ellipse(ctx, 0, -42, 7, 7.5, '#3a1418');
    poly(ctx, '#5c1c24', [-10, -36, 10, -36, 4, -54, 0, -58, -4, -54]);
    glowDot(ctx, -2, -43, 1.4, 'rgba(255, 140, 60, 0.9)');
    glowDot(ctx, 3, -43, 1.4, 'rgba(255, 140, 60, 0.9)');
    poly(ctx, '#5a3a22', [14, 2, 17, 2, 19, -52, 16, -52]);
    const flick = Math.sin(t * 8) * 2;
    glowDot(ctx, 17.5, -58 + flick * 0.3, 4, 'rgba(255, 120, 40, 0.85)');
    poly(ctx, '#ffb347', [13, -56, 22, -56, 17.5, -70 - flick]);
  },
  lampwright(ctx, t) {
    poly(ctx, '#2f6a68', [-13, 0, 13, 0, 10, -30, -10, -30]);
    poly(ctx, '#e8dcbc', [-4, 0, 4, 0, 4, -30, -4, -30]);
    ellipse(ctx, 0, -36, 7, 7, '#e0b890');
    ellipse(ctx, 0, -42, 16, 4, '#5a3e24');
    poly(ctx, '#6e4c2c', [-7, -43, 7, -43, 5, -52, -5, -52]);
    // lantern on a pole
    ctx.strokeStyle = '#6e4c2c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-16, -50);
    ctx.lineTo(-24, -52);
    ctx.stroke();
    const sway = Math.sin(t * 2.2) * 1.5;
    glowDot(ctx, -24 + sway, -44, 3.5, 'rgba(255, 214, 120, 0.85)');
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-28 + sway, -49, 8, 10);
  },
  mothblade(ctx, t) {
    const flap = Math.sin(t * 3) * 2;
    poly(ctx, '#3c2a52', [-4, -30, -24, -40 - flap, -22, -18, -6, -12]);
    poly(ctx, '#4e3a6a', [4, -30, 22, -42 - flap, 20, -16, 6, -12]);
    ellipse(ctx, -16, -30, 3, 3, '#c9a8ff');
    ellipse(ctx, 14, -31, 3, 3, '#c9a8ff');
    poly(ctx, '#20182c', [-7, 0, -3, 0, -1, -12, -7, -12]);
    poly(ctx, '#20182c', [3, 0, 8, 0, 7, -12, 1, -12]);
    poly(ctx, '#5a4278', [-8, -10, 8, -10, 6, -30, -6, -30]);
    ellipse(ctx, 0, -36, 6.5, 6.5, '#d0aa88');
    poly(ctx, '#2a1f3a', [-7, -38, 7, -38, 5, -44, -5, -44]);
    poly(ctx, '#b03a4a', [-6, -31, 6, -31, 18, -28 + flap, 6, -28]);
    poly(ctx, '#dfe6f2', [10, -18, 22, -22, 11, -15]);
    poly(ctx, '#dfe6f2', [-10, -18, -22, -14, -11, -15]);
  },
  husk(ctx, t) {
    const sway = Math.sin(t * 2.5) * 1.5;
    poly(ctx, '#2a2233', [-8, 0, -3, 0, -4, -12, -9, -10]);
    poly(ctx, '#2a2233', [4, 0, 9, 0, 9, -10, 4, -12]);
    poly(ctx, '#4a3a58', [-12, -10, 12, -10, 9, -30, -6, -34]);
    ellipse(ctx, 4 + sway, -34, 8, 7, '#5c4a6c');
    glowDot(ctx, 2 + sway, -35, 1.5, 'rgba(120, 255, 200, 0.9)');
    glowDot(ctx, 7 + sway, -35, 1.5, 'rgba(120, 255, 200, 0.9)');
    poly(ctx, '#3a2c46', [-12, -26, -8, -28, -16, -4, -19, -4]);
    poly(ctx, '#3a2c46', [10, -26, 14, -24, 18, -2, 14, -2]);
    poly(ctx, '#cfc6d8', [-19, -4, -21, 0, -16, -4]);
    poly(ctx, '#cfc6d8', [18, -2, 21, 2, 14, -2]);
  },
  spitter(ctx, t) {
    const pulse = Math.sin(t * 4) * 1.2;
    ctx.strokeStyle = '#2c2418';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(s * 12, -6);
      ctx.lineTo(s * 14, 0);
      ctx.moveTo(0, -12);
      ctx.lineTo(s * 6, -4);
      ctx.lineTo(s * 7, 0);
      ctx.stroke();
    }
    ellipse(ctx, 0, -20, 12 + pulse, 11 + pulse, '#5a6a2c');
    ellipse(ctx, -3, -24, 5, 4, '#7a8c3c');
    for (let i = 0; i < 6; i += 1) {
      const a = -Math.PI * (0.15 + i * 0.14);
      poly(ctx, '#d8d0a0', [Math.cos(a) * 10, -20 + Math.sin(a) * 10, Math.cos(a) * 19, -20 + Math.sin(a) * 18, Math.cos(a + 0.12) * 10, -20 + Math.sin(a + 0.12) * 10]);
    }
    poly(ctx, '#3e4a1c', [8, -22, 18, -26, 18, -18, 8, -17]);
    glowDot(ctx, 3, -22, 1.8, 'rgba(255, 90, 90, 0.9)');
  },
  brute(ctx, t) {
    const breathe = Math.sin(t * 1.8) * 1.2;
    poly(ctx, '#2a2a20', [-12, 0, -4, 0, -5, -10, -12, -10]);
    poly(ctx, '#2a2a20', [4, 0, 12, 0, 12, -10, 5, -10]);
    ellipse(ctx, 0, -26, 19 + breathe, 18, '#4a5236');
    ellipse(ctx, -5, -34, 10, 7, '#5f6a42');
    poly(ctx, '#3a4a28', [-19, -30, -26, -6, -18, -2, -12, -24]);
    poly(ctx, '#3a4a28', [19, -30, 27, -6, 19, -2, 12, -24]);
    ellipse(ctx, 2, -46, 7, 6, '#3c4430');
    glowDot(ctx, 0, -47, 1.5, 'rgba(255, 200, 80, 0.9)');
    glowDot(ctx, 5, -47, 1.5, 'rgba(255, 200, 80, 0.9)');
    ctx.fillStyle = '#6a8a40';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(-14 + i * 8, -42 + (i % 2) * 4, 3, 6);
  },
  caller(ctx, t) {
    const bob = Math.sin(t * 2) * 2;
    ctx.save();
    ctx.translate(0, -6 + bob);
    ctx.fillStyle = '#3a2450';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    for (let i = 0; i <= 6; i += 1) ctx.lineTo(-12 + i * 4, i % 2 ? -4 : 2);
    ctx.lineTo(9, -32);
    ctx.lineTo(-9, -32);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, 0, -38, 8, 8, '#2a1a3c');
    poly(ctx, '#2a1a3c', [-8, -40, -14, -52, -4, -44]);
    poly(ctx, '#2a1a3c', [8, -40, 14, -52, 4, -44]);
    glowDot(ctx, -3, -38, 1.6, 'rgba(200, 140, 255, 0.95)');
    glowDot(ctx, 3, -38, 1.6, 'rgba(200, 140, 255, 0.95)');
    poly(ctx, '#4a3a2a', [12, 4, 14, 4, 16, -44, 14, -44]);
    glowDot(ctx, 15, -48, 3.5, 'rgba(170, 110, 255, 0.8)');
    ctx.restore();
  },
  bellwraith(ctx, t) {
    const bob = Math.sin(t * 1.5) * 2;
    ctx.save();
    ctx.translate(0, bob);
    ctx.fillStyle = '#22303a';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    for (let i = 0; i <= 8; i += 1) ctx.lineTo(-26 + i * 6.5, i % 2 ? -6 : 3);
    ctx.quadraticCurveTo(24, -40, 14, -54);
    ctx.lineTo(-14, -54);
    ctx.quadraticCurveTo(-24, -40, -26, 0);
    ctx.fill();
    // rusted bell head
    const g = ctx.createLinearGradient(-16, 0, 16, 0);
    g.addColorStop(0, '#8a5a2a');
    g.addColorStop(0.5, '#c88a40');
    g.addColorStop(1, '#5a3a1c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-17, -52);
    ctx.quadraticCurveTo(-14, -80, 0, -82);
    ctx.quadraticCurveTo(14, -80, 17, -52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a8a7a';
    ctx.fillRect(-17, -56, 34, 4);
    glowDot(ctx, -6, -66, 2.6, 'rgba(120, 255, 220, 0.95)');
    glowDot(ctx, 6, -66, 2.6, 'rgba(120, 255, 220, 0.95)');
    ctx.strokeStyle = '#6a6a6a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -40);
    ctx.quadraticCurveTo(-30, -20, -24, -4);
    ctx.moveTo(20, -40);
    ctx.quadraticCurveTo(32, -22, 26, -6);
    ctx.stroke();
    ctx.restore();
  },
};

/** Draw a unit standing at (x, y), the centre of its tile's top face. */
export function drawUnit(ctx, unit, x, y, opts = {}) {
  const t = opts.time ?? 0;
  const ring = unit.team === 'wardens' ? PALETTE.warden : PALETTE.hollow;
  const scale = unit.boss ? 1.12 : 1.1;
  ctx.save();
  ctx.globalAlpha = opts.alpha ?? 1;
  ellipse(ctx, x, y + 2, 20 * scale, 9 * scale, 'rgba(0,0,0,0.35)');
  // team ring with a chevron for facing
  ctx.strokeStyle = ring;
  ctx.lineWidth = opts.active ? 3 : 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 19 * scale, 9 * scale, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (opts.facingVec) {
    const fx = x + opts.facingVec.x * 0.42;
    const fy = y + 1 + opts.facingVec.y * 0.42;
    const ang = Math.atan2(opts.facingVec.y, opts.facingVec.x);
    ctx.fillStyle = ring;
    ctx.beginPath();
    ctx.moveTo(fx + Math.cos(ang) * 7, fy + Math.sin(ang) * 7);
    ctx.lineTo(fx + Math.cos(ang + 2.3) * 6, fy + Math.sin(ang + 2.3) * 6);
    ctx.lineTo(fx + Math.cos(ang - 2.3) * 6, fy + Math.sin(ang - 2.3) * 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.translate(x, y);
  ctx.scale(scale * (opts.flip ? -1 : 1), scale);
  // A soft team-coloured rim keeps dark Hollow and blue Wardens readable on any ground.
  ctx.shadowColor = unit.team === 'wardens' ? 'rgba(120, 190, 255, 0.55)' : 'rgba(255, 90, 110, 0.55)';
  ctx.shadowBlur = opts.active ? 12 : 7;
  if (opts.flash > 0) drawFlashed(ctx, unit, t + unit.id * 0.7, opts.flash);
  else ART[unit.art](ctx, t + unit.id * 0.7);
  ctx.shadowBlur = 0;
  ctx.restore();
}

// A struck unit blinks white. The tint is laid over the sprite alone on a small canvas of its own:
// 'source-atop' on the board itself would whiten the tiles behind the unit too.
const SPRITE = { w: 140, h: 170, ox: 70, oy: 150, res: 2 };
let spriteCanvas = null;

function drawFlashed(ctx, unit, t, flash) {
  if (!spriteCanvas) {
    spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = SPRITE.w * SPRITE.res;
    spriteCanvas.height = SPRITE.h * SPRITE.res;
  }
  const s = spriteCanvas.getContext('2d');
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = 'source-over';
  s.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
  s.setTransform(SPRITE.res, 0, 0, SPRITE.res, SPRITE.ox * SPRITE.res, SPRITE.oy * SPRITE.res);
  ART[unit.art](s, t);
  s.globalCompositeOperation = 'source-atop';
  s.fillStyle = `rgba(255, 255, 255, ${Math.min(1, flash) * 0.85})`;
  s.fillRect(-SPRITE.ox, -SPRITE.oy, SPRITE.w, SPRITE.h);
  ctx.drawImage(spriteCanvas, -SPRITE.ox, -SPRITE.oy, SPRITE.w, SPRITE.h);
}

const STATUS_ICONS = [
  ['burning', '#ff8a3d', 'B'],
  ['rooted', '#c58cff', 'R'],
  ['marked', '#ffe066', 'M'],
  ['guarded', '#7cc4ff', 'G'],
  ['weakened', '#a0a8b8', 'W'],
];

/** The small HP bar and status pips over a unit's head. */
export function drawUnitBar(ctx, unit, x, y, hpShown) {
  const top = y - (unit.boss ? 96 : 70);
  const w = unit.boss ? 52 : 36;
  ctx.fillStyle = 'rgba(8, 10, 16, 0.8)';
  ctx.fillRect(x - w / 2 - 1, top - 1, w + 2, 6);
  ctx.fillStyle = unit.team === 'wardens' ? PALETTE.warden : PALETTE.hollow;
  ctx.fillRect(x - w / 2, top, (w * Math.max(0, hpShown)) / unit.maxHp, 4);
  let px = x - w / 2;
  for (const [key, color, letter] of STATUS_ICONS) {
    if (!unit.status[key]) continue;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px + 4, top - 7, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10131c';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(letter, px + 4, top - 4.5);
    px += 11;
  }
}

/** A head-and-shoulders portrait for the turn order and unit cards. */
export function drawPortrait(ctx, unit, x, y, size, time = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();
  const bg = ctx.createLinearGradient(x, y, x, y + size);
  bg.addColorStop(0, unit.team === 'wardens' ? '#24406a' : '#5a1f2e');
  bg.addColorStop(1, '#10131c');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, size, size);
  const s = size / (unit.boss ? 70 : 46);
  ctx.translate(x + size / 2, y + size * (unit.boss ? 1.12 : 1.05));
  ctx.scale(s, s);
  ART[unit.art](ctx, time);
  ctx.restore();
}
