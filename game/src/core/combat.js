// Attack maths: the forecast a player sees before committing (hit chance, damage range, crit, and
// every reason behind them), and the roll that resolves it. Positioning drives most of it:
// height, flanks and rear, cover, footing, marks and guards.

import { tileAt, lineOfSight, manhattan } from './board.js';

/** Which side of the target the attacker stands on, given the target's facing. */
export function attackAngle(attacker, target) {
  const dx = attacker.x - target.x;
  const dy = attacker.y - target.y;
  const f = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 0, y: -1 },
  ][target.facing];
  const dot = dx * f.x + dy * f.y;
  const side = Math.abs(dx * f.y - dy * f.x);
  if (dot < 0 && Math.abs(dot) >= side) return 'rear';
  if (dot > 0 && dot >= side) return 'front';
  return 'flank';
}

/** The farthest an attack reaches from `from` against `to`: ranged reach grows from high ground. */
export function maxReach(board, range, kind, from, to) {
  const a = tileAt(board, from.x, from.y);
  const b = tileAt(board, to.x, to.y);
  if (kind === 'ranged' && a && b && a.height - b.height >= 2) return range[1] + 1;
  return range[1];
}

/** Can an attack of this range and kind, made from `from`, land on `to`? */
export function canReach(board, range, kind, from, to) {
  const d = manhattan(from, to);
  if (d < range[0] || d > maxReach(board, range, kind, from, to)) return false;
  if ((kind === 'ranged' || kind === 'magic') && d > 1 && !lineOfSight(board, from, to)) return false;
  return true;
}

/**
 * The full forecast of `attacker` striking `target` from tile `from` with the given power and kind
 * (a plain attack or an ability). Each modifier is listed with its label for the HUD and the log.
 */
export function forecastAttack(battle, attacker, target, opts = {}) {
  const from = opts.from ?? attacker;
  const kind = opts.kind ?? attacker.attackKind;
  const power = opts.power ?? 0;
  const board = battle.board;
  const fromTile = tileAt(board, from.x, from.y);
  const toTile = tileAt(board, target.x, target.y);
  const hitMods = [];
  const dmgMods = [];
  let hit = kind === 'magic' ? 92 : 85;

  const rise = fromTile.height - toTile.height;
  if (rise > 0) {
    hitMods.push({ label: 'High ground', value: Math.min(20, rise * 10) });
    dmgMods.push({ label: 'High ground', value: '+1' });
  } else if (rise < 0) {
    hitMods.push({ label: 'Striking uphill', value: -Math.min(20, -rise * 10) });
  }

  const angle = attackAngle(from, target);
  let mult = 1;
  if (angle === 'rear') {
    hitMods.push({ label: 'From behind', value: 20 });
    const back = attacker.backstab ?? 1.25;
    mult *= back;
    dmgMods.push({ label: attacker.backstab ? 'Backstab' : 'From behind', value: `x${back}` });
  } else if (angle === 'flank') {
    hitMods.push({ label: 'Flanking', value: 10 });
  }

  if (toTile.terrain.cover > 0 && kind !== 'magic' && !toTile.fire) {
    const cover = kind === 'ranged' ? toTile.terrain.cover : toTile.terrain.cover / 2;
    hitMods.push({ label: `${toTile.terrain.name} cover`, value: -cover });
  }
  if (toTile.terrain.water === 'shallow') hitMods.push({ label: 'Target wading', value: 10 });
  if (kind === 'ranged' && manhattan(from, target) >= maxReach(board, attacker.range, kind, from, target) && manhattan(from, target) > 2) {
    hitMods.push({ label: 'Long shot', value: -10 });
  }
  if (target.status.marked) {
    hitMods.push({ label: 'Flare mark', value: 20 });
    dmgMods.push({ label: 'Flare mark', value: '+3' });
  }

  for (const m of hitMods) hit += m.value;
  hit = Math.max(5, Math.min(100, hit));

  let base = attacker.atk + power + (rise > 0 ? 1 : 0) + (target.status.marked ? 3 : 0);
  if (attacker.status.weakened) {
    base -= 3;
    dmgMods.push({ label: 'Weakened', value: '-3' });
  }
  base -= target.def;
  if (opts.doubleIfBurning && (target.status.burning || toTile.fire > 0)) {
    mult *= 2;
    dmgMods.push({ label: 'Flashpoint on fire', value: 'x2' });
  }
  if (target.status.guarded) {
    mult *= 0.6;
    dmgMods.push({ label: 'Guarded', value: 'x0.6' });
  }
  const low = Math.max(1, Math.round((base - 1) * mult));
  const high = Math.max(1, Math.round((base + 1) * mult));
  const crit = angle === 'rear' ? 15 : 5;
  return { hit, crit, low, high, hitMods, dmgMods, angle, kills: low >= target.hp };
}

/** Roll a forecast: returns { hit, crit, damage, reason } where reason explains a miss. */
export function rollAttack(rng, forecast) {
  const landed = rng.roll(forecast.hit);
  if (!landed) {
    const worst = forecast.hitMods.filter((m) => m.value < 0).sort((a, b) => a.value - b.value)[0];
    return { hit: false, crit: false, damage: 0, reason: worst ? `${worst.label} ${worst.value}%` : `${forecast.hit}% to hit` };
  }
  const crit = rng.roll(forecast.crit);
  let damage = rng.int(forecast.low, forecast.high);
  if (crit) damage = Math.round(damage * 1.5);
  return { hit: true, crit, damage, reason: '' };
}
