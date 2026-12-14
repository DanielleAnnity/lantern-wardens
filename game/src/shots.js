// The screenshot scenes behind ?shot=<name>. Each one plays a real battle forward with the game's
// own rules (the Hollow AI commanding both sides from a fixed seed), then sets the UI the way a
// player would see it: a move with its forecast, a Kindle being aimed, the Bellwraith's turn in
// motion, a won map. The same seed always gives the same frame.

import { createSession, drawSession, sceneOf } from './session.js';
import { attack, endTurn, moveUnit } from './core/battle.js';
import { useAbility } from './core/abilityEffects.js';
import { executePlan, planEnemyTurn } from './core/ai.js';
import { manhattan, tileAt } from './core/board.js';
import { canReach } from './core/combat.js';
import { absorbEvents, flushPlayback, updatePlayback } from './view/playback.js';
import { updateEffects } from './view/effects.js';
import { attackTargets, bestStrikeTile, selectAction, setupTurn, updateHover } from './ui/controller.js';
import { abilityArea, abilityTargets } from './core/abilityEffects.js';
import { drawMissionSelect, drawTitle } from './view/screens.js';

const SILENT = { play() {}, unlock() {}, toggle() {}, muted: true };
const HANDLERS = { move: moveUnit, attack, useAbility };

function playTurn(game) {
  const { battle } = game;
  const unit = battle.active;
  executePlan(battle, unit, planEnemyTurn(battle, unit), HANDLERS);
  if (!battle.outcome) endTurn(battle);
  absorbEvents(game.playback, battle, SILENT);
  flushPlayback(game.playback, sceneOf(game));
}

/** Let the AI fight both sides until `done(battle)` or the battle ends. */
function playUntil(game, done, limit = 400) {
  for (let i = 0; i < limit && !game.battle.outcome && !done(game.battle); i += 1) playTurn(game);
  game.fx.texts.length = 0;
  game.fx.particles.length = 0;
  game.fx.projectiles.length = 0;
}

function settle(game) {
  flushPlayback(game.playback, sceneOf(game));
  game.fx.shake = 0;
  game.time = 2.4;
}

function sceneBattle() {
  const game = createSession(0, 3, SILENT);
  playUntil(game, (b) => b.round >= 2 && b.active?.cls === 'mothblade');
  settle(game);
  setupTurn(game);
  const unit = game.battle.active;
  const foes = game.battle.units.filter((u) => u.team === 'hollow' && u.hp > 0);
  // Hover the foe the Mothblade can reach to hit hardest, ideally from behind.
  let pick = null;
  for (const foe of foes) {
    if (canReach(game.battle.board, unit.range, unit.attackKind, unit, foe)) continue;
    const plan = bestStrikeTile(game.battle, unit, foe, game.ui.reach);
    if (!plan) continue;
    const score = plan.score + (plan.f.angle === 'rear' ? 5 : plan.f.angle === 'flank' ? 2 : 0) + plan.f.hitMods.length;
    if (!pick || score > pick.score) pick = { score, foe };
  }
  const target = pick ? pick.foe : foes.sort((a, b) => manhattan(a, unit) - manhattan(b, unit))[0];
  updateHover(game, tileAt(game.battle.board, target.x, target.y));
  return game;
}

/** The Reedbow with her bow drawn: every foe in range wears its hit chance. */
function sceneAim() {
  for (let seed = 1; seed < 40; seed += 1) {
    const game = createSession(0, seed, SILENT);
    playUntil(game, (b) => b.round >= 2 && b.active?.cls === 'reedbow' && attackTargets(b, b.active).filter((t) => b.unitAt(t.x, t.y)?.team === 'hollow').length >= 2, 120);
    if (game.battle.active?.cls !== 'reedbow') continue;
    settle(game);
    setupTurn(game);
    selectAction(game, 'attack');
    return game;
  }
  return sceneBattle();
}

/** The Kindle aimed at the most Hollow from the Cinderseer's tile, or null. */
function bestKindle(battle, unit) {
  let best = null;
  for (const at of abilityTargets(battle, unit, 'kindle')) {
    const area = abilityArea(battle, 'kindle', at, unit);
    const caught = area.map((p) => battle.unitAt(p.x, p.y)).filter(Boolean);
    const foes = caught.filter((u) => u.team === 'hollow').length;
    const allies = caught.length - foes;
    const burn = area.filter((p) => tileAt(battle.board, p.x, p.y).terrain.flammable).length;
    const score = foes * 10 + burn - allies * 30;
    if (!best || score > best.score) best = { score, at, foes };
  }
  return best;
}

function sceneFire() {
  // The first seed whose Cinderseer gets two Hollow in one Kindle on the terraces.
  for (let seed = 11; seed < 60; seed += 1) {
    const game = createSession(1, seed, SILENT);
    playUntil(game, (b) => b.round >= 2 && b.active?.cls === 'cinderseer' && (bestKindle(b, b.active)?.foes ?? 0) >= 2, 120);
    const unit = game.battle.active;
    if (!unit || unit.cls !== 'cinderseer') continue;
    settle(game);
    const plan = bestKindle(game.battle, unit);
    if (!plan || plan.foes < 2) continue;
    useAbility(game.battle, unit, 'kindle', plan.at);
    absorbEvents(game.playback, game.battle, SILENT);
    for (let i = 0; i < 200; i += 1) {
      updatePlayback(game.playback, 1 / 30, sceneOf(game));
      updateEffects(game.fx, 1 / 30);
      if (game.fx.texts.some((t) => t.age > 0.25 && /\d|MISS/.test(t.text))) break;
    }
    game.fx.shake = 0;
    game.time = 2.8;
    return game;
  }
  return sceneBattle();
}

function sceneBoss() {
  const game = createSession(2, 4, SILENT);
  // Wait for the Bellwraith to choose its Drowned Toll (or, failing that, any Hollow turn in round 3).
  playUntil(game, (b) => b.active?.boss && planEnemyTurn(b, b.active).action?.id === 'toll', 120);
  if (game.battle.outcome || !game.battle.active?.boss) {
    return sceneBossFallback();
  }
  settle(game);
  const { battle } = game;
  const unit = battle.active;
  executePlan(battle, unit, planEnemyTurn(battle, unit), HANDLERS);
  absorbEvents(game.playback, battle, SILENT);
  // Run the animation until the first blow lands and its number is in the air.
  for (let i = 0; i < 200; i += 1) {
    updatePlayback(game.playback, 1 / 30, sceneOf(game));
    updateEffects(game.fx, 1 / 30);
    if (game.fx.texts.some((t) => t.age > 0.25 && /\d|MISS/.test(t.text))) break;
  }
  game.fx.shake = 0;
  game.time = 3.1;
  return game;
}

function sceneBossFallback() {
  const game = createSession(2, 4, SILENT);
  playUntil(game, (b) => b.round >= 3 && b.active?.team === 'hollow' && b.active.cls !== 'spitter');
  return game;
}

function sceneVictory() {
  // Of a few seeds, the cleanest win of the Reedgate Crossing.
  let best = null;
  for (let seed = 1; seed <= 12; seed += 1) {
    const game = createSession(0, seed, SILENT);
    playUntil(game, () => false, 900);
    if (game.battle.outcome !== 'victory') continue;
    const alive = game.battle.units.filter((u) => u.team === 'wardens' && u.hp > 0).length;
    const score = alive * 100 - game.battle.round;
    if (!best || score > best.score) best = { score, game };
  }
  const game = best.game;
  settle(game);
  game.resultShown = true;
  return game;
}

/** The battle session behind a battle scene (battle, fire, boss or victory). */
export function stageGame(name) {
  return ({ battle: sceneBattle, aim: sceneAim, fire: sceneFire, boss: sceneBoss, victory: sceneVictory }[name] ?? sceneBattle)();
}

/** Stage the named scene; returns { draw(ctx) }. */
export function stageShot(name) {
  if (name === 'title' || name === 'missions') {
    const backdrop = createSession(0, 7, SILENT);
    backdrop.time = 1.3;
    const drawBackdrop = (ctx) => () => drawSession(ctx, backdrop, { boardOnly: true });
    return {
      draw(ctx) {
        if (name === 'title') drawTitle(ctx, 1.3, 'campaign', drawBackdrop(ctx));
        else drawMissionSelect(ctx, 1.3, { cleared: 1 }, 1, drawBackdrop(ctx));
      },
    };
  }
  const game = stageGame(name);
  return { draw: (ctx) => drawSession(ctx, game) };
}
