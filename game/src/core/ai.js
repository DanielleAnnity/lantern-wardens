// The Hollow's tactics: for every tile an enemy can reach and every strike or ability it could
// make from there, score the expected harm (kills first, the wounded next, shoves and hexes as
// riders) plus the tile itself (cover, height, staying out of fire, archers keeping distance).
// With nothing in reach it advances on the nearest Warden by walking distance.

import { ABILITIES } from '../data/abilities.js';
import { manhattan, tileAt, tileKey } from './board.js';
import { distanceField, pathTo, reachableTiles } from './pathing.js';
import { canReach, forecastAttack } from './combat.js';
import { abilityArea, abilityReady, abilityTargets, strikeOptions } from './abilityEffects.js';

function expectedHarm(battle, unit, target, opts) {
  const f = forecastAttack(battle, unit, target, opts);
  const avg = (f.low + f.high) / 2;
  let score = (f.hit / 100) * avg;
  if (f.low >= target.hp) score += 14 * (f.hit / 100);
  score += (1 - target.hp / target.maxHp) * 3;
  if (target.cls === 'lampwright' || target.cls === 'cinderseer') score += 1.5;
  return score;
}

function tileScore(battle, unit, x, y, wardens) {
  const tile = tileAt(battle.board, x, y);
  let score = 0;
  if (tile.terrain.cover) score += 1.5;
  score += tile.height * 0.4;
  if (tile.fire > 0) score -= 8;
  if (tile.terrain.water === 'shallow') score -= 1;
  if (unit.range[0] > 1) {
    for (const w of wardens) if (manhattan(w, tile) <= 1) score -= 3;
  }
  return score;
}

function optionsFrom(battle, unit, from, wardens, hollow) {
  const options = [];
  for (const w of wardens) {
    if (canReach(battle.board, unit.range, unit.attackKind, from, w)) {
      options.push({ action: { type: 'attack', targetId: w.id }, score: expectedHarm(battle, unit, w, { from }) });
    }
  }
  for (const id of unit.abilities) {
    if (!abilityReady(unit, id)) continue;
    const ability = ABILITIES[id];
    if (ability.target === 'enemy') {
      for (const at of abilityTargets(battle, unit, id, from)) {
        const target = battle.unitAt(at.x, at.y);
        let score = expectedHarm(battle, unit, target, strikeOptions(id, from));
        if (id === 'slam') score += 3;
        if (id === 'hex') score += target.atk >= 7 ? 3 : 1.5;
        options.push({ action: { type: 'ability', id, at }, score });
      }
    } else if (ability.target === 'ally') {
      for (const at of abilityTargets(battle, unit, id, from)) {
        const ally = at.x === from.x && at.y === from.y ? unit : battle.unitAt(at.x, at.y);
        const missing = ally.maxHp - ally.hp;
        if (missing < 6) continue;
        options.push({ action: { type: 'ability', id, at }, score: Math.min(ability.heal, missing) * 1.1 + (ally.boss ? 4 : 0) });
      }
    } else if (ability.target === 'self') {
      let score = 0;
      let victims = 0;
      for (const p of abilityArea(battle, id, from, from)) {
        const w = wardens.find((u) => u.x === p.x && u.y === p.y);
        if (w) {
          victims += 1;
          score += expectedHarm(battle, unit, w, strikeOptions(id, from)) + 2;
        }
      }
      if (victims >= 2 || (victims === 1 && hollow.length <= 2)) options.push({ action: { type: 'ability', id, at: { x: from.x, y: from.y } }, score });
    }
  }
  return options;
}

/** Decide one enemy's turn: { path, action } where path may be null and action may be null. */
export function planEnemyTurn(battle, unit) {
  const wardens = battle.units.filter((u) => u.team !== unit.team && u.hp > 0);
  const hollow = battle.units.filter((u) => u.team === unit.team && u.hp > 0);
  const reach = reachableTiles(battle, unit, unit.moved ? 0 : unit.moveLeft);
  let best = null;
  for (const node of reach.values()) {
    const from = { x: node.x, y: node.y };
    const base = tileScore(battle, unit, node.x, node.y, wardens) - node.cost * 0.05;
    for (const option of optionsFrom(battle, unit, from, wardens, hollow)) {
      const total = option.score + base;
      if (!best || total > best.score) best = { score: total, to: from, action: option.action };
    }
  }
  if (best && best.score > 0.5) {
    return { path: pathTo(reach, best.to.x, best.to.y), action: best.action };
  }
  // Nothing worth hitting: close in on the nearest Warden, preferring cover and height.
  const field = distanceField(battle, wardens, unit.jump);
  let move = null;
  for (const node of reach.values()) {
    const d = field.get(tileKey(node.x, node.y)) ?? 999;
    const keep = unit.range[0] > 1 ? Math.abs(d - unit.range[1]) : d;
    const score = -keep + tileScore(battle, unit, node.x, node.y, wardens) * 0.3;
    if (!move || score > move.score) move = { score, x: node.x, y: node.y };
  }
  const path = move ? pathTo(reach, move.x, move.y) : null;
  return { path: path && path.length > 1 ? path : null, action: null };
}

/** Carry out a planned turn on the battle: walk, then strike or use the ability, then end the turn. */
export function executePlan(battle, unit, plan, handlers) {
  if (plan.path && plan.path.length > 1) handlers.move(battle, unit, plan.path);
  if (!battle.outcome && unit.hp > 0 && plan.action) {
    const action = plan.action;
    if (action.type === 'attack') {
      const target = battle.unitById(action.targetId);
      if (target && target.hp > 0) handlers.attack(battle, unit, target);
    } else if (action.type === 'ability') {
      handlers.useAbility(battle, unit, action.id, action.at);
    }
  }
}
