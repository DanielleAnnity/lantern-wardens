// A battle session: one mission's battle with its board layout, animation playback, effects and
// UI state, and the drawing of the whole battle screen (board, HUD and overlays) from it.

import { MISSIONS } from './data/missions.js';
import { createBattle } from './core/battle.js';
import { layoutBoard, drawOrder } from './view/iso.js';
import { createPlayback } from './view/playback.js';
import { createEffects } from './view/effects.js';
import { createUi } from './ui/controller.js';
import { drawBoard } from './view/boardView.js';
import { unitScreen } from './view/playback.js';
import {
  drawTargetBadge, drawActionBar, drawBanner, drawForecast, drawLog, drawObjective, drawTerrainInfo, drawTurnOrder, drawUnitCard,
} from './view/hud.js';
import { drawHelp, drawResult } from './view/screens.js';

export function createSession(missionIndex, seed, sfx) {
  const mission = MISSIONS[missionIndex];
  const battle = createBattle(mission, seed);
  battle.events.length = 0;
  return {
    missionIndex,
    battle,
    layout: layoutBoard(battle.board),
    order: drawOrder(battle.board),
    playback: createPlayback(battle),
    fx: createEffects(),
    ui: createUi(),
    sfx,
    time: 0,
    speed: 1,
    showHelp: false,
    resultDelay: 0,
    resultHover: null,
  };
}

export function sceneOf(game) {
  return {
    battle: game.battle,
    layout: game.layout,
    order: game.order,
    overlays: game.ui.overlays ?? game.playback.flashArea?.map ?? null,
    hover: game.ui.hover,
    path: game.ui.path,
    pathCost: game.ui.pathCost,
    playback: game.playback,
    fx: game.fx,
    time: game.time,
    activeId: game.battle.activeId,
    speed: game.speed,
  };
}

/** The whole battle screen. */
export function drawSession(ctx, game, opts = {}) {
  const { battle, ui, time } = game;
  drawBoard(ctx, sceneOf(game));
  if (opts.boardOnly) return;
  if (ui.badges && ui.mode === 'target') {
    for (const b of ui.badges) {
      const unit = battle.unitById(b.unitId);
      const p = unitScreen(game.playback, battle, game.layout, unit);
      drawTargetBadge(ctx, p.x, p.y - (unit.boss ? 112 : 90), b.hit, b.kills);
    }
  }
  if (!battle.outcome) drawTurnOrder(ctx, battle, time);
  drawObjective(ctx, battle);
  const active = battle.active;
  if (active) {
    drawUnitCard(ctx, active, 12, 598, time, {
      hpShown: game.playback.shownHp.get(active.id),
      showMoveLeft: active.team === 'wardens',
      preview: ui.forecast && ui.forecast.target === active ? ui.forecast.f.high : 0,
    });
  }
  if (active && active.team === 'wardens' && ui.mode !== 'busy' && !battle.outcome) drawActionBar(ctx, active, ui);
  if (ui.forecast) {
    drawForecast(ctx, ui.forecast.f, active, ui.forecast.target, ui.forecast.label, time);
  } else if (ui.hover) {
    const other = battle.unitAt(ui.hover.x, ui.hover.y);
    if (other && other !== active) drawUnitCard(ctx, other, 968, 92, time, { hpShown: game.playback.shownHp.get(other.id) });
    else drawTerrainInfo(ctx, battle, ui.hover);
  }
  drawLog(ctx, battle);
  drawBanner(ctx, game.playback.banner);
  if (game.showHelp) drawHelp(ctx);
  if (game.resultShown) drawResult(ctx, battle, game.resultHover, game.missionIndex < MISSIONS.length - 1);
}
