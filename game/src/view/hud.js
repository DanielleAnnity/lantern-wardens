// The battle HUD: the turn-order timeline, the objective, the active unit's card, the action bar,
// the attack forecast (hit, damage, crit and every reason), the terrain readout, the combat log
// and the turn banner.

import { PALETTE, VIEW } from '../config.js';
import { ABILITIES } from '../data/abilities.js';
import { tileAt } from '../core/board.js';
import { previewOrder } from '../core/turnOrder.js';
import { drawPortrait } from './unitArt.js';

export function panel(ctx, x, y, w, h, opts = {}) {
  ctx.save();
  ctx.fillStyle = opts.fill ?? PALETTE.panel;
  ctx.strokeStyle = opts.edge ?? PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, opts.radius ?? 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, opts = {}) {
  ctx.font = opts.font ?? '13px sans-serif';
  ctx.fillStyle = opts.color ?? PALETTE.text;
  ctx.textAlign = opts.align ?? 'left';
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, value, max, color, preview = 0) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  const filled = (w * Math.max(0, value)) / max;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, filled, h);
  if (preview > 0) {
    const cut = Math.min(filled, (w * preview) / max);
    ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
    for (let i = 0; i < cut; i += 4) ctx.fillRect(x + filled - cut + i, y, 2, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

/** The timeline of who acts next, with round dividers. */
export function drawTurnOrder(ctx, battle, time) {
  const entries = previewOrder(battle, 13);
  panel(ctx, 12, 10, 760, 70);
  text(ctx, 'TURN ORDER', 24, 28, { font: 'bold 11px sans-serif', color: PALETTE.textDim });
  text(ctx, `Round ${battle.round}`, 24, 50, { font: 'bold 18px Georgia, serif', color: PALETTE.gold });
  let x = 112;
  let lastRound = battle.round;
  entries.forEach((entry, i) => {
    const unit = battle.unitById(entry.id);
    if (entry.round !== lastRound) {
      ctx.fillStyle = PALETTE.panelEdge;
      ctx.fillRect(x - 1, 18, 2, 54);
      text(ctx, `R${entry.round}`, x + 4, 28, { font: 'bold 10px sans-serif', color: PALETTE.textDim });
      x += 22;
      lastRound = entry.round;
    }
    const size = i === 0 ? 52 : 40;
    const y = i === 0 ? 20 : 30;
    drawPortrait(ctx, unit, x, y, size, time);
    ctx.lineWidth = i === 0 ? 3 : 2;
    ctx.strokeStyle = i === 0 ? PALETTE.gold : unit.team === 'wardens' ? PALETTE.warden : PALETTE.hollow;
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
    if (i === 0) text(ctx, 'NOW', x + size / 2, 82, { font: 'bold 9px sans-serif', color: PALETTE.gold, align: 'center' });
    x += size + 6;
  });
}

export function drawObjective(ctx, battle) {
  const m = battle.mission;
  const left = battle.units.filter((u) => u.team === 'hollow' && u.hp > 0).length;
  const boss = battle.units.find((u) => u.boss);
  panel(ctx, 784, 10, 484, 70);
  text(ctx, m.name.toUpperCase(), 798, 30, { font: 'bold 15px Georgia, serif', color: PALETTE.gold });
  text(ctx, `Objective: ${m.objectiveText}`, 798, 50, { font: '13px sans-serif' });
  const status = m.objective === 'boss' && boss ? `Bellwraith ${Math.max(0, boss.hp)}/${boss.maxHp} HP · ${left} Hollow remain` : `${left} Hollow remain`;
  text(ctx, status, 798, 69, { font: '12px sans-serif', color: PALETTE.textDim });
  text(ctx, '[H] help', 1256, 30, { font: '11px sans-serif', color: PALETTE.textDim, align: 'right' });
}

const STATUS_TEXT = {
  burning: ['Burning', '#ff8a3d'],
  rooted: ['Rooted', '#c58cff'],
  marked: ['Marked', '#ffe066'],
  guarded: ['Guarded', '#7cc4ff'],
  weakened: ['Weakened', '#a0a8b8'],
};

/** A unit's card: portrait, name, HP, stats and statuses. */
export function drawUnitCard(ctx, unit, x, y, time, opts = {}) {
  const w = 300;
  const h = 118;
  panel(ctx, x, y, w, h, { edge: unit.team === 'wardens' ? PALETTE.wardenDark : PALETTE.hollowDark });
  drawPortrait(ctx, unit, x + 10, y + 10, 64, time);
  ctx.strokeStyle = unit.team === 'wardens' ? PALETTE.warden : PALETTE.hollow;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 10, y + 10, 64, 64);
  text(ctx, unit.name, x + 84, y + 27, { font: 'bold 16px Georgia, serif' });
  text(ctx, unit.name === unit.className ? unit.role : `${unit.className} · ${unit.role}`, x + 84, y + 44, { font: '12px sans-serif', color: PALETTE.textDim });
  const hp = opts.hpShown ?? unit.hp;
  bar(ctx, x + 84, y + 52, 204, 12, hp, unit.maxHp, unit.team === 'wardens' ? '#4fae6a' : '#c84a5a', opts.preview ?? 0);
  text(ctx, `${Math.max(0, hp)} / ${unit.maxHp}`, x + 186, y + 62, { font: 'bold 10px sans-serif', align: 'center' });
  const reach = unit.range[0] === unit.range[1] ? `${unit.range[0]}` : `${unit.range[0]}-${unit.range[1]}`;
  const stats = [
    ['MOV', opts.showMoveLeft ? `${unit.moveLeft}/${unit.move}` : unit.move],
    ['JMP', unit.jump],
    ['ATK', unit.atk - (unit.status.weakened ? 3 : 0)],
    ['DEF', unit.def],
    ['SPD', unit.spd],
    ['RNG', reach],
  ];
  stats.forEach(([k, v], i) => {
    const sx = x + 84 + i * 35;
    text(ctx, k, sx, y + 80, { font: 'bold 9px sans-serif', color: PALETTE.textDim });
    text(ctx, String(v), sx, y + 94, { font: 'bold 13px sans-serif' });
  });
  let sx = x + 10;
  for (const [key, [label, color]] of Object.entries(STATUS_TEXT)) {
    if (!unit.status[key]) continue;
    ctx.font = 'bold 10px sans-serif';
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(sx, y + 100, tw, 13);
    ctx.globalAlpha = 1;
    text(ctx, label, sx + 5, y + 110, { font: 'bold 10px sans-serif', color });
    sx += tw + 4;
  }
  if (sx === x + 10 && unit.passive) text(ctx, unit.passive, x + 10, y + 110, { font: '10px sans-serif', color: PALETTE.textDim });
}

/** The action buttons for the active Warden, laid out once for drawing and for clicks. */
export function actionBarLayout(unit) {
  const items = [{ id: 'attack', label: unit.attackName, hint: 'Attack', key: '1' }];
  unit.abilities.forEach((id, i) => items.push({ id, label: ABILITIES[id].name, hint: 'Ability', key: String(i + 2) }));
  items.push({ id: 'wait', label: 'End Turn', hint: 'Wait', key: 'Space' });
  const w = 118;
  const total = items.length * (w + 8) - 8;
  const x0 = Math.round(VIEW.width / 2 - total / 2) + 10;
  return items.map((item, i) => ({ ...item, x: x0 + i * (w + 8), y: 650, w, h: 56 }));
}

export function drawActionBar(ctx, unit, ui) {
  const items = actionBarLayout(unit);
  for (const item of items) {
    const ability = ABILITIES[item.id];
    const cooldown = ability ? unit.cooldowns[item.id] ?? 0 : 0;
    const used = item.id !== 'wait' && unit.acted;
    const disabled = used || cooldown > 0;
    const selected = ui.action === item.id;
    const hovered = ui.menuHover === item.id;
    panel(ctx, item.x, item.y, item.w, item.h, {
      fill: selected ? 'rgba(80, 64, 24, 0.95)' : hovered ? 'rgba(38, 48, 74, 0.95)' : PALETTE.panel,
      edge: selected ? PALETTE.gold : hovered ? PALETTE.moveEdge : PALETTE.panelEdge,
    });
    ctx.globalAlpha = disabled ? 0.4 : 1;
    text(ctx, item.key, item.x + 8, item.y + 16, { font: 'bold 10px sans-serif', color: PALETTE.gold });
    text(ctx, item.hint.toUpperCase(), item.x + item.w - 8, item.y + 16, { font: 'bold 9px sans-serif', color: PALETTE.textDim, align: 'right' });
    text(ctx, item.label, item.x + item.w / 2, item.y + 37, { font: 'bold 13px sans-serif', align: 'center' });
    if (cooldown > 0) text(ctx, `ready in ${cooldown}`, item.x + item.w / 2, item.y + 51, { font: '10px sans-serif', color: PALETTE.ember, align: 'center' });
    else if (used) text(ctx, 'acted', item.x + item.w / 2, item.y + 51, { font: '10px sans-serif', color: PALETTE.textDim, align: 'center' });
    ctx.globalAlpha = 1;
  }
  const hint = ui.hint ?? '';
  if (hint) text(ctx, hint, VIEW.width / 2 + 10, 640, { font: 'italic 12px sans-serif', color: PALETTE.textDim, align: 'center' });
  const tip = ui.menuHover && ABILITIES[ui.menuHover];
  if (tip) {
    const item = items.find((i) => i.id === ui.menuHover);
    const w = 300;
    const x = Math.min(VIEW.width - w - 10, Math.max(10, item.x + item.w / 2 - w / 2));
    panel(ctx, x, 560, w, 76);
    text(ctx, `${tip.name}  ·  range ${tip.range[0]}-${tip.range[1]}  ·  cooldown ${tip.cooldown}`, x + 10, 578, { font: 'bold 12px sans-serif', color: PALETTE.gold });
    wrap(ctx, tip.desc, x + 10, 596, w - 20, 15, '12px sans-serif');
  }
}

function wrap(ctx, str, x, y, maxW, lineH, font, color = PALETTE.text) {
  ctx.font = font;
  let line = '';
  let yy = y;
  for (const word of str.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, x, yy, { font, color });
      line = word;
      yy += lineH;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, { font, color });
  return yy;
}

/** The forecast for one strike: target, chance, damage range, crit and the reasons. */
export function drawForecast(ctx, forecast, attacker, target, label, time) {
  const x = 968;
  const y = 92;
  const w = 300;
  const rows = forecast.hitMods.length + forecast.dmgMods.length;
  const h = 150 + rows * 16;
  panel(ctx, x, y, w, h, { edge: PALETTE.attackEdge });
  text(ctx, `FORECAST · ${label.toUpperCase()}`, x + 12, y + 20, { font: 'bold 11px sans-serif', color: PALETTE.attackEdge });
  drawPortrait(ctx, target, x + 12, y + 30, 44, time);
  text(ctx, target.name, x + 64, y + 46, { font: 'bold 14px Georgia, serif' });
  bar(ctx, x + 64, y + 54, 222, 10, target.hp, target.maxHp, target.team === 'hollow' ? '#c84a5a' : '#4fae6a', forecast.high);
  text(ctx, `${target.hp} HP → ${Math.max(0, target.hp - forecast.high)}-${Math.max(0, target.hp - forecast.low)}`, x + 64, y + 78, { font: '11px sans-serif', color: PALETTE.textDim });
  const cells = [
    ['HIT', `${forecast.hit}%`, forecast.hit >= 75 ? '#8af0a8' : forecast.hit >= 50 ? PALETTE.gold : '#ff8a8a'],
    ['DAMAGE', forecast.low === forecast.high ? `${forecast.low}` : `${forecast.low}-${forecast.high}`, PALETTE.text],
    ['CRIT', `${forecast.crit}%`, PALETTE.crit],
  ];
  cells.forEach(([k, v, c], i) => {
    const cx = x + 12 + i * 96;
    text(ctx, k, cx, y + 102, { font: 'bold 10px sans-serif', color: PALETTE.textDim });
    text(ctx, v, cx, y + 126, { font: 'bold 22px Georgia, serif', color: c });
  });
  if (forecast.kills) text(ctx, 'LETHAL', x + w - 12, y + 20, { font: 'bold 11px sans-serif', color: PALETTE.crit, align: 'right' });
  let yy = y + 148;
  for (const m of forecast.hitMods) {
    const good = m.value > 0;
    text(ctx, m.label, x + 12, yy, { font: '12px sans-serif', color: PALETTE.textDim });
    text(ctx, `${good ? '+' : ''}${m.value}% hit`, x + w - 12, yy, { font: 'bold 12px sans-serif', color: good ? '#8af0a8' : '#ff8a8a', align: 'right' });
    yy += 16;
  }
  for (const m of forecast.dmgMods) {
    text(ctx, m.label, x + 12, yy, { font: '12px sans-serif', color: PALETTE.textDim });
    text(ctx, `${m.value} dmg`, x + w - 12, yy, { font: 'bold 12px sans-serif', color: PALETTE.gold, align: 'right' });
    yy += 16;
  }
}

/** What the hovered tile is: terrain, height, cost, cover and fire. */
export function drawTerrainInfo(ctx, battle, tile) {
  const x = 968;
  const y = 92;
  panel(ctx, x, y, 300, 64);
  const t = tile.terrain;
  text(ctx, `${t.name}  ·  height ${tile.height}`, x + 12, y + 22, { font: 'bold 13px sans-serif', color: PALETTE.gold });
  const cost = t.passable ? `move cost ${t.cost}` : 'impassable';
  text(ctx, `${cost}${tile.fire ? `  ·  ablaze ${tile.fire} more round${tile.fire > 1 ? 's' : ''}` : ''}`, x + 12, y + 40, { font: '12px sans-serif', color: tile.fire ? PALETTE.ember : PALETTE.text });
  text(ctx, t.note, x + 12, y + 56, { font: '11px sans-serif', color: PALETTE.textDim });
}

export function drawLog(ctx, battle) {
  const lines = battle.log.slice(-6);
  const x = 968;
  const y = 598;
  panel(ctx, x, y, 300, 112);
  text(ctx, 'BATTLE LOG', x + 12, y + 17, { font: 'bold 10px sans-serif', color: PALETTE.textDim });
  const colors = { good: '#a8e6b8', bad: '#ff9a9a', miss: '#c9d3ea', fire: PALETTE.ember, status: '#c5b3ff', plain: PALETTE.text };
  lines.forEach((l, i) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 8, y + 20, 284, 90);
    ctx.clip();
    text(ctx, l.text, x + 12, y + 34 + i * 15, { font: '11px sans-serif', color: colors[l.tone] ?? PALETTE.text });
    ctx.restore();
  });
}

export function drawBanner(ctx, banner) {
  if (!banner) return;
  const k = banner.age / banner.life;
  const alpha = k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) / 0.25 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  const color = banner.team === 'hollow' ? 'rgba(90, 20, 36, 0.85)' : banner.team === 'wardens' ? 'rgba(20, 44, 84, 0.85)' : 'rgba(40, 32, 12, 0.85)';
  const g = ctx.createLinearGradient(VIEW.width / 2 - 260, 0, VIEW.width / 2 + 260, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.2, color);
  g.addColorStop(0.8, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(VIEW.width / 2 - 260, 300, 520, 62);
  text(ctx, banner.text, VIEW.width / 2, 333, { font: 'bold 26px Georgia, serif', align: 'center', color: banner.team === 'hollow' ? '#ffb0bc' : PALETTE.gold });
  if (banner.sub) text(ctx, banner.sub, VIEW.width / 2, 352, { font: '12px sans-serif', align: 'center', color: PALETTE.text });
  ctx.restore();
}

/** A small hit-chance tag over each foe in reach of the chosen strike. */
export function drawTargetBadge(ctx, x, y, hit, kills) {
  const label = `${hit}%`;
  ctx.font = 'bold 12px sans-serif';
  const w = ctx.measureText(label).width + (kills ? 34 : 14);
  ctx.fillStyle = 'rgba(16, 20, 32, 0.92)';
  ctx.strokeStyle = kills ? PALETTE.crit : PALETTE.attackEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 11, w, 18, 5);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x - (kills ? 10 : 0), y + 3, { font: 'bold 12px sans-serif', align: 'center', color: hit >= 75 ? '#8af0a8' : hit >= 50 ? PALETTE.gold : '#ff8a8a' });
  if (kills) text(ctx, 'KO', x + w / 2 - 11, y + 3, { font: 'bold 10px sans-serif', align: 'center', color: PALETTE.crit });
}

export function terrainAt(battle, tile) {
  return tile ? tileAt(battle.board, tile.x, tile.y) : null;
}
