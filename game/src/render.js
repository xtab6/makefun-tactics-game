// Canvas rendering: terrain, ranges, units as drawn sprites, damage
// numbers, effects and banners. No images — every pixel is drawn here.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y } from './config.js';
import { terrainAt, currentUnit, aliveUnits } from './state.js';
import { moveRange, attackTiles } from './pathfind.js';

const TERRAIN_FILL = {
  '.': ['#6b8e4e', '#648549'],
  F: ['#2f5d33', '#2a5230'],
  H: ['#9c8a5a', '#94814f'],
  L: ['#431407', '#3a1006'],
};

function tileCenter(x, y) {
  return [BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2];
}

function drawTerrain(ctx, game) {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const key = game.map[y][x];
      const [a, b] = TERRAIN_FILL[key];
      ctx.fillStyle = (x + y) % 2 === 0 ? a : b;
      ctx.fillRect(BOARD_X + x * TILE, BOARD_Y + y * TILE, TILE, TILE);
      const cx = BOARD_X + x * TILE;
      const cy = BOARD_Y + y * TILE;
      if (key === 'F') {
        ctx.fillStyle = '#1d3d24';
        ctx.beginPath();
        ctx.moveTo(cx + 31, cy + 12);
        ctx.lineTo(cx + 48, cy + 42);
        ctx.lineTo(cx + 14, cy + 42);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.moveTo(cx + 31, cy + 20);
        ctx.lineTo(cx + 42, cy + 38);
        ctx.lineTo(cx + 20, cy + 38);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#7c4a21';
        ctx.fillRect(cx + 28, cy + 42, 6, 10);
      } else if (key === 'H') {
        ctx.fillStyle = '#6b5d3a';
        ctx.beginPath();
        ctx.moveTo(cx + 10, cy + 50);
        ctx.lineTo(cx + 31, cy + 16);
        ctx.lineTo(cx + 52, cy + 50);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#d9c48a';
        ctx.beginPath();
        ctx.moveTo(cx + 31, cy + 16);
        ctx.lineTo(cx + 42, cy + 34);
        ctx.lineTo(cx + 20, cy + 34);
        ctx.closePath();
        ctx.fill();
      } else if (key === 'L') {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(cx + 14, cy + 34);
        ctx.lineTo(cx + 26, cy + 26);
        ctx.lineTo(cx + 38, cy + 36);
        ctx.lineTo(cx + 50, cy + 28);
        ctx.lineTo(cx + 50, cy + 36);
        ctx.lineTo(cx + 38, cy + 44);
        ctx.lineTo(cx + 26, cy + 34);
        ctx.lineTo(cx + 14, cy + 42);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, TILE - 1, TILE - 1);
    }
  }
}

function drawRanges(ctx, game) {
  const sel = game.units.find((u) => u.id === game.selectedId && u.alive);
  if (!sel || sel.side !== 'hero' || game.phase !== 'player') return;
  if (!sel.moved) {
    ctx.fillStyle = 'rgba(59,130,246,0.30)';
    for (const key of moveRange(game, sel).keys()) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (!sel.acted) {
    ctx.fillStyle = 'rgba(239,68,68,0.22)';
    for (const [x, y] of attackTiles(game, sel)) {
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
    }
    ctx.strokeStyle = 'rgba(239,68,68,0.55)';
    ctx.lineWidth = 2;
    for (const [x, y] of attackTiles(game, sel)) {
      ctx.strokeRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
    }
  }
  const [cx, cy] = tileCenter(sel.x, sel.y);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.strokeRect(BOARD_X + sel.x * TILE + 2, BOARD_Y + sel.y * TILE + 2, TILE - 4, TILE - 4);
  void cx;
  void cy;
}

function drawUnit(ctx, u) {
  const [cx, cy] = tileCenter(u.px, u.py);
  const spent = u.moved && u.acted;
  ctx.save();
  if (spent) ctx.globalAlpha = 0.55;
  // Team ring.
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fillStyle = u.side === 'hero' ? 'rgba(59,130,246,0.25)' : 'rgba(239,68,68,0.25)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = u.side === 'hero' ? '#93c5fd' : '#fca5a5';
  ctx.stroke();
  // Sprite by class — distinct silhouettes.
  ctx.fillStyle = u.color;
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 2;
  if (u.type === 'vanguard') {
    roundRect(ctx, cx - 13, cy - 14, 26, 28, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 13, cy + 2, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#dbeafe';
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 14, cy - 18);
    ctx.lineTo(cx + 22, cy + 12);
    ctx.stroke();
  } else if (u.type === 'ranger') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 18);
    ctx.lineTo(cx + 14, cy + 12);
    ctx.lineTo(cx - 14, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx + 8, cy, 12, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else if (u.type === 'embermage') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 18);
    ctx.lineTo(cx + 12, cy + 12);
    ctx.lineTo(cx - 12, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 14);
    ctx.lineTo(cx - 16, cy + 14);
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 18, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (u.type === 'cleric') {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = u.color;
    ctx.fillRect(cx - 2, cy - 9, 4, 18);
    ctx.fillRect(cx - 8, cy - 3, 16, 4);
  } else if (u.type === 'hound') {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 8);
    ctx.lineTo(cx - 16, cy - 18);
    ctx.lineTo(cx - 6, cy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy - 8);
    ctx.lineTo(cx + 16, cy - 18);
    ctx.lineTo(cx + 6, cy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fecaca';
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 1, 2, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy - 1, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (u.type === 'archer') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx + 13, cy + 12);
    ctx.lineTo(cx - 13, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx - 10, cy, 12, -Math.PI / 2, Math.PI / 2, true);
    ctx.stroke();
  } else if (u.type === 'brute') {
    roundRect(ctx, cx - 16, cy - 16, 32, 32, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 14);
    ctx.lineTo(cx - 20, cy - 24);
    ctx.lineTo(cx - 6, cy - 16);
    ctx.closePath();
    ctx.fillStyle = '#e5e7eb';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 14, cy - 14);
    ctx.lineTo(cx + 20, cy - 24);
    ctx.lineTo(cx + 6, cy - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath();
    ctx.arc(cx - 6, cy - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + 6, cy - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // HP bar.
  const w = 40;
  const ratio = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(cx - w / 2, cy - 32, w, 6);
  ctx.fillStyle = ratio > 0.5 ? '#4ade80' : ratio > 0.25 ? '#facc15' : '#ef4444';
  ctx.fillRect(cx - w / 2, cy - 32, w * ratio, 6);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${u.hp}/${u.maxHp}`, cx, cy - 35);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function render(ctx, game) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#1a2410';
  ctx.fillRect(0, 0, W, H);
  drawTerrain(ctx, game);
  drawRanges(ctx, game);
  // Hover tile.
  if (game.hover) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X + game.hover[0] * TILE + 1, BOARD_Y + game.hover[1] * TILE + 1, TILE - 2, TILE - 2);
  }
  for (const u of aliveUnits(game)) drawUnit(ctx, u);
  // Effects.
  for (const e of game.effects) {
    const [cx, cy] = tileCenter(e.x, e.y);
    if (e.kind === 'slash') {
      ctx.strokeStyle = `rgba(255,255,255,${e.life})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy - 14);
      ctx.lineTo(cx + 18, cy + 14);
      ctx.moveTo(cx - 18, cy + 14);
      ctx.lineTo(cx + 18, cy - 14);
      ctx.stroke();
    } else if (e.kind === 'burst') {
      ctx.fillStyle = `rgba(249,115,22,${0.5 * e.life})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 30 * (1.6 - e.life * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Floating damage numbers.
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px sans-serif';
  for (const f of game.floats) {
    const [cx, cy] = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.min(1, f.life + 0.2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, cx, cy - 38 - (1 - f.life) * 26);
    ctx.globalAlpha = 1;
  }
  // Current-turn marker.
  const cur = currentUnit(game);
  if (cur && game.phase !== 'over') {
    const [cx] = tileCenter(cur.px, cur.py);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(cx - 7, BOARD_Y + cur.py * TILE - 8);
    ctx.lineTo(cx + 7, BOARD_Y + cur.py * TILE - 8);
    ctx.lineTo(cx, BOARD_Y + cur.py * TILE + 2);
    ctx.closePath();
    ctx.fill();
  }
  // Banner: a top strip while the battle runs (so the board stays visible),
  // a full centre overlay once the map has ended.
  if (game.banner && game.banner.life > 0) {
    const alpha = Math.min(1, game.banner.life * 1.5);
    if (game.result) {
      ctx.fillStyle = `rgba(0,0,0,${0.55 * alpha})`;
      ctx.fillRect(0, H / 2 - 64, W, 128);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(game.banner.text, W / 2, H / 2 - 6);
      if (game.banner.sub) {
        ctx.font = '16px sans-serif';
        ctx.fillStyle = `rgba(255,255,255,${0.85 * alpha})`;
        ctx.fillText(game.banner.sub, W / 2, H / 2 + 26);
      }
    } else {
      ctx.fillStyle = `rgba(0,0,0,${0.6 * alpha})`;
      ctx.fillRect(0, 0, W, 54);
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(game.banner.text, W / 2, 24);
      if (game.banner.sub) {
        ctx.font = '13px sans-serif';
        ctx.fillStyle = `rgba(255,255,255,${0.85 * alpha})`;
        ctx.fillText(game.banner.sub, W / 2, 44);
      }
    }
  }
}
