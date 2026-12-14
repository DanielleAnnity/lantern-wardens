// The unit classes of both sides: base stats, reach, abilities and the silhouette each is drawn
// with (view/unitArt.js). The Wardens carry lanterns into the fen; the Hollow crawl out of it.

export const CLASSES = {
  warden: {
    id: 'warden', name: 'Warden', role: 'Shield line', art: 'warden',
    hp: 34, move: 4, jump: 1, atk: 8, def: 4, spd: 8, range: [1, 1], attackKind: 'melee',
    abilities: ['bash', 'bulwark'], attackName: 'Sword',
  },
  reedbow: {
    id: 'reedbow', name: 'Reedbow', role: 'Archer', art: 'reedbow',
    hp: 24, move: 5, jump: 2, atk: 7, def: 1, spd: 11, range: [2, 4], attackKind: 'ranged',
    abilities: ['flare', 'pin'], attackName: 'Longbow',
  },
  cinderseer: {
    id: 'cinderseer', name: 'Cinderseer', role: 'Fire caster', art: 'cinderseer',
    hp: 21, move: 4, jump: 1, atk: 7, def: 0, spd: 9, range: [1, 3], attackKind: 'magic',
    abilities: ['kindle', 'flashpoint'], attackName: 'Spark',
  },
  lampwright: {
    id: 'lampwright', name: 'Lampwright', role: 'Healer', art: 'lampwright',
    hp: 26, move: 4, jump: 1, atk: 5, def: 2, spd: 10, range: [1, 1], attackKind: 'melee',
    abilities: ['mend', 'quicken'], attackName: 'Lamp Staff',
  },
  mothblade: {
    id: 'mothblade', name: 'Mothblade', role: 'Skirmisher', art: 'mothblade',
    hp: 24, move: 6, jump: 3, atk: 8, def: 1, spd: 13, range: [1, 1], attackKind: 'melee',
    abilities: ['lunge'], attackName: 'Twin Knives', backstab: 1.6,
    passive: 'Backstab: rear attacks deal +60% instead of +25%.',
  },
  husk: {
    id: 'husk', name: 'Husk', role: 'Hollow brawler', art: 'husk',
    hp: 15, move: 4, jump: 1, atk: 6, def: 1, spd: 7, range: [1, 1], attackKind: 'melee',
    abilities: [], attackName: 'Claws',
  },
  spitter: {
    id: 'spitter', name: 'Thornspitter', role: 'Hollow archer', art: 'spitter',
    hp: 13, move: 3, jump: 1, atk: 6, def: 0, spd: 9, range: [2, 4], attackKind: 'ranged',
    abilities: [], attackName: 'Thorn Volley',
  },
  brute: {
    id: 'brute', name: 'Bogbrute', role: 'Hollow tank', art: 'brute',
    hp: 30, move: 3, jump: 1, atk: 9, def: 3, spd: 5, range: [1, 1], attackKind: 'melee',
    abilities: ['slam'], attackName: 'Maul',
  },
  caller: {
    id: 'caller', name: 'Gloomcaller', role: 'Hollow witch', art: 'caller',
    hp: 15, move: 4, jump: 2, atk: 5, def: 1, spd: 10, range: [1, 3], attackKind: 'magic',
    abilities: ['tithe', 'hex'], attackName: 'Gloom Bolt',
  },
  bellwraith: {
    id: 'bellwraith', name: 'The Bellwraith', role: 'Hollow lord', art: 'bellwraith', boss: true,
    hp: 52, move: 3, jump: 2, atk: 9, def: 2, spd: 8, range: [1, 2], attackKind: 'magic',
    abilities: ['toll'], attackName: 'Grave Chime',
  },
};

/** The names the five Wardens answer to, by class. */
export const HERO_NAMES = {
  warden: 'Hale',
  reedbow: 'Wren',
  cinderseer: 'Ashka',
  lampwright: 'Tamsin',
  mothblade: 'Corvin',
};
