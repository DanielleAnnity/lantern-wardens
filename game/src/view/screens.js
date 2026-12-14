// The screens around the battles: the title, the campaign map of three missions, the help card
// and the victory or defeat report that ends each map.

import { PALETTE, VIEW } from '../config.js';
import { MISSIONS } from '../data/missions.js';
import { CLASSES } from '../data/unitClasses.js';
import { panel } from './hud.js';
import { drawPortrait } from './unitArt.js';

function text(ctx, str, x, y, font, color = PALETTE.text, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

function veil(ctx, alpha) {
  ctx.fillStyle = `rgba(8, 10, 16, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function titleButtons() {
  return [
    { id: 'campaign', label: 'Begin the Campaign', x: 490, y: 420, w: 300, h: 48 },
    { id: 'help', label: 'How to Play', x: 490, y: 480, w: 300, h: 48 },
  ];
}

function button(ctx, b, hovered) {
  panel(ctx, b.x, b.y, b.w, b.h, { fill: hovered ? 'rgba(80, 64, 24, 0.95)' : PALETTE.panel, edge: hovered ? PALETTE.gold : PALETTE.panelEdge });
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 6, 'bold 17px Georgia, serif', hovered ? PALETTE.gold : PALETTE.text, 'center');
}

function lanternLogo(ctx, x, y, time) {
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 90);
  glow.addColorStop(0, 'rgba(255, 210, 120, 0.55)');
  glow.addColorStop(1, 'rgba(255, 210, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 90, y - 90, 180, 180);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 30);
  ctx.lineTo(x + 18, y - 30);
  ctx.lineTo(x + 22, y + 24);
  ctx.lineTo(x - 22, y + 24);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - 38, 9, Math.PI, 0);
  ctx.stroke();
  const flick = 1 + Math.sin(time * 7) * 0.08;
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.moveTo(x, y - 18 * flick);
  ctx.quadraticCurveTo(x + 10, y + 4, x, y + 12);
  ctx.quadraticCurveTo(x - 10, y + 4, x, y - 18 * flick);
  ctx.fill();
}

export function drawTitle(ctx, time, hover, drawBackdropBoard) {
  drawBackdropBoard();
  veil(ctx, 0.55);
  lanternLogo(ctx, VIEW.width / 2, 150, time);
  text(ctx, 'LANTERN WARDENS', VIEW.width / 2, 270, 'bold 64px Georgia, serif', PALETTE.gold, 'center');
  text(ctx, 'Tactics of Fire, Fen and Formation', VIEW.width / 2, 306, 'italic 20px Georgia, serif', PALETTE.text, 'center');
  text(ctx, 'Five lantern-bearers against the Hollow that crawl out of the drowned marsh.', VIEW.width / 2, 350, '15px sans-serif', PALETTE.textDim, 'center');
  for (const b of titleButtons()) button(ctx, b, hover === b.id);
  text(ctx, 'Mouse or keyboard · Enter to begin · H for help', VIEW.width / 2, 690, '12px sans-serif', PALETTE.textDim, 'center');
}

export function missionCards() {
  return MISSIONS.map((m, i) => ({ id: i, x: 70 + i * 386, y: 170, w: 366, h: 400 }));
}

export function drawMissionSelect(ctx, time, progress, hover, drawBackdropBoard) {
  drawBackdropBoard();
  veil(ctx, 0.7);
  text(ctx, 'THE CAMPAIGN', VIEW.width / 2, 92, 'bold 40px Georgia, serif', PALETTE.gold, 'center');
  text(ctx, 'Three battles from the reed-bank to the sunken belfry. Each map ends when its objective is met.', VIEW.width / 2, 126, '15px sans-serif', PALETTE.textDim, 'center');
  missionCards().forEach((card, i) => {
    const m = MISSIONS[i];
    const unlocked = i <= progress.cleared;
    const cleared = i < progress.cleared;
    const hovered = hover === i && unlocked;
    panel(ctx, card.x, card.y, card.w, card.h, { fill: hovered ? 'rgba(36, 44, 66, 0.96)' : PALETTE.panel, edge: hovered ? PALETTE.gold : PALETTE.panelEdge, radius: 12 });
    ctx.globalAlpha = unlocked ? 1 : 0.45;
    text(ctx, `MISSION ${i + 1}`, card.x + 20, card.y + 32, 'bold 12px sans-serif', PALETTE.textDim);
    text(ctx, m.name, card.x + 20, card.y + 62, 'bold 24px Georgia, serif', PALETTE.gold);
    wrapText(ctx, m.blurb, card.x + 20, card.y + 92, card.w - 40, 19, '14px sans-serif', PALETTE.text);
    text(ctx, `Objective: ${m.objectiveText}`, card.x + 20, card.y + 180, 'bold 14px sans-serif', '#ff9aa8');
    text(ctx, 'YOUR WARDENS', card.x + 20, card.y + 214, 'bold 11px sans-serif', PALETTE.textDim);
    const wardens = m.units.filter((u) => ['warden', 'reedbow', 'cinderseer', 'lampwright', 'mothblade'].includes(u.cls));
    wardens.forEach((u, j) => {
      const fake = { art: CLASSES[u.cls].art, team: 'wardens', boss: false };
      drawPortrait(ctx, fake, card.x + 20 + j * 62, card.y + 222, 54, time);
    });
    const foes = m.units.length - wardens.length;
    text(ctx, `${foes} Hollow on the field${m.objective === 'boss' ? ', led by the Bellwraith' : ''}`, card.x + 20, card.y + 304, '13px sans-serif', PALETTE.textDim);
    wrapText(ctx, `Tip: ${m.tip}`, card.x + 20, card.y + 330, card.w - 40, 17, 'italic 12px sans-serif', PALETTE.textDim);
    const status = cleared ? 'CLEARED · play again' : unlocked ? 'READY · click to deploy' : 'LOCKED · clear the mission before';
    text(ctx, status, card.x + card.w / 2, card.y + card.h - 18, 'bold 13px sans-serif', cleared ? '#8af0a8' : unlocked ? PALETTE.gold : PALETTE.textDim, 'center');
    ctx.globalAlpha = 1;
  });
  text(ctx, 'Esc: back to title', VIEW.width / 2, 690, '12px sans-serif', PALETTE.textDim, 'center');
}

function wrapText(ctx, str, x, y, maxW, lineH, font, color) {
  ctx.font = font;
  let line = '';
  let yy = y;
  for (const word of str.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, x, yy, font, color);
      line = word;
      yy += lineH;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, font, color);
}

const HELP = [
  ['Turns', 'Every unit acts once a round, fastest first: the timeline at the top shows who is next. On a turn, move once and act once, in either order.'],
  ['Moving', 'Blue tiles show where you can walk. Thickets cost 2, shallows 2, bog 3. Climbing is limited by Jump: the Warden climbs 1 level, the Mothblade 3.'],
  ['Striking', 'The forecast shows hit chance, damage and every reason. High ground +10% per level and +1 damage; flanks +10%; from behind +20% and +25% damage.'],
  ['Cover', 'A thicket gives -20% against arrows, -10% against blades. Magic ignores cover. Burning thickets give none.'],
  ['Fire', 'Kindle sets grass, thickets and planks ablaze for 2 rounds: anyone in it burns 3 a turn. Flashpoint does double to the burning. Water douses.'],
  ['Shoves', 'Shield Bash shoves 1 tile: into stone or a body +4, into deep water +8, off a 2-level ledge it falls. Into fire, it ignites.'],
  ['Danger', 'Hover a Hollow to see every tile it can strike next turn (red outline); D shows the whole Hollow danger zone. R or Q/E turns your unit: guard your back.'],
  ['Keys', '1-3 actions · Space end turn · U undo move · R/Q/E face · D danger · Esc cancel · Tab targets · Arrows + Enter cursor · F fast · M mute'],
];

export function drawHelp(ctx) {
  veil(ctx, 0.75);
  panel(ctx, 160, 60, 960, 600, { radius: 12 });
  text(ctx, 'HOW TO PLAY', VIEW.width / 2, 104, 'bold 30px Georgia, serif', PALETTE.gold, 'center');
  HELP.forEach(([k, v], i) => {
    const y = 148 + i * 60;
    text(ctx, k, 196, y, 'bold 16px Georgia, serif', PALETTE.gold);
    wrapText(ctx, v, 320, y, 760, 19, '14px sans-serif', PALETTE.text);
  });
  text(ctx, 'H or Esc to close', VIEW.width / 2, 640, '12px sans-serif', PALETTE.textDim, 'center');
}

export function resultButtons(outcome, hasNext) {
  const list = [];
  if (outcome === 'victory' && hasNext) list.push({ id: 'next', label: 'Next Mission' });
  list.push({ id: 'retry', label: outcome === 'victory' ? 'Replay' : 'Try Again' });
  list.push({ id: 'missions', label: 'Campaign' });
  const w = 190;
  const total = list.length * (w + 14) - 14;
  return list.map((b, i) => ({ ...b, x: VIEW.width / 2 - total / 2 + i * (w + 14), y: 470, w, h: 48 }));
}

function grade(battle) {
  const s = battle.stats;
  const score = s.dealt - s.taken * 0.6 - s.lost * 25 - battle.round * 2;
  return score > 90 ? 'S' : score > 60 ? 'A' : score > 30 ? 'B' : 'C';
}

export function drawResult(ctx, battle, hover, hasNext) {
  veil(ctx, 0.35);
  const win = battle.outcome === 'victory';
  panel(ctx, 330, 150, 620, 390, { radius: 14, edge: win ? PALETTE.gold : PALETTE.hollow });
  text(ctx, win ? 'VICTORY' : 'DEFEAT', VIEW.width / 2, 218, 'bold 56px Georgia, serif', win ? PALETTE.gold : '#ff8090', 'center');
  text(ctx, win ? `${battle.mission.name} is won. ${battle.mission.objectiveText}: done.` : 'The last lantern gutters out in the fen.', VIEW.width / 2, 252, 'italic 16px Georgia, serif', PALETTE.text, 'center');
  const s = battle.stats;
  const rows = [
    ['Rounds', battle.round],
    ['Hollow defeated', s.kills],
    ['Damage dealt', s.dealt],
    ['Damage taken', s.taken],
    ['Wardens fallen', s.lost],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 440, 296 + i * 30, '16px sans-serif', PALETTE.textDim);
    text(ctx, String(v), 700, 296 + i * 30, 'bold 18px Georgia, serif', PALETTE.text, 'right');
  });
  if (win) {
    text(ctx, 'RANK', 820, 300, 'bold 12px sans-serif', PALETTE.textDim, 'center');
    text(ctx, grade(battle), 820, 380, 'bold 84px Georgia, serif', PALETTE.gold, 'center');
  }
  for (const b of resultButtons(battle.outcome, hasNext)) button(ctx, b, hover === b.id);
}
