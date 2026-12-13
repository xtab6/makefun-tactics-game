// Game state: units, turn order, rounds, log and floating combat text.
// One unit = one actor. A round is a full pass through the speed order.
import { COLS, ROWS, MAP, TERRAIN, UNIT_TYPES, HERO_DEPLOY, FIEND_DEPLOY, OBJECTIVE } from './config.js';
import { makeRng } from './random.js';

let nextId = 1;

export function makeUnit(type, x, y) {
  const t = UNIT_TYPES[type];
  return {
    id: nextId++, type, name: t.name, cls: t.cls, side: t.side,
    x, y, hp: t.hp, maxHp: t.hp, move: t.move,
    rangeMin: t.rangeMin, rangeMax: t.rangeMax,
    damage: [...t.damage], hit: t.hit, speed: t.speed, armor: t.armor,
    color: t.color, dark: t.dark, ability: t.ability,
    abilityCd: 0, moved: false, acted: false, guard: 0,
    alive: true, px: x, py: y, // animated pixel position (tile coords, lerped)
  };
}

export function createGame(seed) {
  const rng = makeRng(seed ?? (Date.now() % 2147483647));
  const units = [
    ...HERO_DEPLOY.map(([t, x, y]) => makeUnit(t, x, y)),
    ...FIEND_DEPLOY.map(([t, x, y]) => makeUnit(t, x, y)),
  ];
  return {
    rng, units, map: MAP,
    round: 1,
    order: [],
    turnIndex: 0,
    phase: 'player', // 'player' | 'enemy' | 'over'
    result: null, // 'victory' | 'defeat'
    log: [],
    floats: [], // {x, y, text, color, life}
    effects: [], // {kind, x, y, life} — slashes, bursts
    selectedId: null,
    hover: null,
    preview: null, // {targetId, hit, damage}
    banner: null, // {text, sub, life}
    aiBusy: false,
    shotMode: false, // screenshot poses freeze the live turn flow
    stats: { dealt: 0, taken: 0, kills: 0, misses: 0 },
  };
}

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[MAP[y][x]];
}

export function unitAt(game, x, y) {
  return game.units.find((u) => u.alive && u.x === x && u.y === y) ?? null;
}

export function aliveUnits(game, side) {
  return game.units.filter((u) => u.alive && (!side || u.side === side));
}

export function currentUnit(game) {
  return game.order[game.turnIndex] ?? null;
}

// Rebuild the speed order at the start of each round: fastest first,
// heroes win ties so the player usually opens.
export function startRound(game) {
  game.order = aliveUnits(game).sort((a, b) => b.speed - a.speed || (a.side === 'hero' ? -1 : 1));
  game.turnIndex = 0;
  for (const u of game.units) {
    u.moved = false;
    u.acted = false;
    if (u.abilityCd > 0) u.abilityCd--;
  }
}

export function log(game, text, kind = 'info') {
  game.log.unshift({ text, kind, round: game.round });
  if (game.log.length > 40) game.log.length = 40;
}

export function floatText(game, x, y, text, color) {
  game.floats.push({ x, y, text, color, life: 1 });
}

export function addEffect(game, kind, x, y) {
  game.effects.push({ kind, x, y, life: 1 });
}

export function showBanner(game, text, sub = '') {
  game.banner = { text, sub, life: 1 };
}

export function checkEnd(game) {
  if (game.result) return game.result;
  const heroes = aliveUnits(game, 'hero').length;
  const fiends = aliveUnits(game, 'fiend').length;
  if (fiends === 0) {
    game.result = 'victory';
    game.phase = 'over';
    showBanner(game, 'VICTORY', 'Every fiend has fallen — the ridge is yours.');
    log(game, 'Victory! The Emberfall ridge is safe.', 'good');
  } else if (heroes === 0) {
    game.result = 'defeat';
    game.phase = 'over';
    showBanner(game, 'DEFEAT', 'The last hero has fallen.');
    log(game, 'Defeat — every hero has fallen.', 'bad');
  }
  return game.result;
}

export { OBJECTIVE };
