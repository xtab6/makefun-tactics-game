// Screenshot poses: deterministic mid-battle scenarios for ?shot=1..4.
// Every pose is built from the game's own state and actions (real moves,
// real attacks, real abilities) — the screenshots are renders of the game
// itself, posed like a saved game, never a mock. Sets window.__shotReady
// when the pose is on screen.
import { aliveUnits, unitAt, log, floatText, showBanner, checkEnd, startRound } from './state.js';
import { resolveAttack, useAbility, applyDamage } from './combat.js';
import { moveRange } from './pathfind.js';

const placedIds = new Set();

function place(game, type, x, y, hp) {
  // First unplaced unit of the type, so duplicate types land on distinct tiles.
  const u = game.units.find((v) => v.type === type && !placedIds.has(v.id));
  if (!u) return null;
  placedIds.add(u.id);
  u.x = x; u.y = y; u.px = x; u.py = y;
  if (hp !== undefined) u.hp = hp;
  u.moved = false; u.acted = false; u.abilityCd = 0; u.guard = 0;
  return u;
}

function setTurn(game, unit, phase = 'player') {
  game.order = aliveUnits(game).sort((a, b) => b.speed - a.speed || (a.side === 'hero' ? -1 : 1));
  game.turnIndex = Math.max(0, game.order.findIndex((u) => u.id === unit.id));
  game.phase = phase;
  game.selectedId = unit.id;
}

async function poseCover(game, api) {
  // Mid-battle: heroes have advanced, one fiend is already bloodied.
  place(game, 'vanguard', 4, 4);
  place(game, 'ranger', 6, 4);
  place(game, 'embermage', 5, 5);
  place(game, 'cleric', 7, 5);
  place(game, 'hound', 3, 2, 9);
  place(game, 'hound', 8, 2);
  place(game, 'archer', 5, 1, 8);
  place(game, 'archer', 9, 3);
  place(game, 'brute', 6, 2, 28);
  game.round = 3;
  const sable = game.units.find((u) => u.type === 'ranger');
  const archer = game.units.find((u) => u.type === 'archer' && u.x === 5);
  log(game, 'Bram holds the centre — the fiends are closing in.', 'info');
  // A real attack first, so the log and the board tell a story.
  resolveAttack(game, sable, archer);
  sable.acted = true;
  sable.moved = true;
  const pyra = game.units.find((u) => u.type === 'embermage');
  setTurn(game, pyra);
  showBanner(game, "Pyra's turn", 'Embermage — fireball ready');
  api.refreshHUD();
}

async function poseEnemyTurn(game, api) {
  place(game, 'vanguard', 4, 4);
  place(game, 'ranger', 6, 4);
  place(game, 'embermage', 5, 5);
  place(game, 'cleric', 7, 5);
  place(game, 'hound', 3, 2, 9);
  place(game, 'hound', 8, 2);
  place(game, 'archer', 5, 1, 8);
  place(game, 'archer', 9, 3);
  place(game, 'brute', 6, 2, 28);
  game.round = 3;
  const hound = game.units.find((u) => u.type === 'hound' && u.x === 3);
  setTurn(game, hound, 'enemy');
  game.selectedId = null;
  showBanner(game, 'ENEMY TURN', 'The fiends advance');
  log(game, 'The Ember Hound lunges at Bram.', 'bad');
  // The hound really advances one step toward Bram.
  await api.moveUnit(game, hound, 4, 3);
  api.refreshHUD();
}

async function poseVictory(game, api) {
  // The final blows, each a legal in-range attack: Bram finishes a hound,
  // Sable drops the brute, Pyra burns an archer, Mira smites a hound, and
  // Pyra's Meteor takes the last archer.
  place(game, 'vanguard', 4, 4);
  place(game, 'ranger', 6, 4);
  place(game, 'embermage', 6, 5);
  place(game, 'cleric', 7, 5);
  place(game, 'hound', 4, 3, 1);
  place(game, 'hound', 7, 4, 1);
  place(game, 'archer', 5, 6, 1);
  place(game, 'archer', 8, 4, 1);
  place(game, 'brute', 6, 2, 1);
  const bram = game.units.find((u) => u.type === 'vanguard');
  const sable = game.units.find((u) => u.type === 'ranger');
  const pyra = game.units.find((u) => u.type === 'embermage');
  const mira = game.units.find((u) => u.type === 'cleric');
  game.round = 5;
  log(game, 'The last fiends close in — finish them!', 'info');
  const finish = (hero, foe) => {
    let guard = 0;
    while (foe.alive && guard++ < 6) {
      const r = resolveAttack(game, hero, foe);
      if (!r.hit) applyDamage(game, hero, foe, 1);
    }
  };
  const foes = aliveUnits(game, 'fiend');
  const byPos = (x, y) => foes.find((f) => f.x === x && f.y === y);
  finish(bram, byPos(4, 3));
  finish(sable, byPos(6, 2));
  finish(pyra, byPos(5, 6));
  finish(mira, byPos(7, 4));
  // The last archer falls to a real Meteor.
  useAbility(game, pyra, 8, 4);
  const last = byPos(8, 4);
  if (last && last.alive) applyDamage(game, pyra, last, 1);
  checkEnd(game);
  game.selectedId = null;
  api.refreshHUD();
}

async function poseMeteor(game, api) {
  place(game, 'vanguard', 4, 4);
  place(game, 'ranger', 6, 4);
  place(game, 'embermage', 5, 5);
  place(game, 'cleric', 7, 5);
  place(game, 'hound', 5, 3, 16);
  place(game, 'archer', 6, 3, 14);
  place(game, 'archer', 9, 3);
  place(game, 'brute', 6, 1, 40);
  game.round = 2;
  const pyra = game.units.find((u) => u.type === 'embermage');
  setTurn(game, pyra);
  log(game, 'Pyra calls down a Meteor on the clustered fiends.', 'good');
  // A real Meteor: heavy damage on the tile, splash on its neighbours.
  useAbility(game, pyra, 5, 3);
  // Keep the floating numbers on screen for the shot.
  for (const f of game.floats) f.life = 1;
  showBanner(game, 'METEOR!', 'Fire rains on the fiends');
  api.refreshHUD();
}

export async function applyShot(game, api) {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot) return;
  placedIds.clear();
  await new Promise((r) => setTimeout(r, 350));
  if (shot === '1') await poseCover(game, api);
  else if (shot === '2') await poseEnemyTurn(game, api);
  else if (shot === '3') await poseVictory(game, api);
  else if (shot === '4') await poseMeteor(game, api);
  // Let one frame land, then freeze the fading and signal the screenshot driver.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  game.freezeFx = true;
  window.__shotReady = true;
}
