// How each ability resolves: which tiles it may target, which tiles it covers, and what it does
// when used (shoves, fire, marks, roots, guards, heals, a bent turn order).

import { ABILITIES } from '../data/abilities.js';
import { DIRS, ignite, inBounds, manhattan, tileAt } from './board.js';
import { canStep } from './pathing.js';
import { canReach } from './combat.js';
import { applyDamage, emit, enterTile, heal, log, strike } from './battle.js';
import { quickenInQueue } from './turnOrder.js';

export const COLLISION_DAMAGE = 4;
export const DUNK_DAMAGE = 8;

export function abilityReady(unit, id) {
  return !(unit.cooldowns[id] > 0);
}

/** The straight-line dash tile for Lunge from `from` toward `target`, or null when blocked. */
export function lungeLanding(battle, unit, from, target) {
  if (from.x !== target.x && from.y !== target.y) return null;
  const d = manhattan(from, target);
  if (d < 2 || d > 3) return null;
  const sx = Math.sign(target.x - from.x);
  const sy = Math.sign(target.y - from.y);
  let cur = tileAt(battle.board, from.x, from.y);
  for (let i = 1; i < d; i += 1) {
    const next = tileAt(battle.board, from.x + sx * i, from.y + sy * i);
    if (!next || !canStep(cur, next, unit.jump) || battle.unitAt(next.x, next.y)) return null;
    cur = next;
  }
  return { x: cur.x, y: cur.y };
}

/** The tiles an ability can be aimed at from `from` (the unit's tile unless given). */
export function abilityTargets(battle, unit, id, from = unit) {
  const ability = ABILITIES[id];
  const out = [];
  if (ability.target === 'self') return [{ x: from.x, y: from.y }];
  for (const tile of battle.board.tiles) {
    const d = manhattan(from, tile);
    if (d < ability.range[0] || d > ability.range[1] + 1) continue;
    // Planning from another tile: the unit stands where it would be, not where it is.
    const atFrom = tile.x === from.x && tile.y === from.y;
    let other = atFrom ? unit : battle.unitAt(tile.x, tile.y);
    if (!atFrom && other === unit) other = null;
    if (ability.target === 'enemy') {
      if (!other || other.team === unit.team) continue;
      if (ability.straight) {
        if (!lungeLanding(battle, unit, from, tile)) continue;
      } else if (!canReach(battle.board, ability.range, ability.kind, from, tile)) continue;
    } else if (ability.target === 'ally') {
      if (!other || other.team !== unit.team || (other === unit && ability.range[0] > 0)) continue;
      if (d > ability.range[1]) continue;
      if (id === 'quicken' && battle.queue.indexOf(other.id) <= 0) continue;
    } else if (ability.target === 'tile') {
      if (!canReach(battle.board, ability.range, ability.kind, from, tile)) continue;
    }
    out.push({ x: tile.x, y: tile.y });
  }
  return out;
}

/** The tiles an ability's effect covers when aimed at `at` by a caster on `from`. */
export function abilityArea(battle, id, at, from) {
  const ability = ABILITIES[id];
  if (ability.area === 'plus') {
    return [{ x: at.x, y: at.y }, ...DIRS.map((d) => ({ x: at.x + d.x, y: at.y + d.y }))].filter((p) => inBounds(battle.board, p.x, p.y));
  }
  if (ability.area === 'burst') {
    return battle.board.tiles.filter((t) => manhattan(t, from) <= ability.radius && manhattan(t, from) > 0).map((t) => ({ x: t.x, y: t.y }));
  }
  if (ability.area === 'self') {
    return [{ x: from.x, y: from.y }, ...DIRS.map((d) => ({ x: from.x + d.x, y: from.y + d.y }))].filter((p) => inBounds(battle.board, p.x, p.y));
  }
  return [{ x: at.x, y: at.y }];
}

/** The strike options an ability passes to combat.strike / forecastAttack. */
export function strikeOptions(id, from) {
  const ability = ABILITIES[id];
  return {
    kind: ability.kind === 'support' ? 'magic' : ability.kind,
    power: ability.power ?? 0,
    label: ability.name,
    doubleIfBurning: id === 'flashpoint',
    from,
  };
}

/** Shove `target` one tile away from `from`: collisions, dunks, falls and flames. */
export function shove(battle, from, target) {
  const dx = Math.sign(target.x - from.x);
  const dy = dx !== 0 ? 0 : Math.sign(target.y - from.y);
  const here = tileAt(battle.board, target.x, target.y);
  const dest = tileAt(battle.board, target.x + dx, target.y + dy);
  const blocker = dest ? battle.unitAt(dest.x, dest.y) : null;
  if (dest && dest.terrain.water === 'deep') {
    emit(battle, { type: 'shove', unitId: target.id, from: { x: here.x, y: here.y }, to: { x: dest.x, y: dest.y }, bounce: true, splash: true });
    log(battle, `${target.name} is dunked in deep water for ${DUNK_DAMAGE}.`, 'good');
    applyDamage(battle, target, DUNK_DAMAGE, null);
    if (target.status.burning) target.status.burning = 0;
    return;
  }
  if (!dest || !dest.terrain.passable || blocker || dest.height - here.height > 1) {
    emit(battle, { type: 'shove', unitId: target.id, from: { x: here.x, y: here.y }, to: dest ? { x: dest.x, y: dest.y } : { x: target.x + dx, y: target.y + dy }, bounce: true });
    log(battle, `${target.name} slams into ${blocker ? blocker.name : 'the wall'} for ${COLLISION_DAMAGE}.`, 'good');
    applyDamage(battle, target, COLLISION_DAMAGE, null);
    if (blocker) applyDamage(battle, blocker, 2, null);
    return;
  }
  const drop = here.height - dest.height;
  target.x = dest.x;
  target.y = dest.y;
  emit(battle, { type: 'shove', unitId: target.id, from: { x: here.x, y: here.y }, to: { x: dest.x, y: dest.y }, bounce: false });
  if (drop >= 2) {
    const fall = 3 * (drop - 1);
    log(battle, `${target.name} topples off the ledge for ${fall}.`, 'good');
    applyDamage(battle, target, fall, null);
  }
  if (target.hp > 0) enterTile(battle, target);
}

/** Use ability `id` aimed at tile `at`. */
export function useAbility(battle, unit, id, at) {
  const ability = ABILITIES[id];
  unit.cooldowns[id] = ability.cooldown + 1;
  unit.acted = true;
  const target = battle.unitAt(at.x, at.y);
  const area = ability.area === 'single' ? null : abilityArea(battle, id, at, unit);
  emit(battle, { type: 'ability', unitId: unit.id, abilityId: id, at: { x: at.x, y: at.y }, area });

  switch (id) {
    case 'bash':
    case 'slam': {
      const r = strike(battle, unit, target, strikeOptions(id, unit));
      if (r.hit && target.hp > 0) shove(battle, unit, target);
      break;
    }
    case 'flare':
    case 'pin':
    case 'hex': {
      const r = strike(battle, unit, target, strikeOptions(id, unit));
      if (r.hit && target.hp > 0) {
        if (id === 'flare') target.status.marked = 2;
        if (id === 'pin') target.status.rooted = 1;
        if (id === 'hex') target.status.weakened = 2;
        const label = { flare: 'Marked', pin: 'Rooted', hex: 'Weakened' }[id];
        emit(battle, { type: 'status', unitId: target.id, text: label, color: id === 'flare' ? '#ffe066' : '#c58cff' });
      }
      break;
    }
    case 'flashpoint':
      strike(battle, unit, target, strikeOptions(id, unit));
      break;
    case 'lunge': {
      const landing = lungeLanding(battle, unit, unit, target);
      const path = [{ x: unit.x, y: unit.y }, landing];
      unit.x = landing.x;
      unit.y = landing.y;
      emit(battle, { type: 'move', unitId: unit.id, path, dash: true });
      enterTile(battle, unit);
      strike(battle, unit, target, strikeOptions(id, unit));
      break;
    }
    case 'kindle': {
      const area = abilityArea(battle, id, at, unit);
      const lit = [];
      for (const p of area) {
        const tile = tileAt(battle.board, p.x, p.y);
        if (ignite(tile, 2)) lit.push(p);
      }
      emit(battle, { type: 'ignite', tiles: lit, center: { x: at.x, y: at.y } });
      log(battle, `${unit.name} casts Kindle${lit.length ? `: ${lit.length} tiles catch fire` : ''}.`, 'fire');
      for (const p of area) {
        const victim = battle.unitAt(p.x, p.y);
        if (!victim) continue;
        const r = strike(battle, unit, victim, strikeOptions(id, unit));
        if (r.hit && victim.hp > 0 && !tileAt(battle.board, p.x, p.y).terrain.water) victim.status.burning = 2;
      }
      break;
    }
    case 'bulwark': {
      for (const p of abilityArea(battle, id, at, unit)) {
        const ally = battle.unitAt(p.x, p.y);
        if (ally && ally.team === unit.team) {
          ally.status.guarded = 1;
          emit(battle, { type: 'status', unitId: ally.id, text: 'Guarded', color: '#7cc4ff' });
        }
      }
      log(battle, `${unit.name} raises a Bulwark.`, 'status');
      break;
    }
    case 'mend':
    case 'tithe': {
      heal(battle, target, ability.heal);
      if (id === 'mend') {
        target.status.burning = 0;
        target.status.rooted = 0;
      }
      log(battle, `${unit.name} restores ${target.name} with ${ability.name}.`, unit.team === 'wardens' ? 'good' : 'bad');
      break;
    }
    case 'quicken': {
      quickenInQueue(battle, target.id);
      target.status.quickened = 1;
      emit(battle, { type: 'status', unitId: target.id, text: 'Acts next!', color: '#8af0a8' });
      log(battle, `${unit.name} quickens ${target.name}: they act next.`, 'status');
      break;
    }
    case 'toll': {
      log(battle, `${unit.name} tolls the drowned bell.`, 'bad');
      for (const p of abilityArea(battle, id, at, unit)) {
        const victim = battle.unitAt(p.x, p.y);
        if (!victim || victim.team === unit.team) continue;
        const r = strike(battle, unit, victim, strikeOptions(id, unit));
        if (r.hit && victim.hp > 0) {
          victim.status.rooted = 1;
          emit(battle, { type: 'status', unitId: victim.id, text: 'Rooted', color: '#c58cff' });
        }
      }
      break;
    }
    default:
      throw new Error(`no effect for ability ${id}`);
  }
}
