// The turn order: each round every living unit acts once, fastest first (Wardens win ties), and
// the queue can be bent mid-round by Quicken. The HUD reads previewOrder for its timeline.

function speedOf(unit) {
  return unit.spd;
}

export function roundOrder(units) {
  return units
    .filter((u) => u.hp > 0)
    .sort((a, b) => speedOf(b) - speedOf(a) || (a.team === b.team ? a.id - b.id : a.team === 'wardens' ? -1 : 1))
    .map((u) => u.id);
}

/** The ids of the next `count` turns: the rest of this round, then rounds to come. */
export function previewOrder(battle, count) {
  const alive = new Set(battle.units.filter((u) => u.hp > 0).map((u) => u.id));
  const entries = battle.queue.filter((id) => alive.has(id)).map((id) => ({ id, round: battle.round }));
  let round = battle.round;
  const next = roundOrder(battle.units);
  while (entries.length < count && next.length > 0) {
    round += 1;
    for (const id of next) entries.push({ id, round });
  }
  return entries.slice(0, count);
}

/** Move a unit that has yet to act this round to act right after the current one. */
export function quickenInQueue(battle, unitId) {
  const index = battle.queue.indexOf(unitId);
  if (index <= 0) return false;
  battle.queue.splice(index, 1);
  battle.queue.splice(1, 0, unitId);
  return true;
}
