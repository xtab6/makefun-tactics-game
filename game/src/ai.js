// Enemy AI: hounds close in, archers keep their distance, the brute hunts
// the weakest hero. Each fiend moves toward its prey, then attacks if able.
import { moveRange, targetsInRange, manhattan } from './pathfind.js';
import { unitAt, aliveUnits, log } from './state.js';
import { resolveAttack } from './combat.js';

function nearestHero(game, unit) {
  const heroes = aliveUnits(game, 'hero');
  if (heroes.length === 0) return null;
  return heroes.reduce((best, h) =>
    manhattan(unit.x, unit.y, h.x, h.y) < manhattan(unit.x, unit.y, best.x, best.y) ? h : best);
}

// Pick the reachable tile that gets closest to the prey (preferring a tile
// from which the prey is attackable, and breaking ties toward more cover).
export function planAdvance(game, unit, prey) {
  const reach = moveRange(game, unit);
  let best = null;
  let bestScore = Infinity;
  for (const key of reach.keys()) {
    const [x, y] = key.split(',').map(Number);
    const d = manhattan(x, y, prey.x, prey.y);
    const inRange = d >= unit.rangeMin && d <= unit.rangeMax ? 0 : 1;
    const score = inRange * 100 + d;
    if (score < bestScore) {
      bestScore = score;
      best = [x, y];
    }
  }
  return best;
}

// One fiend's turn. moveUnit is injected from main.js (it animates the step).
export async function takeFiendTurn(game, unit, moveUnit, wait) {
  if (!unit.alive || game.result || game.shotMode) return;
  await wait(420);
  if (game.shotMode || game.result) return;
  const prey = nearestHero(game, unit);
  if (!prey) return;
  let targets = targetsInRange(game, unit);
  if (targets.length === 0 && !unit.moved) {
    const dest = planAdvance(game, unit, prey);
    if (dest) {
      log(game, `${unit.name} advances.`, 'info');
      await moveUnit(game, unit, dest[0], dest[1]);
      unit.moved = true;
      await wait(260);
      if (game.shotMode || game.result) return;
      targets = targetsInRange(game, unit);
    }
  }
  if (targets.length > 0 && !unit.acted && !game.result) {
    // Hit the weakest target in range.
    const victim = targets.reduce((a, b) => (a.hp < b.hp ? a : b));
    log(game, `${unit.name} attacks ${victim.name}.`, 'bad');
    resolveAttack(game, unit, victim);
    unit.acted = true;
    await wait(420);
  }
}
