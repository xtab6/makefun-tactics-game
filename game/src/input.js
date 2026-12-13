// Input: mouse (hover, click to select / move / attack) and keyboard
// (Space end turn, Esc deselect, Tab cycle heroes). All clicks go through
// the game's own actions so the log and the rules stay honest.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS } from './config.js';
import { unitAt, currentUnit } from './state.js';
import { moveRange, targetsInRange } from './pathfind.js';

export function tileFromEvent(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const mx = (ev.clientX - rect.left) * scaleX;
  const my = (ev.clientY - rect.top) * scaleY;
  const x = Math.floor((mx - BOARD_X) / TILE);
  const y = Math.floor((my - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return [x, y];
}

// Handle a click. actions: { selectHero, moveHero, attack, useAbility }.
export function handleClick(game, tile, actions) {
  if (!tile || game.phase !== 'player' || game.result) return;
  const cur = currentUnit(game);
  if (!cur || cur.side !== 'hero') return;
  const [x, y] = tile;
  const clicked = unitAt(game, x, y);
  const sel = game.units.find((u) => u.id === game.selectedId && u.alive);

  // Ability targeting mode (mage meteor / cleric mend / ranger double shot).
  if (game.abilityTarget) {
    if (actions.useAbility(game, cur, x, y)) {
      game.abilityTarget = null;
      actions.afterAction(game);
    } else {
      game.abilityTarget = null;
    }
    return;
  }

  // Clicked an enemy in attack range: attack it.
  if (clicked && clicked.side === 'fiend' && sel === cur && !cur.acted) {
    if (targetsInRange(game, cur).some((t) => t.id === clicked.id)) {
      actions.attack(game, cur, clicked);
      return;
    }
  }

  // Clicked a friendly hero: select it (only the acting hero can move).
  if (clicked && clicked.side === 'hero') {
    if (clicked.id === cur.id) {
      game.selectedId = clicked.id;
      actions.refresh(game);
    } else {
      game.selectedId = clicked.id;
      actions.refresh(game);
    }
    return;
  }

  // Clicked a tile: move the acting hero there if reachable.
  if (sel && sel.id === cur.id && !cur.moved) {
    if (moveRange(game, cur).has(`${x},${y}`)) {
      actions.moveHero(game, cur, x, y);
      return;
    }
  }

  // Anything else: clear selection.
  game.selectedId = null;
  actions.refresh(game);
}

export function handleHover(game, tile, actions) {
  game.hover = tile;
  if (!tile || game.phase !== 'player') {
    game.preview = null;
    return;
  }
  const cur = currentUnit(game);
  const sel = game.units.find((u) => u.id === game.selectedId && u.alive);
  if (!cur || !sel || sel.id !== cur.id || cur.acted) {
    game.preview = null;
    return;
  }
  const target = unitAt(game, tile[0], tile[1]);
  if (target && target.side === 'fiend' && targetsInRange(game, cur).some((t) => t.id === target.id)) {
    game.preview = { targetId: target.id };
    actions.refresh(game);
  } else {
    game.preview = null;
  }
}
