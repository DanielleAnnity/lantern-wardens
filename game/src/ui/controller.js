// The player's side of a battle: choosing where a Warden walks (with the path previewed), which
// action it takes, aiming it with a live forecast, undoing a move, and ending the turn; and the
// pacing of the Hollow's turns between them. It owns the overlays the board draws.

import { ABILITIES } from '../data/abilities.js';
import { manhattan, tileAt, tileKey } from '../core/board.js';
import { pathTo, reachableTiles } from '../core/pathing.js';
import { canReach, forecastAttack } from '../core/combat.js';
import { attack, endTurn, moveUnit } from '../core/battle.js';
import { abilityArea, abilityReady, abilityTargets, strikeOptions, useAbility } from '../core/abilityEffects.js';
import { executePlan, planEnemyTurn } from '../core/ai.js';
import { buildOverlayMap } from '../view/overlays.js';
import { pickTile } from '../view/iso.js';
import { actionBarLayout } from '../view/hud.js';
import { absorbEvents, isIdle } from '../view/playback.js';

const HANDLERS = { move: moveUnit, attack, useAbility };

export function createUi() {
  return {
    mode: 'busy', action: null, hover: null, menuHover: null, reach: null, targets: null,
    path: null, pathCost: 0, forecast: null, area: null, threat: null, undo: null, hint: '',
    pendingEnd: false, enemyTimer: 0, turnOf: null, overlays: null,
  };
}

function isPlayerTurn(battle) {
  const unit = battle.active;
  return Boolean(unit && unit.team === 'wardens' && !battle.outcome);
}

/** Targets of the basic attack from the unit's current tile. */
export function attackTargets(battle, unit) {
  return battle.units
    .filter((u) => u.hp > 0 && u.team !== unit.team && canReach(battle.board, unit.range, unit.attackKind, unit, u))
    .map((u) => ({ x: u.x, y: u.y }));
}

function targetsFor(battle, unit, action) {
  if (action === 'attack') return attackTargets(battle, unit);
  return abilityTargets(battle, unit, action);
}

/** The reachable tile from which a plain attack on `foe` does the most: rear and flank favoured, fire avoided. */
export function bestStrikeTile(battle, unit, foe, reach) {
  let best = null;
  for (const node of reach.values()) {
    if (!canReach(battle.board, unit.range, unit.attackKind, node, foe)) continue;
    const f = forecastAttack(battle, unit, foe, { from: node });
    const tile = tileAt(battle.board, node.x, node.y);
    const score = (f.hit / 100) * (f.low + f.high) / 2 + (f.angle === 'rear' ? 2 : f.angle === 'flank' ? 0.8 : 0) - node.cost * 0.05 - (tile.fire ? 6 : 0) + tile.terrain.cover * 0.03;
    if (!best || score > best.score) best = { score, x: node.x, y: node.y, cost: node.cost, f };
  }
  return best;
}

/** Threat of a hovered foe: every tile it could strike after moving. */
function threatOf(battle, foe) {
  const reach = reachableTiles(battle, foe, foe.move);
  const out = new Map();
  for (const node of reach.values()) {
    for (const t of battle.board.tiles) {
      const d = manhattan(node, t);
      if (d >= foe.range[0] && d <= foe.range[1] + (foe.attackKind === 'ranged' ? 1 : 0)) out.set(tileKey(t.x, t.y), t);
    }
  }
  return [...out.values()];
}

/** Drop every hover preview: path, forecast, area, threat and the overlays built from them. */
function clearPreview(ui) {
  ui.badges = null;
  ui.path = null;
  ui.forecast = null;
  ui.area = null;
  ui.threat = null;
  ui.strikeFrom = null;
  ui.overlays = null;
}

/** Put the UI in the right mode for the active Warden's turn. */
export function setupTurn(game) {
  const { battle, ui } = game;
  const unit = battle.active;
  ui.turnOf = unit.id;
  ui.action = null;
  ui.badges = null;
  ui.forecast = null;
  ui.path = null;
  ui.area = null;
  if (!unit.moved) {
    ui.mode = 'move';
    ui.reach = reachableTiles(battle, unit);
    ui.targets = null;
    ui.hint = unit.acted ? 'Move, R to turn, or Space to end the turn.' : 'Click a blue tile to move or a foe to strike, 1-3 for actions. R turns, D shows danger.';
  } else if (!unit.acted) {
    ui.reach = null;
    const targets = attackTargets(battle, unit);
    if (targets.length > 0) selectAction(game, 'attack');
    else {
      ui.mode = 'menu';
      ui.targets = null;
      ui.hint = 'Pick an action (1-3), U to undo the move, or Space to end the turn.';
    }
  } else {
    ui.pendingEnd = true;
  }
  ui.baseHint = ui.hint;
  refreshOverlays(game);
}

export function selectAction(game, id) {
  const { battle, ui, sfx } = game;
  const unit = battle.active;
  if (id === 'wait') {
    ui.pendingEnd = true;
    ui.mode = 'busy';
    clearPreview(ui);
    return;
  }
  if (unit.acted) return;
  if (id !== 'attack' && !abilityReady(unit, id)) {
    ui.hint = `${ABILITIES[id].name} is recharging.`;
    return;
  }
  sfx.play('select');
  const ability = ABILITIES[id];
  if (ability && ability.target === 'self') {
    commitAction(game, id, { x: unit.x, y: unit.y });
    return;
  }
  ui.mode = 'target';
  ui.action = id;
  ui.targets = targetsFor(battle, unit, id);
  ui.badges = targetBadges(battle, unit, id, ui.targets);
  ui.reach = null;
  ui.path = null;
  const name = id === 'attack' ? unit.attackName : ability.name;
  ui.hint = ui.targets.length
    ? `${name}: choose a target. Right-click or Esc to cancel.`
    : `${name}: nothing in range from here.${unit.moved ? '' : ' Move first.'}`;
  ui.baseHint = ui.hint;
  updateHover(game, ui.hover);
}

function cancel(game) {
  const { battle, ui } = game;
  const unit = battle.active;
  if (ui.mode === 'target') {
    if (!unit.moved) setupTurn(game);
    else {
      ui.mode = 'menu';
      ui.action = null;
      ui.targets = null;
      ui.badges = null;
      ui.forecast = null;
      ui.area = null;
      ui.hint = ui.baseHint = 'Pick an action (1-3), U to undo the move, or Space to end the turn.';
      refreshOverlays(game);
    }
  }
}

function afterAction(game) {
  const { battle, ui } = game;
  ui.danger = null;
  ui.badges = null;
  ui.mode = 'busy';
  ui.forecast = null;
  ui.area = null;
  ui.path = null;
  ui.targets = null;
  ui.reach = null;
  ui.action = null;
  absorbEvents(game.playback, battle, game.sfx);
  ui.resumeAfterPlayback = true;
  refreshOverlays(game);
}

function commitAction(game, id, at) {
  const { battle, ui } = game;
  const unit = battle.active;
  ui.undo = null;
  if (id === 'attack') {
    const target = battle.unitAt(at.x, at.y);
    attack(battle, unit, target);
  } else {
    useAbility(battle, unit, id, at);
  }
  afterAction(game);
}

function commitMove(game, tile) {
  const { battle, ui } = game;
  const unit = battle.active;
  const path = pathTo(ui.reach, tile.x, tile.y);
  if (!path || path.length < 2) return;
  ui.undo = { x: unit.x, y: unit.y, facing: unit.facing, moveLeft: unit.moveLeft, burning: unit.status.burning };
  moveUnit(battle, unit, path);
  afterAction(game);
}

function undoMove(game) {
  const { battle, ui } = game;
  const unit = battle.active;
  if (!ui.undo || unit.acted || !unit.moved) return;
  Object.assign(unit, { x: ui.undo.x, y: ui.undo.y, facing: ui.undo.facing, moveLeft: ui.undo.moveLeft, moved: false });
  unit.status.burning = ui.undo.burning;
  battle.events.length = 0;
  ui.undo = null;
  setupTurn(game);
}

/** Recompute the path, forecast and area preview for the hovered tile. */
export function updateHover(game, tile) {
  const { battle, ui } = game;
  ui.hover = tile;
  if (ui.baseHint) ui.hint = ui.baseHint;
  ui.path = null;
  ui.forecast = null;
  ui.area = null;
  ui.threat = null;
  const unit = battle.active;
  if (!tile || !unit || !isPlayerTurn(battle)) {
    refreshOverlays(game);
    return;
  }
  const other = battle.unitAt(tile.x, tile.y);
  if (ui.mode === 'move') {
    const node = ui.reach?.get(tileKey(tile.x, tile.y));
    if (node && node.cost > 0) {
      ui.path = pathTo(ui.reach, tile.x, tile.y);
      ui.pathCost = node.cost;
    }
    ui.strikeFrom = null;
    if (other && other.team !== unit.team) {
      ui.threat = threatOf(battle, other);
      if (canReach(battle.board, unit.range, unit.attackKind, unit, other) && !unit.acted) {
        ui.forecast = { f: forecastAttack(battle, unit, other), target: other, label: unit.attackName };
      } else if (!unit.acted && ui.reach) {
        // Move-and-strike: preview the best tile to hit this foe from, its path and its forecast.
        const plan = bestStrikeTile(battle, unit, other, ui.reach);
        if (plan) {
          ui.path = pathTo(ui.reach, plan.x, plan.y);
          ui.pathCost = plan.cost;
          ui.strikeFrom = { x: plan.x, y: plan.y, targetId: other.id };
          ui.forecast = { f: plan.f, target: other, label: `Move + ${unit.attackName}` };
          ui.hint = `Click to move ${plan.cost} and strike ${other.name}${plan.f.angle === 'rear' ? ' from behind' : plan.f.angle === 'flank' ? ' on the flank' : ''}.`;
        }
      }
    }
  } else if (ui.mode === 'target' && ui.targets?.some((t) => t.x === tile.x && t.y === tile.y)) {
    const id = ui.action;
    const ability = ABILITIES[id];
    if (id === 'attack') {
      ui.forecast = { f: forecastAttack(battle, unit, other), target: other, label: unit.attackName };
    } else if (ability.target === 'enemy') {
      const opts = strikeOptions(id, unit);
      ui.forecast = { f: forecastAttack(battle, unit, other, opts), target: other, label: ability.name };
    } else if (ability.target === 'tile') {
      ui.area = abilityArea(battle, id, tile, unit);
      const caught = ui.area.map((p) => battle.unitAt(p.x, p.y)).filter(Boolean);
      const first = caught.find((u) => u.team !== unit.team) ?? caught[0];
      if (first) ui.forecast = { f: forecastAttack(battle, unit, first, strikeOptions(id, unit)), target: first, label: ability.name };
      const burns = ui.area.filter((p) => tileAt(battle.board, p.x, p.y).terrain.flammable).length;
      const allies = caught.filter((u) => u.team === unit.team).length;
      ui.hint = `${ability.name}: ${caught.length - allies} foe${caught.length - allies === 1 ? '' : 's'} caught, ${burns} tile${burns === 1 ? '' : 's'} will burn${allies ? ` · WARNING: ${allies} ally caught` : ''}.`;
    } else if (ability.target === 'ally') {
      ui.hint = id === 'mend' ? `Mend ${other.name}: +${Math.min(ability.heal, other.maxHp - other.hp)} HP.` : `Quicken ${other.name}: they act right after this turn.`;
    }
  }
  refreshOverlays(game);
}

/** The hit chance over every foe a strike could land on, so targets compare at a glance. */
function targetBadges(battle, unit, id, targets) {
  const ability = ABILITIES[id];
  if (ability && ability.target !== 'enemy') return null;
  const opts = id === 'attack' ? {} : strikeOptions(id, unit);
  return targets
    .map((t) => battle.unitAt(t.x, t.y))
    .filter((u) => u && u.team !== unit.team)
    .map((u) => {
      const f = forecastAttack(battle, unit, u, opts);
      return { unitId: u.id, hit: f.hit, kills: f.kills };
    });
}

/** Turn the active Warden a quarter (1) or back (3): the side it shows the Hollow matters. */
function turnUnit(game, step) {
  const unit = game.battle.active;
  unit.facing = (unit.facing + step) % 4;
  game.sfx.play('select');
  game.ui.danger = null;
  refreshOverlays(game);
}

/** Every tile any living Hollow can strike next turn (the D key). */
export function dangerZone(battle) {
  const out = new Map();
  for (const foe of battle.units) {
    if (foe.team !== 'hollow' || foe.hp <= 0) continue;
    for (const t of threatOf(battle, foe)) out.set(tileKey(t.x, t.y), t);
  }
  return [...out.values()];
}

export function refreshOverlays(game) {
  const { ui, battle } = game;
  const regions = [];
  if (game.showDanger && !battle.outcome) {
    ui.danger = ui.danger && ui.dangerTurn === battle.stats.turns ? ui.danger : dangerZone(battle);
    ui.dangerTurn = battle.stats.turns;
    regions.push(['threat', ui.danger]);
  }
  if (ui.threat) regions.push(['threat', ui.threat]);
  if (ui.mode === 'move' && ui.reach) regions.push(['move', [...ui.reach.values()]]);
  if (ui.mode === 'target' && ui.targets) {
    const ability = ABILITIES[ui.action];
    const style = ability && ability.target === 'ally' ? 'assist' : 'attack';
    let shown = ui.targets;
    if (ability && ability.target === 'tile') {
      const unit = battle.active;
      shown = battle.board.tiles.filter((t) => canReach(battle.board, ability.range, ability.kind, unit, t));
    }
    regions.push([style, shown]);
  }
  if (ui.area) regions.push(['area', ui.area]);
  ui.overlays = buildOverlayMap(regions);
}

function clickTile(game, tile) {
  const { battle, ui } = game;
  const unit = battle.active;
  if (!tile) return;
  if (ui.mode === 'move') {
    const other = battle.unitAt(tile.x, tile.y);
    if (other && other.team !== unit.team && !unit.acted && canReach(battle.board, unit.range, unit.attackKind, unit, other)) {
      commitAction(game, 'attack', tile);
      return;
    }
    if (other && ui.strikeFrom && ui.strikeFrom.targetId === other.id) {
      const path = pathTo(ui.reach, ui.strikeFrom.x, ui.strikeFrom.y);
      ui.undo = null;
      moveUnit(battle, unit, path);
      if (other.hp > 0 && unit.hp > 0 && !battle.outcome) attack(battle, unit, other);
      afterAction(game);
      return;
    }
    if (ui.reach?.has(tileKey(tile.x, tile.y)) && !(tile.x === unit.x && tile.y === unit.y)) commitMove(game, tile);
  } else if (ui.mode === 'target') {
    if (ui.targets?.some((t) => t.x === tile.x && t.y === tile.y)) commitAction(game, ui.action, tile);
    else cancel(game);
  }
}

/** Handle this frame's clicks and keys during a battle. Returns true when it used one. */
export function handleBattleInput(game, input) {
  const { battle, ui } = game;
  const playerTurn = isPlayerTurn(battle) && isIdle(game.playback) && ui.mode !== 'busy';
  const mouse = input.state.mouse;
  if (input.mouseMoved() && playerTurn) {
    const items = actionBarLayout(battle.active);
    const over = items.find((i) => mouse.x >= i.x && mouse.x <= i.x + i.w && mouse.y >= i.y && mouse.y <= i.y + i.h);
    ui.menuHover = over ? over.id : null;
    const tile = over ? null : pickTile(game.layout, game.order, mouse.x, mouse.y);
    if ((tile?.x ?? -1) !== (ui.hover?.x ?? -1) || (tile?.y ?? -1) !== (ui.hover?.y ?? -1)) updateHover(game, tile);
  }
  for (const click of input.drainClicks()) {
    game.sfx.unlock();
    if (!playerTurn) continue;
    if (click.button === 2) {
      cancel(game);
      continue;
    }
    const items = actionBarLayout(battle.active);
    const button = items.find((i) => click.x >= i.x && click.x <= i.x + i.w && click.y >= i.y && click.y <= i.y + i.h);
    if (button) selectAction(game, button.id);
    else clickTile(game, pickTile(game.layout, game.order, click.x, click.y));
  }
  for (const key of input.drainKeys()) {
    game.sfx.unlock();
    if (key === 'h' || key === '?') {
      game.showHelp = !game.showHelp;
      continue;
    }
    if (key === 'm') {
      game.sfx.toggle();
      continue;
    }
    if (key === 'f') {
      game.speed = game.speed > 1 ? 1 : 2.5;
      continue;
    }
    if (key === 'd') {
      game.showDanger = !game.showDanger;
      ui.danger = null;
      refreshOverlays(game);
      continue;
    }
    if (game.showHelp && key === 'Escape') {
      game.showHelp = false;
      continue;
    }
    if (!playerTurn) continue;
    const unit = battle.active;
    const items = actionBarLayout(unit);
    const hot = items.find((i) => i.key.toLowerCase() === key || (i.key === 'Space' && key === ' '));
    if (hot) selectAction(game, hot.id);
    else if (key === 'Escape') cancel(game);
    else if (key === 'u') undoMove(game);
    else if (key === 'r' || key === 'e' || key === 'q') turnUnit(game, key === 'q' ? 3 : 1);
    else if (key === 'Enter') clickTile(game, ui.hover);
    else if (key === 'Tab') {
      const list = ui.targets ?? attackTargets(battle, unit);
      if (list.length) {
        const idx = list.findIndex((t) => t.x === ui.hover?.x && t.y === ui.hover?.y);
        const next = list[(idx + 1) % list.length];
        updateHover(game, tileAt(battle.board, next.x, next.y));
      }
    } else if (key.startsWith('Arrow')) {
      const base = ui.hover ?? unit;
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[key];
      const next = tileAt(battle.board, base.x + d[0], base.y + d[1]);
      if (next) updateHover(game, next);
    }
  }
}

/** Per frame: end turns once their animation is done, start the next one, run the Hollow. */
export function updateBattleFlow(game, dt) {
  const { battle, ui } = game;
  if (!isIdle(game.playback)) return;
  if (battle.outcome) return;
  if (ui.pendingEnd) {
    ui.pendingEnd = false;
    ui.undo = null;
    clearPreview(ui);
    endTurn(battle);
    absorbEvents(game.playback, battle, game.sfx);
    ui.turnOf = null;
    ui.mode = 'busy';
    return;
  }
  const unit = battle.active;
  if (!unit) return;
  if (unit.team === 'hollow') {
    ui.mode = 'busy';
    ui.overlays = null;
    ui.enemyTimer += dt;
    if (ui.enemyTimer < 0.25 / game.speed) return;
    ui.enemyTimer = 0;
    const plan = planEnemyTurn(battle, unit);
    executePlan(battle, unit, plan, HANDLERS);
    absorbEvents(game.playback, battle, game.sfx);
    ui.pendingEnd = !battle.outcome;
    return;
  }
  if (ui.turnOf !== unit.id || ui.resumeAfterPlayback) {
    ui.resumeAfterPlayback = false;
    setupTurn(game);
    updateHover(game, ui.hover);
  }
}
