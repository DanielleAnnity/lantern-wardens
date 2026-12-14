// Boot and the one loop. The app moves between the title, the campaign and a battle; a battle's
// input, turn flow, animation and effects advance every frame and the screen is redrawn.
// ?shot=<scene> stages a screenshot scene (see shots.js) instead and sets window.__shotReady.

import { VIEW, STORAGE_KEY } from './config.js';
import { MISSIONS } from './data/missions.js';
import { createInput } from './ui/input.js';
import { createSfx } from './audio/sfx.js';
import { handleBattleInput, updateBattleFlow } from './ui/controller.js';
import { absorbEvents, isIdle, updatePlayback } from './view/playback.js';
import { updateEffects } from './view/effects.js';
import { createSession, drawSession, sceneOf } from './session.js';
import { drawMissionSelect, drawTitle, missionCards, resultButtons, titleButtons, drawHelp } from './view/screens.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fit() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', fit);
fit();

function beginFrame() {
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07080c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW.width * scale) / 2, (canvas.height - VIEW.height * scale) / 2);
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();
}

function loadProgress() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    return { cleared: Math.min(MISSIONS.length, Number(raw.cleared) || 0) };
  } catch {
    return { cleared: 0 };
  }
}

function saveProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage may be off: progress then lasts this visit only.
  }
}

function within(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function runShot(name) {
  const staged = stageShot(name);
  let painted = 0;
  function paint() {
    beginFrame();
    staged.draw(ctx);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runApp() {
  const input = createInput(canvas);
  const sfx = createSfx();
  const progress = loadProgress();
  const app = { screen: 'title', hover: null, help: false, game: null, backdrop: createSession(0, 7, sfx) };
  let last = performance.now();

  function startMission(index) {
    app.game = createSession(index, Math.floor(Math.random() * 1e9), sfx);
    app.game.battle.events.length = 0;
    app.screen = 'battle';
    // replay the opening round banner and first turn
    app.game.battle.events.push({ type: 'round', round: 1 }, { type: 'turn', unitId: app.game.battle.activeId });
    absorbEvents(app.game.playback, app.game.battle, sfx);
    status.textContent = `${MISSIONS[index].name}: ${MISSIONS[index].objectiveText}.`;
  }

  function menuInput() {
    const mouse = input.state.mouse;
    input.mouseMoved();
    if (app.screen === 'title') {
      app.hover = titleButtons().find((b) => within(mouse, b))?.id ?? null;
    } else {
      const card = missionCards().find((c) => within(mouse, c));
      app.hover = card ? card.id : null;
    }
    for (const click of input.drainClicks()) {
      sfx.unlock();
      if (app.help) {
        app.help = false;
        continue;
      }
      if (app.screen === 'title') {
        const b = titleButtons().find((r) => within(click, r));
        if (b?.id === 'campaign') app.screen = 'missions';
        if (b?.id === 'help') app.help = true;
      } else {
        const c = missionCards().find((r) => within(click, r));
        if (c && c.id <= progress.cleared && c.id < MISSIONS.length) startMission(c.id);
      }
    }
    for (const key of input.drainKeys()) {
      sfx.unlock();
      if (key === 'h') app.help = !app.help;
      else if (key === 'Escape') {
        if (app.help) app.help = false;
        else app.screen = 'title';
      } else if (key === 'Enter' || key === ' ') {
        if (app.screen === 'title') app.screen = 'missions';
        else startMission(Math.min(progress.cleared, MISSIONS.length - 1));
      } else if (app.screen === 'missions' && ['1', '2', '3'].includes(key)) {
        const i = Number(key) - 1;
        if (i <= progress.cleared) startMission(i);
      }
    }
  }

  function resultInput(game) {
    const mouse = input.state.mouse;
    input.mouseMoved();
    const buttons = resultButtons(game.battle.outcome, game.missionIndex < MISSIONS.length - 1);
    game.resultHover = buttons.find((b) => within(mouse, b))?.id ?? null;
    const pick = (id) => {
      if (id === 'next') startMission(game.missionIndex + 1);
      else if (id === 'retry') startMission(game.missionIndex);
      else if (id === 'missions') app.screen = 'missions';
    };
    for (const click of input.drainClicks()) {
      const b = buttons.find((r) => within(click, r));
      if (b) pick(b.id);
    }
    for (const key of input.drainKeys()) {
      if (key === 'Enter' || key === ' ') pick(buttons[0].id);
      if (key === 'Escape') pick('missions');
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    beginFrame();
    if (app.screen === 'battle' && app.game) {
      const game = app.game;
      game.time += dt;
      if (game.resultShown) resultInput(game);
      else handleBattleInput(game, input);
      updateBattleFlow(game, dt);
      updatePlayback(game.playback, dt, sceneOf(game));
      updateEffects(game.fx, dt);
      if (game.battle.outcome && isIdle(game.playback) && !game.resultShown) {
        game.resultDelay += dt;
        if (game.resultDelay > 0.7) {
          game.resultShown = true;
          sfx.play(game.battle.outcome === 'victory' ? 'victory' : 'defeat');
          if (game.battle.outcome === 'victory' && game.missionIndex + 1 > progress.cleared) {
            progress.cleared = game.missionIndex + 1;
            saveProgress(progress);
          }
          status.textContent = game.battle.outcome === 'victory' ? 'Victory.' : 'Defeat.';
        }
      }
      drawSession(ctx, game);
    } else {
      app.backdrop.time += dt;
      menuInput();
      const backdrop = () => drawSession(ctx, app.backdrop, { boardOnly: true });
      if (app.screen === 'title') drawTitle(ctx, app.backdrop.time, app.hover, backdrop);
      else drawMissionSelect(ctx, app.backdrop.time, progress, app.hover, backdrop);
      if (app.help) drawHelp(ctx);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) runShot(shot);
else runApp();
