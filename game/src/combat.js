// Combat: hit chance, damage, abilities. Every roll goes through the
// game's seeded RNG. Misses always say why in the log.
import { terrainAt, unitAt, floatText, addEffect, log, checkEnd } from './state.js';
import { rollInt } from './random.js';
import { targetsInRange, manhattan } from './pathfind.js';

export function hitChance(game, attacker, target) {
  let chance = attacker.hit;
  const t = terrainAt(target.x, target.y);
  if (t) chance -= t.evade;
  return Math.max(5, Math.min(100, chance));
}

export function expectedDamage(attacker, target) {
  const armor = target.armor + (target.guard ?? 0);
  const lo = Math.max(1, attacker.damage[0] - armor);
  const hi = Math.max(1, attacker.damage[1] - armor);
  return [lo, hi];
}

// One attack. Returns { hit, damage }. Splash hits neighbours for half.
export function resolveAttack(game, attacker, target, opts = {}) {
  const { splash = false, damageMul = 1 } = opts;
  const chance = hitChance(game, attacker, target);
  const roll = Math.floor(game.rng() * 100) + 1;
  if (roll > chance) {
    const t = terrainAt(target.x, target.y);
    const why = t && t.evade > 0 ? ` — ${t.name} cover` : '';
    log(game, `${attacker.name} attacks ${target.name} and misses (${chance}% hit${why}).`, 'bad');
    floatText(game, target.x, target.y, 'MISS', '#e5e7eb');
    game.stats.misses++;
    return { hit: false, damage: 0 };
  }
  const [lo, hi] = expectedDamage(attacker, target);
  const dmg = Math.max(1, Math.round(rollInt(game.rng, lo, hi) * damageMul));
  applyDamage(game, attacker, target, dmg);
  if (splash) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const other = unitAt(game, target.x + dx, target.y + dy);
      if (other && other.side !== attacker.side && other.alive && other !== target) {
        const half = Math.max(1, Math.floor(dmg / 2));
        applyDamage(game, attacker, other, half, true);
      }
    }
  }
  return { hit: true, damage: dmg };
}

export function applyDamage(game, attacker, target, dmg, splash = false) {
  target.hp = Math.max(0, target.hp - dmg);
  floatText(game, target.x, target.y, `-${dmg}`, splash ? '#fb923c' : '#f87171');
  addEffect(game, 'slash', target.x, target.y);
  if (attacker.side === 'hero') game.stats.dealt += dmg;
  else game.stats.taken += dmg;
  log(game, `${attacker.name} hits ${target.name} for ${dmg}${splash ? ' (splash)' : ''}.`, attacker.side === 'hero' ? 'good' : 'bad');
  if (target.hp <= 0) {
    target.alive = false;
    game.stats.kills += attacker.side === 'hero' ? 1 : 0;
    log(game, `${target.name} falls!`, attacker.side === 'hero' ? 'good' : 'bad');
    addEffect(game, 'burst', target.x, target.y);
  }
  checkEnd(game);
}

// Abilities. Each costs the unit's action for the turn. Returns true if used.
export function useAbility(game, unit, tx, ty) {
  if (!unit.ability || unit.abilityCd > 0 || unit.acted) return false;
  const id = unit.ability.id;
  if (id === 'shieldwall') {
    unit.guard = 3;
    unit.abilityCd = unit.ability.cooldown;
    unit.acted = true;
    log(game, `${unit.name} raises Shield Wall (+3 armor).`, 'good');
    floatText(game, unit.x, unit.y, '+ARMOR', '#93c5fd');
    return true;
  }
  if (id === 'doubleshot') {
    const target = unitAt(game, tx, ty);
    if (!target || target.side === 'hero') return false;
    if (!targetsInRange(game, unit).includes(target)) return false;
    unit.abilityCd = unit.ability.cooldown;
    unit.acted = true;
    log(game, `${unit.name} looses a Double Shot at ${target.name}.`, 'good');
    resolveAttack(game, unit, target);
    if (target.alive) resolveAttack(game, unit, target);
    return true;
  }
  if (id === 'meteor') {
    if (manhattan(unit.x, unit.y, tx, ty) > 3) return false;
    const target = unitAt(game, tx, ty);
    unit.abilityCd = unit.ability.cooldown;
    unit.acted = true;
    addEffect(game, 'burst', tx, ty);
    log(game, `${unit.name} calls down a Meteor.`, 'good');
    if (target && target.side === 'fiend') {
      const dmg = rollInt(game.rng, 12, 16);
      applyDamage(game, unit, target, Math.max(1, dmg - target.armor));
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const other = unitAt(game, tx + dx, ty + dy);
      if (other && other.side === 'fiend' && other.alive) {
        applyDamage(game, unit, other, rollInt(game.rng, 5, 8), true);
      }
    }
    if (!target) floatText(game, tx, ty, 'SCORCHED', '#fb923c');
    return true;
  }
  if (id === 'mend') {
    const ally = unitAt(game, tx, ty);
    if (!ally || ally.side !== 'hero' || ally === unit) return false;
    if (manhattan(unit.x, unit.y, tx, ty) > 3) return false;
    const healed = Math.min(10, ally.maxHp - ally.hp);
    ally.hp += healed;
    unit.abilityCd = unit.ability.cooldown;
    unit.acted = true;
    log(game, `${unit.name} mends ${ally.name} for ${healed} HP.`, 'good');
    floatText(game, ally.x, ally.y, `+${healed}`, '#4ade80');
    return true;
  }
  return false;
}
