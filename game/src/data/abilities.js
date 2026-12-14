// Every ability a unit can use: its reach, its area, what it targets, its cooldown and the words
// the action bar and the forecast show. core/abilityEffects.js resolves them by id.

export const ABILITIES = {
  bash: {
    id: 'bash', name: 'Shield Bash', key: 'bash', target: 'enemy', kind: 'melee',
    range: [1, 1], area: 'single', power: -2, cooldown: 2,
    desc: 'Strike and shove the foe 1 tile. Into stone or a body: +4 damage. Off a ledge: falls. Into fire: ignites.',
  },
  bulwark: {
    id: 'bulwark', name: 'Bulwark', target: 'self', kind: 'support',
    range: [0, 0], area: 'self', cooldown: 3,
    desc: 'You and adjacent allies take 40% less damage until your next turn.',
  },
  flare: {
    id: 'flare', name: 'Flare Arrow', target: 'enemy', kind: 'ranged',
    range: [2, 5], area: 'single', power: -2, cooldown: 2,
    desc: 'Marks the foe for 2 turns: every attack on it gains +20% hit and +3 damage.',
  },
  pin: {
    id: 'pin', name: 'Pinning Shot', target: 'enemy', kind: 'ranged',
    range: [2, 4], area: 'single', power: -1, cooldown: 2,
    desc: 'Roots the foe: it cannot move on its next turn.',
  },
  kindle: {
    id: 'kindle', name: 'Kindle', target: 'tile', kind: 'magic',
    range: [2, 4], area: 'plus', radius: 1, power: 0, cooldown: 2,
    desc: 'Fire in a cross: burns everyone caught and sets grass, thickets and planks ablaze for 2 rounds.',
  },
  flashpoint: {
    id: 'flashpoint', name: 'Flashpoint', target: 'enemy', kind: 'magic',
    range: [1, 4], area: 'single', power: 1, cooldown: 2,
    desc: 'Double damage against a foe that is burning or stands in flames.',
  },
  mend: {
    id: 'mend', name: 'Mend', target: 'ally', kind: 'support',
    range: [0, 3], area: 'single', heal: 10, cooldown: 1,
    desc: 'Restore 10 HP and clear burning and roots.',
  },
  quicken: {
    id: 'quicken', name: 'Quicken', target: 'ally', kind: 'support',
    range: [1, 3], area: 'single', cooldown: 3,
    desc: 'An ally yet to act this round acts next, with +1 move.',
  },
  lunge: {
    id: 'lunge', name: 'Lunge', target: 'enemy', kind: 'melee',
    range: [2, 3], area: 'single', power: 3, cooldown: 2, straight: true,
    desc: 'Dash in a straight line to a foe 2-3 tiles away and strike for +3.',
  },
  slam: {
    id: 'slam', name: 'Mire Slam', target: 'enemy', kind: 'melee',
    range: [1, 1], area: 'single', power: 0, cooldown: 2,
    desc: 'A crushing blow that shoves the target 1 tile.',
  },
  tithe: {
    id: 'tithe', name: 'Dark Tithe', target: 'ally', kind: 'support',
    range: [0, 3], area: 'single', heal: 8, cooldown: 2,
    desc: 'Knits a Hollow back together for 8 HP.',
  },
  hex: {
    id: 'hex', name: 'Gloom Hex', target: 'enemy', kind: 'magic',
    range: [1, 4], area: 'single', power: -2, cooldown: 2,
    desc: 'Weakens the target: -3 attack for 2 turns.',
  },
  toll: {
    id: 'toll', name: 'Drowned Toll', target: 'self', kind: 'magic',
    range: [0, 0], area: 'burst', radius: 2, power: -3, cooldown: 3,
    desc: 'The bell tolls: every foe within 2 tiles is struck and rooted.',
  },
};
