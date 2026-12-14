// Turns the rule engine's events into paced animation: walks along paths with hops between
// heights, weapon swings and projectiles, damage numbers and miss reasons, shoves, deaths and
// banners. The board shows each unit where the animation says, not where the rules already are,
// until its step has played.

import { PALETTE, TILE } from '../config.js';
import { tileAt } from '../core/board.js';
import { project } from './iso.js';
import { burst, floatText, launch, ring } from './effects.js';
import { buildOverlayMap } from './overlays.js';

export function createPlayback(battle) {
  const shownHp = new Map(battle.units.map((u) => [u.id, u.hp]));
  return { steps: [], current: null, pins: new Map(), lingering: new Map(), shownHp, banner: null, flashes: new Map() };
}

function groundHeight(battle, x, y) {
  const tile = tileAt(battle.board, Math.round(x), Math.round(y));
  return tile ? tile.height + (tile.terrain.water ? -0.25 : 0) : 0;
}

/** Queue every event the battle has produced since the last call. */
export function absorbEvents(pb, battle, sfx) {
  const events = battle.events.splice(0);
  for (const ev of events) {
    if (ev.type === 'move' && !pb.pins.has(ev.unitId)) {
      pb.pins.set(ev.unitId, { x: ev.path[0].x, y: ev.path[0].y, h: groundHeight(battle, ev.path[0].x, ev.path[0].y) });
    }
    if (ev.type === 'shove' && !pb.pins.has(ev.unitId)) {
      pb.pins.set(ev.unitId, { x: ev.from.x, y: ev.from.y, h: groundHeight(battle, ev.from.x, ev.from.y) });
    }
    if (ev.type === 'death') pb.lingering.set(ev.unitId, 1);
    pb.steps.push(makeStep(ev, battle, pb, sfx));
  }
}

export function isIdle(pb) {
  return !pb.current && pb.steps.length === 0;
}

/** Where to draw a unit: { x, y, h } in grid units, or null when it should not be drawn. */
export function displayOf(pb, battle, unit) {
  const pin = pb.pins.get(unit.id);
  if (pin) return pin;
  if (unit.hp <= 0 && !pb.lingering.has(unit.id)) return null;
  return { x: unit.x, y: unit.y, h: groundHeight(battle, unit.x, unit.y) };
}

export function unitScreen(pb, battle, layout, unit) {
  const d = displayOf(pb, battle, unit) ?? { x: unit.x, y: unit.y, h: 0 };
  return project(layout, d.x, d.y, d.h);
}

function makeStep(ev, battle, pb, sfx) {
  const unit = ev.unitId ? battle.unitById(ev.unitId) : null;
  switch (ev.type) {
    case 'round':
      return { duration: 0.75, start: () => { pb.banner = { text: `Round ${ev.round}`, sub: 'The turn order resets', age: 0, life: 0.75 }; sfx.play('round'); } };
    case 'turn':
      return {
        duration: 0.35,
        start: () => {
          const u = battle.unitById(ev.unitId);
          pb.banner = { text: `${u.name}`, sub: u.team === 'wardens' ? `${u.className} · your turn` : `${u.className} · Hollow turn`, age: 0, life: 0.6, team: u.team };
        },
      };
    case 'move': {
      const per = ev.dash ? 0.07 : 0.13;
      const path = ev.path;
      return {
        duration: per * (path.length - 1),
        start: () => sfx.play('step'),
        update: (k) => {
          const f = k * (path.length - 1);
          const i = Math.min(path.length - 2, Math.floor(f));
          const local = f - i;
          const a = path[i];
          const b = path[i + 1];
          const ha = groundHeight(battle, a.x, a.y);
          const hb = groundHeight(battle, b.x, b.y);
          const hop = Math.sin(local * Math.PI) * (Math.abs(hb - ha) > 0.5 ? 0.9 : 0.25);
          pb.pins.set(ev.unitId, { x: a.x + (b.x - a.x) * local, y: a.y + (b.y - a.y) * local, h: ha + (hb - ha) * local + hop });
        },
        finish: () => pb.pins.delete(ev.unitId),
      };
    }
    case 'attack': {
      const attacker = battle.unitById(ev.attackerId);
      const target = battle.unitById(ev.targetId);
      const ranged = ev.kind === 'ranged' || ev.kind === 'magic';
      return {
        duration: ranged ? 0.42 : 0.26,
        start: (scene) => {
          const from = unitScreen(pb, battle, scene.layout, attacker);
          const to = unitScreen(pb, battle, scene.layout, target);
          if (ranged) {
            const kind = ev.kind === 'ranged' ? 'ranged' : attacker.cls === 'cinderseer' ? 'fire' : attacker.team === 'hollow' ? 'gloom' : 'spark';
            launch(scene.fx, { x: from.x, y: from.y - 30 }, { x: to.x, y: to.y - 26 }, kind, 0.4);
            sfx.play(ev.kind === 'ranged' ? 'bow' : 'spell');
          } else {
            sfx.play('swing');
          }
        },
        update: (k) => {
          if (ranged) return;
          const lunge = Math.sin(k * Math.PI) * 0.3;
          const base = displayOf(pb, battle, attacker);
          if (!base) return;
          pb.pins.set(attacker.id, { x: attacker.x + (target.x - attacker.x) * lunge, y: attacker.y + (target.y - attacker.y) * lunge, h: groundHeight(battle, attacker.x, attacker.y) });
        },
        finish: () => { if (!ranged) pb.pins.delete(attacker.id); },
      };
    }
    case 'damage':
      return {
        duration: 0.32,
        start: (scene) => {
          const p = unitScreen(pb, battle, scene.layout, unit);
          floatText(scene.fx, p.x, p.y - 50, ev.crit ? `${ev.amount}!` : `-${ev.amount}`, ev.fire ? PALETTE.ember : ev.crit ? PALETTE.crit : '#ff6b6b', { size: ev.crit ? 26 : 21, sub: ev.crit ? 'CRITICAL' : null });
          burst(scene.fx, p.x, p.y - 28, ev.fire ? '#ff9a3d' : '#ffd6d6', ev.crit ? 18 : 10);
          pb.flashes.set(unit.id, 1);
          pb.shownHp.set(unit.id, Math.max(0, (pb.shownHp.get(unit.id) ?? unit.hp) - ev.amount));
          if (ev.crit) scene.fx.shake = 6;
          sfx.play(ev.crit ? 'crit' : 'hit');
        },
      };
    case 'miss':
      return {
        duration: 0.4,
        start: (scene) => {
          const p = unitScreen(pb, battle, scene.layout, unit);
          floatText(scene.fx, p.x, p.y - 50, 'MISS', PALETTE.miss, { sub: ev.reason, life: 1.4 });
          sfx.play('miss');
        },
      };
    case 'heal':
      return {
        duration: 0.35,
        start: (scene) => {
          const p = unitScreen(pb, battle, scene.layout, unit);
          floatText(scene.fx, p.x, p.y - 50, `+${ev.amount}`, PALETTE.heal);
          burst(scene.fx, p.x, p.y - 28, '#9ff5b8', 12, 60);
          pb.shownHp.set(unit.id, Math.min(unit.maxHp, (pb.shownHp.get(unit.id) ?? 0) + ev.amount));
          sfx.play('heal');
        },
      };
    case 'status':
      return {
        duration: 0.22,
        start: (scene) => {
          const p = unitScreen(pb, battle, scene.layout, unit);
          floatText(scene.fx, p.x, p.y - 74, ev.text, ev.color, { size: 14 });
        },
      };
    case 'shove': {
      const from = ev.from;
      const to = ev.to;
      return {
        duration: 0.24,
        start: (scene) => { sfx.play(ev.bounce ? 'thud' : 'shove'); if (ev.bounce) scene.fx.shake = 5; },
        update: (k) => {
          const travel = ev.bounce ? Math.sin(k * Math.PI) * 0.35 : k;
          const h0 = groundHeight(battle, from.x, from.y);
          const h1 = ev.bounce ? h0 : groundHeight(battle, to.x, to.y);
          pb.pins.set(ev.unitId, { x: from.x + (to.x - from.x) * travel, y: from.y + (to.y - from.y) * travel, h: h0 + (h1 - h0) * k * k });
        },
        finish: (scene) => {
          pb.pins.delete(ev.unitId);
          if (ev.splash) {
            const p = project(scene.layout, to.x, to.y, 0);
            burst(scene.fx, p.x, p.y, '#9fd8ff', 16, 80);
          }
        },
      };
    }
    case 'death':
      return {
        duration: 0.5,
        start: () => sfx.play('death'),
        update: (k) => pb.lingering.set(ev.unitId, 1 - k),
        finish: () => pb.lingering.delete(ev.unitId),
      };
    case 'ignite':
      return {
        duration: 0.3,
        start: (scene) => {
          for (const t of ev.tiles) {
            const tile = tileAt(battle.board, t.x, t.y);
            const p = project(scene.layout, t.x, t.y, tile.height);
            burst(scene.fx, p.x, p.y, '#ffb347', 8, 70);
          }
          sfx.play('fire');
        },
      };
    case 'ability':
      return {
        duration: 0.3,
        start: (scene) => {
          const p = unitScreen(pb, battle, scene.layout, unit);
          floatText(scene.fx, p.x, p.y - 84, ABILITY_CALL(ev.abilityId), unit.team === 'wardens' ? '#9fd4ff' : '#ff9fb0', { size: 15, life: 0.9 });
          if (ev.area) {
            pb.flashArea = { map: buildOverlayMap([['area', ev.area]]), age: 0, life: 2.2 };
            const c = ev.abilityId === 'kindle' ? project(scene.layout, ev.at.x, ev.at.y, groundHeight(battle, ev.at.x, ev.at.y)) : p;
            ring(scene.fx, c.x, c.y, ev.abilityId === 'kindle' ? '#ffb347' : unit.team === 'wardens' ? '#7cc4ff' : '#7affd8', ev.abilityId === 'toll' ? 170 : 90);
          }
          sfx.play('cast');
        },
      };
    default:
      return { duration: 0 };
  }
}

const CALLS = {
  bash: 'Shield Bash!', bulwark: 'Bulwark!', flare: 'Flare Arrow!', pin: 'Pinning Shot!', kindle: 'Kindle!',
  flashpoint: 'Flashpoint!', mend: 'Mend', quicken: 'Quicken!', lunge: 'Lunge!', slam: 'Mire Slam!',
  tithe: 'Dark Tithe', hex: 'Gloom Hex', toll: 'DROWNED TOLL',
};
function ABILITY_CALL(id) {
  return CALLS[id] ?? id;
}

/** Advance the animation clock; scene gives the layout and effects the steps draw into. */
export function updatePlayback(pb, dt, scene) {
  if (pb.flashArea) {
    pb.flashArea.age += dt;
    if (pb.flashArea.age > pb.flashArea.life) pb.flashArea = null;
  }
  if (pb.banner) {
    pb.banner.age += dt;
    if (pb.banner.age > pb.banner.life) pb.banner = null;
  }
  for (const [id, f] of pb.flashes) {
    const next = f - dt * 4;
    if (next <= 0) pb.flashes.delete(id);
    else pb.flashes.set(id, next);
  }
  let budget = dt * (scene.speed ?? 1);
  while (budget > 0) {
    if (!pb.current) {
      const step = pb.steps.shift();
      if (!step) return;
      pb.current = { step, age: 0 };
      step.start?.(scene);
    }
    const { step } = pb.current;
    const left = step.duration - pb.current.age;
    const use = Math.min(left, budget);
    pb.current.age += use;
    budget -= use;
    step.update?.(step.duration > 0 ? pb.current.age / step.duration : 1);
    if (pb.current.age >= step.duration) {
      step.finish?.(scene);
      pb.current = null;
    }
  }
}

/** Skip straight to the end of every queued step (used for screenshots and fast-forward). */
export function flushPlayback(pb, scene) {
  while (!isIdle(pb)) updatePlayback(pb, 10, scene);
  pb.banner = null;
  pb.flashes.clear();
}

export const TILE_SIZE = TILE;
