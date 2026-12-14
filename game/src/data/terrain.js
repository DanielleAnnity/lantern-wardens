// Terrain types: how each tile costs movement, shelters a unit, burns, holds water or blocks a
// line of sight, and the colours its top and sides are painted in. Maps name them by one char.

export const TERRAIN = {
  grass: {
    id: 'grass', char: '.', name: 'Meadow', cost: 1, passable: true, cover: 0,
    flammable: true, burnsTo: 'ash', note: 'Dry grass: Kindle sets it ablaze.',
    top: '#5d8a46', top2: '#6f9c50', left: '#4a3a2a', right: '#3a2d21',
  },
  path: {
    id: 'path', char: ',', name: 'Old Road', cost: 1, passable: true, cover: 0,
    top: '#9c8b6a', top2: '#b09d78', left: '#5b4b36', right: '#46392a', note: 'Firm footing.',
  },
  forest: {
    id: 'forest', char: 'T', name: 'Thicket', cost: 2, passable: true, cover: 20,
    flammable: true, burnsTo: 'char', note: 'Cover: -20% to hit with arrows, -10% with blades.',
    top: '#3f6b3a', top2: '#4d7c43', left: '#3f3225', right: '#31271d',
  },
  shallows: {
    id: 'shallows', char: '~', name: 'Shallows', cost: 2, passable: true, cover: 0, water: 'shallow',
    note: 'Wading: +10% to be hit. Douses fire.',
    top: '#3f7f93', top2: '#4d93a6', left: '#2e5a68', right: '#24485a',
  },
  deep: {
    id: 'deep', char: 'W', name: 'Deep Water', cost: 99, passable: false, cover: 0, water: 'deep',
    note: 'Impassable. A unit shoved in is dunked for heavy damage.',
    top: '#24506e', top2: '#2d5f80', left: '#1b3a52', right: '#152e42',
  },
  rock: {
    id: 'rock', char: '#', name: 'Standing Stone', cost: 99, passable: false, cover: 0, blocksSight: true,
    note: 'Impassable. Blocks arrows and spells.',
    top: '#6c6f78', top2: '#7d808a', left: '#4b4d55', right: '#3b3d44',
  },
  bridge: {
    id: 'bridge', char: '=', name: 'Plank Bridge', cost: 1, passable: true, cover: 0, flammable: true, burnsTo: 'shallows',
    note: 'Burns down into shallows.',
    top: '#8a6239', top2: '#9c7044', left: '#5c4026', right: '#4a331f',
  },
  ruin: {
    id: 'ruin', char: '_', name: 'Chapel Flagstones', cost: 1, passable: true, cover: 0,
    note: 'Old stone floor.',
    top: '#8a8578', top2: '#99938a', left: '#5c574d', right: '#4a463e',
  },
  bog: {
    id: 'bog', char: '%', name: 'Sucking Bog', cost: 3, passable: true, cover: 0,
    note: 'Costs 3 movement to cross.',
    top: '#4e5a3a', top2: '#5a6642', left: '#3a3526', right: '#2e2a1e',
  },
  ash: {
    id: 'ash', char: 'a', name: 'Ash Field', cost: 1, passable: true, cover: 0,
    note: 'Burnt out: it will not burn again.',
    top: '#4a4440', top2: '#57504a', left: '#3a302a', right: '#2e2621',
  },
  char: {
    id: 'char', char: 'c', name: 'Charred Thicket', cost: 1, passable: true, cover: 0,
    note: 'Burnt trunks: no more cover.',
    top: '#3c3833', top2: '#48423b', left: '#33291f', right: '#291f18',
  },
};

const BY_CHAR = new Map(Object.values(TERRAIN).map((t) => [t.char, t]));

export function terrainForChar(char) {
  const terrain = BY_CHAR.get(char);
  if (!terrain) throw new Error(`unknown terrain char "${char}"`);
  return terrain;
}
