// Emberfall Tactics — main loop, turn flow and HUD. Wires state, combat,
// enemy AI, rendering and input together; nothing here draws a sprite.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, OBJECTIVE } from './config.js';
import {
  createGame, currentUnit, aliveUnits, unitAt, startRound, log,
  floatText, showBanner, checkEnd,
} from './state.js';
import { moveRange, findPath } from './pathfind.js';
import { resolveAttack, useAbility, hitChance, expectedDamage } from './combat.js';
import { takeFiendTurn } from './ai.js';
import { render } from './render.js';
import { handleClick, handleHover, tileFromEvent } from './input.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
const game = createGame(seedParam ? Number(seedParam) : undefined);
window.__game = game;

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function unitChip(u) {
  const cur = currentUnit(game);
  const active = cur && cur.id === u.id;
  return `<span class="chip ${u.side} ${active ? 'active' : ''} ${u.alive ? '' : 'dead'}" title="${u.name} — ${u.cls}">
    <i style="background:${u.color}"></i>${u.name} <b>${u.hp}</b></span>`;
}

export function refreshHUD() {
  const cur = currentUnit(game);
  $('round').textContent = `Round ${game.round}`;
  $('phase').textContent =
    game.result === 'victory' ? 'Victory!' :
    game.result === 'defeat' ? 'Defeat' :
    game.phase === 'enemy' ? 'Enemy turn — the fiends advance' :
    cur ? `${cur.name}'s turn — ${cur.cls}` : '—';
  $('objective').textContent = OBJECTIVE;
  $('order').innerHTML = game.order.map(unitChip).join('');
  const heroes = aliveUnits(game, 'hero').length;
  const fiends = aliveUnits(game, 'fiend').length;
  $('score').textContent = `Heroes ${heroes} · Fiends ${fiends} · Kills ${game.stats.kills}`;
  $('log').innerHTML = game.log.slice(0, 9)
    .map((e) => `<div class="logline ${e.kind}">R${e.round} — ${e.text}</div>`).join('');

  const sel = game.units.find((u) => u.id === game.selectedId && u.alive);
  const card = $('unit-card');
  if (sel) {
    const t = sel;
    const [lo, hi] = [t.damage[0], t.damage[1]];
    card.innerHTML = `
      <div class="card-name" style="border-left:6px solid ${t.color}">${t.name} <span>${t.cls} · ${t.side === 'hero' ? 'Hero' : 'Fiend'}</span></div>
      <div class="hpbar"><i style="width:${(t.hp / t.maxHp) * 100}%;background:${t.hp / t.maxHp > 0.5 ? '#4ade80' : '#ef4444'}"></i><em>${t.hp} / ${t.maxHp} HP</em></div>
      <div class="stats">Move ${t.move} · Range ${t.rangeMin}–${t.rangeMax} · Damage ${lo}–${hi} · Hit ${t.hit}% · Armor ${t.armor + (t.guard ?? 0)} · Speed ${t.speed}</div>
      ${t.ability ? `<button id="ability-btn" ${t.abilityCd > 0 || t.acted || t.side !== 'hero' ? 'disabled' : ''}>${t.ability.name}${t.abilityCd > 0 ? ` (${t.abilityCd})` : ''} — ${t.ability.desc}</button>` : ''}
      <div class="flags">${t.moved ? 'Moved ✓' : 'Move ready'} · ${t.acted ? 'Acted ✓' : 'Action ready'}</div>`;
    const ab = $('ability-btn');
    if (ab) ab.onclick = () => {
      if (t.ability.id === 'shieldwall') {
        useAbility(game, t, t.x, t.y);
        afterAction();
      } else {
        game.abilityTarget = t.ability.id;
        log(game, `${t.name}: choose a target tile for ${t.ability.name}.`, 'info');
        refreshHUD();
      }
    };
  } else {
    card.innerHTML = `<div class="card-name">No unit selected</div>
      <div class="stats">Click a hero to see move range (blue) and attack range (red). Click an enemy in range to attack — hover first to preview damage.</div>`;
  }

  // Damage preview line.
  const pv = $('preview');
  if (game.preview) {
    const target = game.units.find((u) => u.id === game.preview.targetId);
    if (target && cur) {
      const [lo, hi] = expectedDamage(cur, target);
      pv.textContent = `Preview: ${cur.name} → ${target.name} — ${hitChance(game, cur, target)}% hit, ${lo}–${hi} damage`;
      pv.style.display = 'block';
    } else pv.style.display = 'none';
  } else pv.style.display = 'none';

  $('end-turn').disabled = game.phase !== 'player' || !cur || cur.side !== 'hero' || !!game.result;
}

// Move a unit with a short slide animation.
export async function moveUnit(g, unit, tx, ty) {
  const path = findPath(g, unit, tx, ty);
  if (!path) return false;
  for (const [sx, sy] of path) {
    unit.px = sx;
    unit.py = sy;
    await wait(90);
  }
  unit.x = tx;
  unit.y = ty;
  unit.px = tx;
  unit.py = ty;
  unit.moved = true;
  return true;
}

async function moveHero(g, unit, x, y) {
  await moveUnit(g, unit, x, y);
  refreshHUD();
}

function attack(g, attacker, target) {
  resolveAttack(g, attacker, target);
  attacker.acted = true;
  afterAction();
}

function afterAction() {
  game.selectedId = null;
  game.abilityTarget = null;
  refreshHUD();
  const cur = currentUnit(game);
  if (cur && cur.side === 'hero' && cur.moved && cur.acted) {
    setTimeout(() => advanceTurn(), 350);
  } else {
    refreshHUD();
  }
}

export function advanceTurn() {
  if (game.result || game.shotMode) return;
  game.turnIndex++;
  if (game.turnIndex >= game.order.length) {
    game.round++;
    startRound(game);
    log(game, `— Round ${game.round} begins —`, 'info');
  }
  const cur = currentUnit(game);
  if (!cur || !cur.alive) {
    advanceTurn();
    return;
  }
  if (cur.side === 'hero') {
    game.phase = 'player';
    game.selectedId = cur.id;
    showBanner(game, `${cur.name}'s turn`, `${cur.cls} — move, then strike`);
    refreshHUD();
  } else {
    game.phase = 'enemy';
    game.selectedId = null;
    refreshHUD();
    runEnemyTurn(cur);
  }
}

async function runEnemyTurn(unit) {
  if (game.aiBusy || game.shotMode) return;
  game.aiBusy = true;
  await takeFiendTurn(game, unit, moveUnit, wait);
  game.aiBusy = false;
  if (game.shotMode) return;
  refreshHUD();
  if (!game.result) advanceTurn();
}

function endTurn() {
  const cur = currentUnit(game);
  if (!cur || cur.side !== 'hero' || game.phase !== 'player') return;
  cur.moved = true;
  cur.acted = true;
  log(game, `${cur.name} waits.`, 'info');
  advanceTurn();
}

function loop() {
  // Animate floats and effects, ease unit positions toward their tiles.
  // Screenshot poses freeze the fading so the posed moment is what is captured.
  if (!game.freezeFx) {
    for (const f of game.floats) f.life -= 0.016;
    game.floats = game.floats.filter((f) => f.life > 0);
    for (const e of game.effects) e.life -= 0.03;
    game.effects = game.effects.filter((e) => e.life > 0);
    if (game.banner) {
      game.banner.life -= 0.004;
      if (game.banner.life <= 0) game.banner = null;
    }
  }
  for (const u of game.units) {
    u.px += (u.x - u.px) * 0.25;
    u.py += (u.y - u.py) * 0.25;
  }
  render(ctx, game);
  requestAnimationFrame(loop);
}

function init() {
  canvas.width = BOARD_X * 2 + COLS * TILE;
  canvas.height = BOARD_Y * 2 + ROWS * TILE;
  // A screenshot pose (?shot=) freezes the live turn flow from the first
  // frame, so no enemy AI runs before the pose is placed.
  if (params.get('shot')) game.shotMode = true;
  startRound(game);
  const first = currentUnit(game);
  if (first) {
    if (first.side === 'fiend') {
      game.phase = 'enemy';
      showBanner(game, 'Emberfall Tactics', 'Hold the ridge — defeat every fiend');
      log(game, 'The fiends crest the ridge. Hold the line!', 'info');
      refreshHUD();
      if (!game.shotMode) runEnemyTurn(first);
    } else {
      game.selectedId = first.id;
      showBanner(game, 'Emberfall Tactics', 'Hold the ridge — defeat every fiend');
      log(game, 'The fiends crest the ridge. Hold the line!', 'info');
    }
  }
  canvas.addEventListener('mousemove', (ev) => {
    handleHover(game, tileFromEvent(canvas, ev), { refresh: refreshHUD });
  });
  canvas.addEventListener('mouseleave', () => {
    game.hover = null;
    game.preview = null;
    refreshHUD();
  });
  canvas.addEventListener('click', (ev) => {
    handleClick(game, tileFromEvent(canvas, ev), {
      selectHero: () => {},
      moveHero,
      attack,
      useAbility: (g, u, x, y) => useAbility(g, u, x, y),
      afterAction,
      refresh: refreshHUD,
    });
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.code === 'Space') {
      ev.preventDefault();
      endTurn();
    } else if (ev.code === 'Escape') {
      game.selectedId = null;
      game.abilityTarget = null;
      refreshHUD();
    } else if (ev.code === 'Tab') {
      ev.preventDefault();
      const heroes = aliveUnits(game, 'hero');
      const cur = currentUnit(game);
      const idx = heroes.findIndex((h) => cur && h.id === cur.id);
      const next = heroes[(idx + 1) % heroes.length];
      if (next) {
        game.selectedId = next.id;
        refreshHUD();
      }
    }
  });
  $('end-turn').addEventListener('click', endTurn);
  $('restart').addEventListener('click', () => location.reload());
  refreshHUD();
  loop();
  // Screenshot poses (see shots.js) run after the first frame.
  import('./shots.js').then((m) => m.applyShot(game, { refreshHUD, moveUnit, wait, advanceTurn, afterAction }));
  checkEnd(game);
}

init();
