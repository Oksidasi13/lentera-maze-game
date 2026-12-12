// Drawing the lantern maze: stone lit by a flickering radius, explored
// corridors remembered dimly, a minimap that fills as you walk, and a HUD
// that keeps the run timed and counted.

import { WALL } from "./maze.js";
import { hashTile } from "./rng.js";

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const TILE = 46;

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  return `rgb(${r},${g},${b})`;
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

// How brightly the lantern lights a tile `dist` tiles away right now.
function lanternLight(game, dist) {
  const flicker = 1 + Math.sin(game.clock * 9.3) * 0.02 + Math.sin(game.clock * 23.7) * 0.015;
  const radius = game.lightRadius * flicker;
  if (dist >= radius) return 0;
  const fall = 1 - dist / radius;
  return Math.min(1, Math.pow(fall, 0.85) * 1.25);
}

function drawTile(ctx, game, x, y, px, py) {
  const { maze, palette, explored } = game;
  const i = y * maze.width + x;
  const dist = Math.hypot(x + 0.5 - game.player.px, y + 0.5 - game.player.py);
  const light = lanternLight(game, dist);
  const remembered = explored[i] === 1;
  if (light <= 0.004 && !remembered) return; // still darkness

  const memoryDim = remembered ? 0.52 : 0;
  const bright = Math.max(light, memoryDim);
  const variation = 0.92 + hashTile(x, y, game.level.seed) * 0.16;

  if (maze.tiles[i] === WALL) {
    ctx.fillStyle = shade(palette.wall, bright * variation);
    ctx.fillRect(px, py, TILE, TILE);
    // Lit top face gives the stone its height.
    ctx.fillStyle = shade(palette.wallTop, bright * variation);
    ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 12);
    ctx.fillStyle = shade(palette.wallEdge, bright);
    ctx.fillRect(px, py + TILE - 7, TILE, 7);
    if (hashTile(x * 3, y * 7, game.level.seed) > 0.72 && light > 0.1) {
      ctx.strokeStyle = `rgba(0,0,0,${0.35 * light})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px + 10 + variation * 14, py + 8);
      ctx.lineTo(px + 18 + variation * 10, py + 24);
      ctx.lineTo(px + 12 + variation * 16, py + 36);
      ctx.stroke();
    }
  } else {
    const base = (x + y) % 2 === 0 ? palette.floor : palette.floorAlt;
    ctx.fillStyle = shade(base, bright * variation);
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = `rgba(0,0,0,${0.28 * bright})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
    if (hashTile(x * 5, y * 11, game.level.seed) > 0.8 && light > 0.08) {
      ctx.fillStyle = `rgba(0,0,0,${0.22 * light})`;
      ctx.beginPath();
      ctx.ellipse(px + TILE * variation, py + TILE * (1 - variation * 0.7),
        7, 4, variation * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawExitGate(ctx, game, px, py) {
  const { palette } = game;
  const pulse = 0.75 + Math.sin(game.clock * 2.6) * 0.25;
  // Pillar of light so the way out is worth finding from down the corridor.
  const pillar = ctx.createLinearGradient(0, py - TILE * 3.2, 0, py + TILE);
  pillar.addColorStop(0, `rgba(${palette.glow},0)`);
  pillar.addColorStop(1, `rgba(${palette.glow},${0.34 * pulse})`);
  ctx.fillStyle = pillar;
  ctx.fillRect(px + TILE * 0.22, py - TILE * 3.2, TILE * 0.56, TILE * 4.2);

  const halo = ctx.createRadialGradient(
    px + TILE / 2, py + TILE / 2, 2, px + TILE / 2, py + TILE / 2, TILE * 1.5);
  halo.addColorStop(0, `rgba(${palette.glow},${0.55 * pulse})`);
  halo.addColorStop(1, `rgba(${palette.glow},0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(px - TILE, py - TILE, TILE * 3, TILE * 3);

  // Stone arch with a glowing doorway.
  ctx.fillStyle = shade(palette.wallTop, 0.95);
  ctx.fillRect(px + 2, py + 2, 9, TILE - 2);
  ctx.fillRect(px + TILE - 11, py + 2, 9, TILE - 2);
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + 12, TILE / 2 - 2, Math.PI, 0);
  ctx.lineTo(px + TILE - 2, py + 14);
  ctx.lineTo(px + 2, py + 14);
  ctx.closePath();
  ctx.fill();
  const door = ctx.createLinearGradient(0, py, 0, py + TILE);
  door.addColorStop(0, "#fff6d8");
  door.addColorStop(1, palette.accent);
  ctx.fillStyle = door;
  ctx.beginPath();
  ctx.arc(px + TILE / 2, py + 16, TILE / 2 - 11, Math.PI, 0);
  ctx.lineTo(px + TILE - 11, py + TILE);
  ctx.lineTo(px + 11, py + TILE);
  ctx.closePath();
  ctx.fill();
}

function drawGem(ctx, game, gem, px, py) {
  const bob = Math.sin(game.clock * 3 + gem.x * 1.7 + gem.y) * 3;
  const cx = px + TILE / 2, cy = py + TILE / 2 + bob;
  const halo = ctx.createRadialGradient(cx, cy, 1, cx, cy, 26);
  halo.addColorStop(0, "rgba(140,240,230,0.5)");
  halo.addColorStop(1, "rgba(140,240,230,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(cx - 26, cy - 26, 52, 52);
  ctx.fillStyle = game.palette.gem;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx + 9, cy - 2);
  ctx.lineTo(cx, cy + 13);
  ctx.lineTo(cx - 9, cy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx + 9, cy - 2);
  ctx.lineTo(cx - 9, cy - 2);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx, game, px, py) {
  const { player, palette } = game;
  const bob = player.moving ? Math.abs(Math.sin(game.clock * 11)) * 2.4 : Math.sin(game.clock * 2.2) * 0.8;
  const cx = px, cy = py - bob;

  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(px, py + 16, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cloak.
  const cloak = ctx.createLinearGradient(cx, cy - 20, cx, cy + 18);
  cloak.addColorStop(0, "#7a4a8c");
  cloak.addColorStop(1, "#45275c");
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 21);
  ctx.quadraticCurveTo(cx + 15, cy - 12, cx + 13, cy + 16);
  ctx.quadraticCurveTo(cx, cy + 20, cx - 13, cy + 16);
  ctx.quadraticCurveTo(cx - 15, cy - 12, cx, cy - 21);
  ctx.fill();

  // Hood and shadowed face.
  ctx.fillStyle = "#5d3670";
  ctx.beginPath();
  ctx.arc(cx, cy - 13, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1c1026";
  ctx.beginPath();
  ctx.arc(cx + player.facing * 2, cy - 11, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.arc(cx + player.facing * 2 - 2.6, cy - 12, 1.3, 0, Math.PI * 2);
  ctx.arc(cx + player.facing * 2 + 2.6, cy - 12, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // The lantern itself, swung out to one side.
  const sway = Math.sin(game.clock * (player.moving ? 7 : 2.4)) * 3;
  const lx = cx + player.facing * 17, ly = cy + 3 + sway * 0.4;
  ctx.strokeStyle = "#2c1c10";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx + player.facing * 8, cy - 2);
  ctx.lineTo(lx, ly - 8);
  ctx.stroke();
  ctx.fillStyle = "#3a2812";
  ctx.fillRect(lx - 6, ly - 9, 12, 4);
  ctx.fillRect(lx - 6, ly + 7, 12, 3);
  const flame = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, 13);
  flame.addColorStop(0, "#fff8e0");
  flame.addColorStop(0.45, palette.accent);
  flame.addColorStop(1, "rgba(255,140,40,0)");
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.arc(lx, ly, 13, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, game, camX, camY) {
  for (const p of game.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = `rgba(${p.rgb},${alpha * 0.9})`;
    ctx.beginPath();
    ctx.arc(p.x * TILE - camX, p.y * TILE - camY, p.size * alpha + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawWorld(ctx, game) {
  const { maze, palette, camera } = game;
  ctx.fillStyle = palette.fog;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const camX = camera.x * TILE - VIEW_W / 2;
  const camY = camera.y * TILE - VIEW_H / 2;
  const x0 = Math.max(0, Math.floor(camX / TILE));
  const y0 = Math.max(0, Math.floor(camY / TILE));
  const x1 = Math.min(maze.width - 1, Math.ceil((camX + VIEW_W) / TILE));
  const y1 = Math.min(maze.height - 1, Math.ceil((camY + VIEW_H) / TILE));

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      drawTile(ctx, game, x, y, x * TILE - camX, y * TILE - camY);
    }
  }

  // Click-to-move destination marker.
  if (game.routeTarget) {
    const mx = game.routeTarget.x * TILE - camX + TILE / 2;
    const my = game.routeTarget.y * TILE - camY + TILE / 2;
    ctx.strokeStyle = `rgba(${palette.glow},0.9)`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(mx, my, 11 + Math.sin(game.clock * 6) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const gem of game.gems) {
    if (gem.taken) continue;
    const dist = Math.hypot(gem.x + 0.5 - game.player.px, gem.y + 0.5 - game.player.py);
    if (lanternLight(game, dist) > 0.03) {
      drawGem(ctx, game, gem, gem.x * TILE - camX, gem.y * TILE - camY);
    }
  }

  const exitDist = Math.hypot(game.exit.x + 0.5 - game.player.px, game.exit.y + 0.5 - game.player.py);
  if (exitDist < game.lightRadius + 2.5 || game.explored[game.exit.y * maze.width + game.exit.x]) {
    drawExitGate(ctx, game, game.exit.x * TILE - camX, game.exit.y * TILE - camY);
  }

  drawParticles(ctx, game, camX, camY);
  drawPlayer(ctx, game, game.player.px * TILE - camX, game.player.py * TILE - camY);

  // Warm lantern wash over everything near the player.
  const playerScreenX = game.player.px * TILE - camX;
  const playerScreenY = game.player.py * TILE - camY;
  const wash = ctx.createRadialGradient(playerScreenX, playerScreenY, 40,
    playerScreenX, playerScreenY, game.lightRadius * TILE);
  wash.addColorStop(0, `rgba(${palette.glow},0.20)`);
  wash.addColorStop(0.55, `rgba(${palette.glow},0.07)`);
  wash.addColorStop(1, `rgba(${palette.glow},0)`);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Vignette to sink the edges back into dark.
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.34, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.86);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.62)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(10,8,20,0.78)";
  ctx.strokeStyle = "rgba(255,196,110,0.4)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

export function drawMinimap(ctx, game) {
  const { maze, palette, explored } = game;
  const scale = Math.min(252 / maze.width, 188 / maze.height);
  const w = maze.width * scale, h = maze.height * scale;
  const x = VIEW_W - w - 26, y = 24;
  panel(ctx, x - 12, y - 12, w + 24, h + 44);

  ctx.fillStyle = palette.accent;
  ctx.font = "600 13px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("MAP OF THE DEEP", x, y + h + 22);
  ctx.textAlign = "right";
  ctx.fillStyle = "#e8dcc4";
  ctx.fillText(`${Math.round(game.exploredShare * 100)}% explored`, x + w, y + h + 22);
  ctx.textAlign = "left";

  for (let ty = 0; ty < maze.height; ty++) {
    for (let tx = 0; tx < maze.width; tx++) {
      const i = ty * maze.width + tx;
      if (!explored[i]) continue;
      ctx.fillStyle = maze.tiles[i] === WALL ? palette.minimapWall : palette.minimapFloor;
      ctx.fillRect(x + tx * scale, y + ty * scale, Math.ceil(scale), Math.ceil(scale));
    }
  }

  // Gems you have seen, the gate's star, and you.
  ctx.fillStyle = palette.gem;
  for (const gem of game.gems) {
    if (gem.taken || !explored[gem.y * maze.width + gem.x]) continue;
    ctx.beginPath();
    ctx.arc(x + (gem.x + 0.5) * scale, y + (gem.y + 0.5) * scale, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const ex = x + (game.exit.x + 0.5) * scale;
  const ey = y + (game.exit.y + 0.5) * scale;
  ctx.fillStyle = "#ffd24d";
  ctx.strokeStyle = "rgba(255,210,77,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ex, ey, 7 + Math.sin(game.clock * 3.2) * 1.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const r = k % 2 === 0 ? 6 : 2.4;
    const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
    const sx = ex + Math.cos(a) * r, sy = ey + Math.sin(a) * r;
    if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x + game.player.px * scale, y + game.player.py * scale, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function drawHud(ctx, game) {
  const { palette } = game;
  panel(ctx, 24, 24, 322, 166);

  ctx.fillStyle = palette.accent;
  ctx.font = "700 25px Georgia, serif";
  ctx.fillText("LENTERA", 44, 58);
  ctx.fillStyle = "#cbbfa5";
  ctx.font = "italic 14.5px Georgia, serif";
  ctx.fillText(`Level ${game.levelIndex + 1} · ${game.level.name}`, 44, 80);

  ctx.font = "600 12.5px Georgia, serif";
  ctx.fillStyle = "#cbbfa5";
  ctx.fillText("TIME", 44, 104);
  ctx.fillText("STEPS", 140, 104);
  ctx.fillText("GEMS", 246, 104);
  ctx.font = "700 21px Georgia, serif";
  ctx.fillStyle = "#f2e7cf";
  ctx.fillText(formatTime(game.elapsed), 44, 126);
  ctx.fillText(String(game.steps), 140, 126);
  ctx.fillStyle = palette.gem;
  ctx.fillText(`◆ ${game.gemsTaken}/${game.gems.length}`, 246, 126);

  // Lantern oil: wrong turns cost light, gems feed it back.
  ctx.fillStyle = "#cbbfa5";
  ctx.font = "600 12.5px Georgia, serif";
  ctx.fillText("LANTERN OIL", 44, 152);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.roundRect(44, 159, 262, 11, 5);
  ctx.fill();
  const oilShare = Math.max(0, game.oil / game.level.oilSeconds);
  const oilGrad = ctx.createLinearGradient(44, 0, 306, 0);
  oilGrad.addColorStop(0, oilShare < 0.22 ? "#ff7a4d" : "#ff9d45");
  oilGrad.addColorStop(1, "#ffd24d");
  ctx.fillStyle = oilGrad;
  ctx.beginPath();
  ctx.roundRect(44, 159, Math.max(8, 262 * oilShare), 11, 5);
  ctx.fill();

  // Compass needle toward the gate.
  const angle = Math.atan2(game.exit.y + 0.5 - game.player.py, game.exit.x + 0.5 - game.player.px);
  ctx.save();
  ctx.translate(318, 104);
  ctx.rotate(angle);
  ctx.fillStyle = "#ffd24d";
  ctx.beginPath();
  ctx.moveTo(13, 0); ctx.lineTo(-7, -5.5); ctx.lineTo(-3, 0); ctx.lineTo(-7, 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#cbbfa5";
  ctx.font = "600 10.5px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("GATE", 318, 130);
  ctx.textAlign = "left";

  ctx.fillStyle = "rgba(232,220,196,0.82)";
  ctx.font = "14.5px Georgia, serif";
  ctx.fillText("WASD / arrows to walk · click a corridor to pathfind · R restart · M mute", 28, VIEW_H - 24);
}

export function drawBanner(ctx, game) {
  if (game.bannerT <= 0) return;
  const alpha = Math.min(1, game.bannerT / 0.6, (game.bannerMax - game.bannerT) / 0.4 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = "center";
  ctx.fillStyle = game.palette.accent;
  ctx.font = "700 44px Georgia, serif";
  ctx.shadowColor = "rgba(0,0,0,0.9)";
  ctx.shadowBlur = 18;
  ctx.fillText(game.bannerTitle, VIEW_W / 2, 196);
  ctx.fillStyle = "#f2e7cf";
  ctx.font = "italic 20px Georgia, serif";
  ctx.fillText(game.bannerSub, VIEW_W / 2, 230);
  ctx.restore();
  ctx.textAlign = "left";
}

function starsFor(game) {
  let stars = 1;
  if (game.steps <= game.parSteps * 1.6) stars++;
  if (game.elapsed <= game.parSeconds && game.gemsTaken >= Math.ceil(game.gems.length / 2)) stars++;
  return stars;
}

export function drawWinScreen(ctx, game) {
  ctx.fillStyle = "rgba(6,4,14,0.72)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 560, h = 430, x = (VIEW_W - w) / 2, y = (VIEW_H - h) / 2;
  panel(ctx, x, y, w, h);

  ctx.textAlign = "center";
  ctx.fillStyle = game.palette.accent;
  ctx.font = "700 40px Georgia, serif";
  ctx.fillText(game.isFinalLevel ? "THE DEEP IS LIT" : "GATE REACHED", VIEW_W / 2, y + 74);
  ctx.fillStyle = "#cbbfa5";
  ctx.font = "italic 18px Georgia, serif";
  ctx.fillText(`Level ${game.levelIndex + 1} · ${game.level.name} complete`, VIEW_W / 2, y + 104);

  const stars = starsFor(game);
  ctx.font = "52px Georgia, serif";
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < stars ? "#ffd24d" : "rgba(255,255,255,0.18)";
    ctx.fillText("★", VIEW_W / 2 + (i - 1) * 74, y + 176);
  }

  ctx.font = "600 21px Georgia, serif";
  ctx.fillStyle = "#f2e7cf";
  const rows = [
    [`Time`, `${formatTime(game.elapsed)}  (par ${formatTime(game.parSeconds)})`],
    [`Steps`, `${game.steps}  (shortest ${game.parSteps})`],
    [`Gems`, `${game.gemsTaken} of ${game.gems.length}`],
    [`Map explored`, `${Math.round(game.exploredShare * 100)}%`],
    [`Oil left`, `${Math.max(0, Math.round(game.oil))}s of light`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 226 + i * 34;
    ctx.textAlign = "left";
    ctx.fillStyle = "#cbbfa5";
    ctx.fillText(label, x + 92, ry);
    ctx.textAlign = "right";
    ctx.fillStyle = "#f2e7cf";
    ctx.fillText(value, x + w - 92, ry);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = game.palette.accent;
  ctx.font = "700 20px Georgia, serif";
  ctx.fillText(
    game.isFinalLevel ? "Press Enter to walk the deep again" : "Press Enter for the next depth",
    VIEW_W / 2, y + h - 30);
  ctx.textAlign = "left";
}
