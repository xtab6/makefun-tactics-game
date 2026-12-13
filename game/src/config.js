// Emberfall Tactics — game configuration: board, terrain, unit types.
// Original setting: four heroes hold the Emberfall ridge against ash fiends.

export const COLS = 12;
export const ROWS = 9;
export const TILE = 62;
export const BOARD_X = 28;
export const BOARD_Y = 12;

// Terrain legend for MAP rows: '.' plains, 'F' forest, 'H' hill, 'L' lava.
export const MAP = [
  '............',
  '..F....L....',
  '.FF..HH.....',
  '....H...F...',
  '..L....FF...',
  '.....H......',
  '.F....L..FF.',
  '..HH....F...',
  '............',
];

export const TERRAIN = {
  '.': { name: 'Plains', moveCost: 1, evade: 0, armor: 0, passable: true },
  F: { name: 'Forest', moveCost: 2, evade: 15, armor: 0, passable: true },
  H: { name: 'Hill', moveCost: 2, evade: 0, armor: 1, passable: true },
  L: { name: 'Lava', moveCost: Infinity, evade: 0, armor: 0, passable: false },
};

// Unit types. rangeMin/Max in tiles (Manhattan), damage [min, max].
// ability: { id, name, desc, cooldown } — resolved in combat.js.
export const UNIT_TYPES = {
  vanguard: {
    name: 'Bram', cls: 'Vanguard', side: 'hero', hp: 34, move: 4,
    rangeMin: 1, rangeMax: 1, damage: [7, 10], hit: 95, speed: 5, armor: 1,
    color: '#3b82f6', dark: '#1d4ed8',
    ability: { id: 'shieldwall', name: 'Shield Wall', desc: '+3 armor until your next turn', cooldown: 2 },
  },
  ranger: {
    name: 'Sable', cls: 'Ranger', side: 'hero', hp: 24, move: 5,
    rangeMin: 2, rangeMax: 4, damage: [6, 9], hit: 80, speed: 7, armor: 0,
    color: '#22c55e', dark: '#15803d',
    ability: { id: 'doubleshot', name: 'Double Shot', desc: 'Attack twice this turn', cooldown: 3 },
  },
  embermage: {
    name: 'Pyra', cls: 'Embermage', side: 'hero', hp: 20, move: 4,
    rangeMin: 1, rangeMax: 3, damage: [9, 13], hit: 85, speed: 6, armor: 0,
    color: '#a855f7', dark: '#7e22ce',
    ability: { id: 'meteor', name: 'Meteor', desc: '12–16 fire damage, hits the tile and its neighbours', cooldown: 3 },
  },
  cleric: {
    name: 'Mira', cls: 'Cleric', side: 'hero', hp: 22, move: 4,
    rangeMin: 1, rangeMax: 1, damage: [4, 6], hit: 95, speed: 6, armor: 0,
    color: '#f59e0b', dark: '#b45309',
    ability: { id: 'mend', name: 'Mend', desc: 'Heal an ally within 3 tiles for 10 HP', cooldown: 2 },
  },
  hound: {
    name: 'Ember Hound', cls: 'Hound', side: 'fiend', hp: 16, move: 5,
    rangeMin: 1, rangeMax: 1, damage: [5, 8], hit: 90, speed: 8, armor: 0,
    color: '#ef4444', dark: '#991b1b',
    ability: null,
  },
  archer: {
    name: 'Cinder Archer', cls: 'Archer', side: 'fiend', hp: 14, move: 4,
    rangeMin: 2, rangeMax: 4, damage: [5, 7], hit: 75, speed: 6, armor: 0,
    color: '#f97316', dark: '#9a3412',
    ability: null,
  },
  brute: {
    name: 'Ash Brute', cls: 'Brute', side: 'fiend', hp: 40, move: 3,
    rangeMin: 1, rangeMax: 1, damage: [9, 13], hit: 85, speed: 4, armor: 2,
    color: '#6b7280', dark: '#374151',
    ability: null,
  },
};

// Starting placements: [type, x, y].
export const HERO_DEPLOY = [
  ['vanguard', 2, 7],
  ['ranger', 5, 8],
  ['embermage', 7, 7],
  ['cleric', 9, 8],
];
export const FIEND_DEPLOY = [
  ['hound', 1, 1],
  ['hound', 10, 0],
  ['archer', 3, 0],
  ['archer', 8, 1],
  ['brute', 5, 1],
];

export const OBJECTIVE = 'Defeat all ember fiends — lose no hero if you can help it.';
