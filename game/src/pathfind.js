// Pathfinding and ranges: cost-aware BFS for movement, Manhattan rings
// for attacks. Terrain cost matters — forest and hills eat 2 move points.
import { COLS, ROWS } from './config.js';
import { terrainAt, unitAt } from './state.js';

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

// All tiles the unit can reach this turn, keyed "x,y" -> remaining move.
// Occupied tiles (by any living unit) block passage and cannot be entered.
export function moveRange(game, unit) {
  const start = `${unit.x},${unit.y}`;
  const best = new Map([[start, unit.move]]);
  const queue = [[unit.x, unit.y, unit.move]];
  while (queue.length > 0) {
    const [x, y, left] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const t = terrainAt(nx, ny);
      if (!t || !t.passable) continue;
      if (unitAt(game, nx, ny)) continue;
      const cost = t.moveCost;
      const remaining = left - cost;
      if (remaining < 0) continue;
      const key = `${nx},${ny}`;
      if (best.has(key) && best.get(key) >= remaining) continue;
      best.set(key, remaining);
      queue.push([nx, ny, remaining]);
    }
  }
  best.delete(start);
  return best;
}

// Shortest path (as tile steps) from the unit to a reachable tile.
export function findPath(game, unit, tx, ty) {
  const start = `${unit.x},${unit.y}`;
  const prev = new Map([[start, null]]);
  const cost = new Map([[start, unit.move]]);
  const queue = [[unit.x, unit.y, unit.move]];
  while (queue.length > 0) {
    const [x, y, left] = queue.shift();
    if (x === tx && y === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const t = terrainAt(nx, ny);
      if (!t || !t.passable) continue;
      if (unitAt(game, nx, ny) && !(nx === tx && ny === ty)) continue;
      const remaining = left - t.moveCost;
      if (remaining < 0) continue;
      const key = `${nx},${ny}`;
      if (cost.has(key) && cost.get(key) >= remaining) continue;
      cost.set(key, remaining);
      prev.set(key, `${x},${y}`);
      queue.push([nx, ny, remaining]);
    }
  }
  const target = `${tx},${ty}`;
  if (!prev.has(target)) return null;
  const path = [];
  let cur = target;
  while (cur !== start) {
    const [px, py] = cur.split(',').map(Number);
    path.unshift([px, py]);
    cur = prev.get(cur);
  }
  return path;
}

// Tiles the unit could attack from its current tile.
export function attackTiles(game, unit) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = manhattan(unit.x, unit.y, x, y);
      if (d >= unit.rangeMin && d <= unit.rangeMax) tiles.push([x, y]);
    }
  }
  return tiles;
}

// Enemies the unit can hit right now.
export function targetsInRange(game, unit) {
  const foes = unit.side === 'hero' ? 'fiend' : 'hero';
  return game.units.filter(
    (u) => u.alive && u.side === foes &&
      manhattan(unit.x, unit.y, u.x, u.y) >= unit.rangeMin &&
      manhattan(unit.x, unit.y, u.x, u.y) <= unit.rangeMax,
  );
}
