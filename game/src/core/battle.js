// One battle's state and the rules that move it: units, the round queue, moving, attacking,
// damage, statuses at the start and end of turns, fire, and the outcome that ends the map.
// Every change is also pushed to battle.events for the view to animate and battle.log to read.

import { CLASSES, HERO_NAMES } from '../data/unitClasses.js';
import { createBoard, facingToward, tileAt, tickFires } from './board.js';
import { createRandom } from './random.js';
import { forecastAttack, rollAttack } from './combat.js';
import { roundOrder } from './turnOrder.js';

export const BURN_DAMAGE = 3;

function createUnit(id, spec, team) {
  const cls = CLASSES[spec.cls];
  return {
    id,
    cls: cls.id,
    art: cls.art,
    name: team === 'wardens' ? HERO_NAMES[cls.id] : cls.name,
    className: cls.name,
    role: cls.role,
    team,
    boss: Boolean(cls.boss),
    x: spec.x,
    y: spec.y,
    facing: spec.facing ?? 1,
    hp: cls.hp,
    maxHp: cls.hp,
    move: cls.move,
    moveLeft: cls.move,
    jump: cls.jump,
    atk: cls.atk,
    def: cls.def,
    spd: cls.spd,
    range: cls.range,
    attackKind: cls.attackKind,
    attackName: cls.attackName,
    abilities: cls.abilities.slice(),
    backstab: cls.backstab ?? null,
    passive: cls.passive ?? null,
    cooldowns: {},
    status: { burning: 0, rooted: 0, marked: 0, guarded: 0, weakened: 0, quickened: 0 },
    moved: false,
    acted: false,
  };
}

const PLAYER_CLASSES = new Set(['warden', 'reedbow', 'cinderseer', 'lampwright', 'mothblade']);

export function createBattle(mission, seed) {
  const battle = {
    mission,
    board: createBoard(mission),
    rng: createRandom(seed),
    units: [],
    round: 0,
    queue: [],
    activeId: null,
    outcome: null,
    events: [],
    log: [],
    stats: { dealt: 0, taken: 0, kills: 0, lost: 0, turns: 0 },
    unitAt(x, y) {
      return this.units.find((u) => u.hp > 0 && u.x === x && u.y === y) ?? null;
    },
    unitById(id) {
      return this.units.find((u) => u.id === id) ?? null;
    },
    get active() {
      return this.unitById(this.activeId);
    },
  };
  mission.units.forEach((spec, i) => {
    battle.units.push(createUnit(i + 1, spec, PLAYER_CLASSES.has(spec.cls) ? 'wardens' : 'hollow'));
  });
  startRound(battle);
  beginTurn(battle);
  return battle;
}

export function emit(battle, event) {
  battle.events.push(event);
}

export function log(battle, text, tone = 'plain') {
  battle.log.push({ text, tone, round: battle.round });
  if (battle.log.length > 60) battle.log.shift();
}

function startRound(battle) {
  battle.round += 1;
  battle.queue = roundOrder(battle.units);
  emit(battle, { type: 'round', round: battle.round });
}

function endRound(battle) {
  const burnt = tickFires(battle.board);
  if (burnt.length > 0) emit(battle, { type: 'burnout', tiles: burnt.map((t) => ({ x: t.x, y: t.y })) });
}

/** Start the turn of whoever is at the head of the queue, applying start-of-turn effects. */
export function beginTurn(battle) {
  if (battle.outcome) return;
  for (;;) {
    while (battle.queue.length > 0 && !(battle.unitById(battle.queue[0])?.hp > 0)) battle.queue.shift();
    if (battle.queue.length === 0) {
      endRound(battle);
      startRound(battle);
      continue;
    }
    const unit = battle.unitById(battle.queue[0]);
    battle.activeId = unit.id;
    battle.stats.turns += 1;
    unit.moved = false;
    unit.acted = false;
    unit.status.guarded = 0;
    unit.moveLeft = unit.move + (unit.status.quickened ? 1 : 0);
    unit.status.quickened = 0;
    emit(battle, { type: 'turn', unitId: unit.id });
    const tile = tileAt(battle.board, unit.x, unit.y);
    if (tile.fire > 0 && !unit.status.burning) unit.status.burning = 2;
    if (unit.status.burning > 0) {
      unit.status.burning -= 1;
      log(battle, `${unit.name} burns for ${BURN_DAMAGE}.`, 'fire');
      applyDamage(battle, unit, BURN_DAMAGE, null, { fire: true });
      if (unit.hp <= 0 || battle.outcome) {
        if (battle.outcome) return;
        battle.queue.shift();
        continue;
      }
    }
    if (unit.status.rooted > 0) {
      unit.status.rooted -= 1;
      unit.moveLeft = 0;
      unit.moved = true;
      log(battle, `${unit.name} is rooted and cannot move.`, 'status');
    }
    return;
  }
}

/** Finish the active unit's turn and start the next one. */
export function endTurn(battle) {
  const unit = battle.active;
  if (unit) {
    for (const key of Object.keys(unit.cooldowns)) unit.cooldowns[key] = Math.max(0, unit.cooldowns[key] - 1);
    if (unit.status.weakened > 0) unit.status.weakened -= 1;
    if (unit.status.marked > 0) unit.status.marked -= 1;
  }
  battle.queue.shift();
  battle.activeId = null;
  checkOutcome(battle);
  beginTurn(battle);
}

/** Walk a unit along a path (tiles from its own tile on). */
export function moveUnit(battle, unit, path) {
  if (path.length < 2) return;
  const last = path[path.length - 1];
  const prev = path[path.length - 2];
  let cost = 0;
  for (let i = 1; i < path.length; i += 1) cost += tileAt(battle.board, path[i].x, path[i].y).terrain.cost;
  unit.x = last.x;
  unit.y = last.y;
  unit.facing = facingToward(prev, last);
  unit.moveLeft = Math.max(0, unit.moveLeft - cost);
  unit.moved = true;
  emit(battle, { type: 'move', unitId: unit.id, path: path.map((p) => ({ x: p.x, y: p.y })) });
  enterTile(battle, unit);
}

/** What a tile does to a unit that ends up on it: flames set it burning, water puts it out. */
export function enterTile(battle, unit) {
  const tile = tileAt(battle.board, unit.x, unit.y);
  if (tile.terrain.water && unit.status.burning) {
    unit.status.burning = 0;
    log(battle, `${unit.name} wades in and douses the flames.`, 'status');
  } else if (tile.fire > 0 && !unit.status.burning) {
    unit.status.burning = 2;
    emit(battle, { type: 'status', unitId: unit.id, text: 'Burning', color: '#ff8a3d' });
    log(battle, `${unit.name} catches fire in the blaze.`, 'fire');
  }
}

export function applyDamage(battle, unit, amount, source, info = {}) {
  if (unit.hp <= 0) return;
  unit.hp = Math.max(0, unit.hp - amount);
  emit(battle, { type: 'damage', unitId: unit.id, amount, crit: Boolean(info.crit), fire: Boolean(info.fire) });
  if (unit.team === 'hollow') battle.stats.dealt += amount;
  else battle.stats.taken += amount;
  if (unit.hp === 0) {
    emit(battle, { type: 'death', unitId: unit.id });
    log(battle, `${unit.name} falls${source ? ` to ${source.name}` : ''}.`, unit.team === 'hollow' ? 'good' : 'bad');
    if (unit.team === 'hollow') battle.stats.kills += 1;
    else battle.stats.lost += 1;
    const queued = battle.queue.indexOf(unit.id);
    if (queued > 0) battle.queue.splice(queued, 1);
    checkOutcome(battle);
  }
}

export function heal(battle, unit, amount) {
  const before = unit.hp;
  unit.hp = Math.min(unit.maxHp, unit.hp + amount);
  emit(battle, { type: 'heal', unitId: unit.id, amount: unit.hp - before });
}

/**
 * One strike of `attacker` on `target`: forecast, roll, damage, facing. `opts` carries the
 * ability's power and kind; returns the roll so abilities can add their riders on a hit.
 */
export function strike(battle, attacker, target, opts = {}) {
  const forecast = forecastAttack(battle, attacker, target, opts);
  const result = rollAttack(battle.rng, forecast);
  attacker.facing = facingToward(attacker, target);
  const kind = opts.kind ?? attacker.attackKind;
  emit(battle, { type: 'attack', attackerId: attacker.id, targetId: target.id, kind, hit: result.hit, label: opts.label ?? attacker.attackName });
  if (!result.hit) {
    emit(battle, { type: 'miss', unitId: target.id, reason: result.reason });
    log(battle, `${attacker.name}'s ${opts.label ?? attacker.attackName} misses ${target.name}: ${result.reason}.`, 'miss');
    return result;
  }
  const how = result.crit ? 'CRITS' : 'hits';
  const where = forecast.angle === 'rear' ? ' from behind' : forecast.angle === 'flank' ? ' on the flank' : '';
  log(battle, `${attacker.name} ${how} ${target.name}${where} for ${result.damage}.`, attacker.team === 'wardens' ? 'good' : 'bad');
  applyDamage(battle, target, result.damage, attacker, { crit: result.crit });
  return result;
}

/** A plain attack with the unit's weapon. */
export function attack(battle, attacker, target) {
  strike(battle, attacker, target);
  attacker.acted = true;
}

export function checkOutcome(battle) {
  if (battle.outcome) return battle.outcome;
  const wardens = battle.units.filter((u) => u.team === 'wardens' && u.hp > 0);
  const hollow = battle.units.filter((u) => u.team === 'hollow' && u.hp > 0);
  const boss = battle.units.find((u) => u.boss);
  if (wardens.length === 0) battle.outcome = 'defeat';
  else if (hollow.length === 0 || (battle.mission.objective === 'boss' && boss && boss.hp <= 0)) battle.outcome = 'victory';
  if (battle.outcome) {
    emit(battle, { type: 'outcome', outcome: battle.outcome });
    log(battle, battle.outcome === 'victory' ? 'The field is yours.' : 'The lanterns gutter out.', battle.outcome === 'victory' ? 'good' : 'bad');
  }
  return battle.outcome;
}
