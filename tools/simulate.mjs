// Headless check of the rules: every mission is fought out by the AI on both sides for a few
// seeds, and the script reports who won, in how many rounds, and any crash.
import { MISSIONS } from '../game/src/data/missions.js';
import { createBattle, endTurn, moveUnit, attack } from '../game/src/core/battle.js';
import { useAbility } from '../game/src/core/abilityEffects.js';
import { planEnemyTurn, executePlan } from '../game/src/core/ai.js';

const handlers = { move: moveUnit, attack, useAbility };
for (const mission of MISSIONS) {
  const results = [];
  for (let seed = 1; seed <= 6; seed += 1) {
    const battle = createBattle(mission, seed);
    let guard = 0;
    while (!battle.outcome && guard < 600) {
      const unit = battle.active;
      executePlan(battle, unit, planEnemyTurn(battle, unit), handlers);
      if (!battle.outcome) endTurn(battle);
      guard += 1;
    }
    const left = (team) => battle.units.filter((u) => u.team === team && u.hp > 0).length;
    results.push(`${battle.outcome ?? 'stalled'} r${battle.round} W${left('wardens')}/H${left('hollow')}`);
  }
  console.log(mission.name.padEnd(22), results.join(' | '));
}
