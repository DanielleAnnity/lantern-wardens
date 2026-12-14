// Focused checks of the rules that make positioning matter: shoves into stone, deep water and off
// ledges, fire catching and burning out, Quicken bending the turn order, Lunge, facing and cover.
// Run: node tools/rules-test.mjs (exits 1 on the first broken rule).

import { createBattle, beginTurn } from '../game/src/core/battle.js';
import { shove, useAbility, lungeLanding } from '../game/src/core/abilityEffects.js';
import { tickFires, tileAt } from '../game/src/core/board.js';
import { forecastAttack, attackAngle } from '../game/src/core/combat.js';

let failed = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failed += 1;
}

/** A tiny custom map: a cliff (height 2) on the left, deep water, a stone, grass and a thicket. */
const MAP = {
  id: 'test', name: 'Test', objective: 'rout', objectiveText: 'test',
  terrain: [
    '.....',
    '..#..',
    '.....',
    '.T..W',
    '.....',
  ],
  heights: [
    '20000',
    '20000',
    '20000',
    '20000',
    '20000',
  ],
  units: [
    { cls: 'warden', x: 2, y: 2, facing: 0 },
    { cls: 'lampwright', x: 4, y: 4, facing: 0 },
    { cls: 'husk', x: 3, y: 2, facing: 2 },
    { cls: 'husk', x: 1, y: 0, facing: 1 },
  ],
};

function fresh() {
  const b = createBattle(MAP, 1);
  b.events.length = 0;
  return b;
}
const unit = (b, cls, n = 0) => b.units.filter((u) => u.cls === cls)[n];

{
  const b = fresh();
  const w = unit(b, 'warden');
  const h = unit(b, 'husk');
  h.x = 3; h.y = 3; w.x = 2; w.y = 3;
  shove(b, w, h);
  check('shove into deep water dunks for 8 and stays put', h.hp === h.maxHp - 8 && h.x === 3, `hp ${h.hp}/${h.maxHp}`);
}
{
  const b = fresh();
  const w = unit(b, 'warden');
  const h = unit(b, 'husk');
  // the standing stone is at (2,1): push the husk west into it from (4,1)
  w.x = 4; w.y = 1; h.x = 3; h.y = 1;
  shove(b, w, h);
  check('shove into a standing stone collides for 4', h.hp === h.maxHp - 4 && h.x === 3, `hp ${h.hp}, at ${h.x},${h.y}`);
}
{
  const b = fresh();
  const h = unit(b, 'husk', 1);
  // stand the husk on the cliff edge (0,2) at height 2 and push it east, down to height 0
  h.x = 0; h.y = 2;
  const before = h.hp;
  shove(b, { x: -1, y: 2 }, h);
  check('shove off a 2-level ledge falls for 3', h.x === 1 && before - h.hp === 3, `at ${h.x},${h.y} lost ${before - h.hp}`);
}
{
  const b = fresh();
  const seer = { ...unit(b, 'warden'), cls: 'cinderseer' };
  const grass = tileAt(b.board, 1, 3);
  grass.fire = 0;
  const caster = unit(b, 'warden');
  caster.abilities.push('kindle');
  useAbility(b, caster, 'kindle', { x: 1, y: 3 });
  const thicket = tileAt(b.board, 1, 3);
  check('Kindle sets a thicket ablaze', thicket.fire === 2, `fire ${thicket.fire}`);
  tickFires(b.board);
  tickFires(b.board);
  check('a burnt-out thicket becomes charred and loses its cover', thicket.terrain.id === 'char' && thicket.terrain.cover === 0, thicket.terrain.id);
  void seer;
}
{
  const b = fresh();
  const lamp = unit(b, 'lampwright');
  const w = unit(b, 'warden');
  b.queue = [lamp.id, unit(b, 'husk').id, w.id];
  b.activeId = lamp.id;
  lamp.x = 2; lamp.y = 3;
  useAbility(b, lamp, 'quicken', { x: w.x, y: w.y });
  check('Quicken moves an ally to act next', b.queue[1] === w.id, `queue ${b.queue.join(',')}`);
}
{
  const b = fresh();
  const blade = unit(b, 'warden');
  blade.jump = 3;
  const h = unit(b, 'husk');
  blade.x = 0; blade.y = 4; h.x = 3; h.y = 4;
  const landing = lungeLanding(b, blade, blade, h);
  check('Lunge lands next to a foe three tiles along a clear line', landing && landing.x === 2 && landing.y === 4, JSON.stringify(landing));
}
{
  const b = fresh();
  const w = unit(b, 'warden');
  const h = unit(b, 'husk');
  h.x = 2; h.y = 2; h.facing = 0;
  check('a strike from the side a foe faces is frontal', attackAngle({ x: 3, y: 2 }, h) === 'front');
  check('a strike from behind is a rear attack', attackAngle({ x: 1, y: 2 }, h) === 'rear');
  check('a strike from the side is a flank', attackAngle({ x: 2, y: 1 }, h) === 'flank');
  w.x = 1; w.y = 2;
  const rear = forecastAttack(b, w, h);
  w.x = 3; w.y = 2;
  const front = forecastAttack(b, w, h);
  check('rear attacks hit more often and harder', rear.hit > front.hit && rear.high > front.high, `rear ${rear.hit}% ${rear.high}, front ${front.hit}% ${front.high}`);
}
{
  const b = fresh();
  const w = unit(b, 'warden');
  const lamp = unit(b, 'lampwright');
  const h = unit(b, 'husk');
  h.x = 1; h.y = 3; h.facing = 2;
  lamp.x = 4; lamp.y = 3;
  const bow = { ...w, range: [2, 4], attackKind: 'ranged', status: { ...w.status } };
  const inCover = forecastAttack(b, { ...bow, x: 3, y: 3 }, h);
  h.x = 2; h.y = 4;
  const open = forecastAttack(b, { ...bow, x: 4, y: 4 }, h);
  check('a thicket gives cover against arrows', inCover.hitMods.some((m) => /cover/.test(m.label)) && !open.hitMods.some((m) => /cover/.test(m.label)));
}
{
  const b = fresh();
  const h = unit(b, 'husk');
  const tile = tileAt(b.board, h.x, h.y);
  tile.terrain = { ...tile.terrain, flammable: true };
  tile.fire = 2;
  b.queue = [h.id];
  const hp = h.hp;
  beginTurn(b);
  check('a unit starting its turn in flames burns for 3', hp - h.hp === 3, `lost ${hp - h.hp}`);
}

console.log(failed ? `${failed} rule check(s) failed` : 'all rule checks pass');
process.exitCode = failed ? 1 : 0;
