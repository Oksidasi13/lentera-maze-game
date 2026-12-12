// LENTERA — The Lantern Maze. Carry a lantern through five dark stone
// mazes: light reveals the corridors near you, the map remembers where you
// have been, gems feed the oil, and a glowing gate waits at the far end of
// the longest walk. Every run is timed and counted.

import { carveMaze, deadEnds, farthestTile, findRoute, isFloor } from "./maze.js";
import { LEVELS, levelAt } from "./levels.js";
import { makeRng, shuffleWith } from "./rng.js";
import { attachInput } from "./input.js";
import {
  playBump, playGateBell, playGem, playOilWarning, playStep, toggleMute,
} from "./audio.js";
import {
  TILE, VIEW_H, VIEW_W, drawBanner, drawHud, drawMinimap, drawWinScreen, drawWorld,
} from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

function fitCanvasToWindow() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener("resize", fitCanvasToWindow);
fitCanvasToWindow();

const WALK_SPEED = 5.4; // tiles per second

const game = {
  clock: 0,
  state: "playing", // playing | won
  levelIndex: 0,
  level: levelAt(0),
  palette: levelAt(0).palette,
  maze: null,
  explored: null,
  exploredShare: 0,
  exit: { x: 1, y: 1 },
  gems: [],
  gemsTaken: 0,
  player: { x: 1, y: 1, px: 1.5, py: 1.5, facing: 1, moving: false },
  camera: { x: 1.5, y: 1.5 },
  route: [],
  routeTarget: null,
  heldDir: null,
  elapsed: 0,
  steps: 0,
  oil: 0,
  oilWarned: false,
  lightRadius: 5.6,
  parSteps: 0,
  parSeconds: 0,
  particles: [],
  bannerTitle: "",
  bannerSub: "",
  bannerT: 0,
  bannerMax: 1,
  isFinalLevel: false,
  totals: { time: 0, steps: 0, gems: 0 },
};

function showBanner(title, sub, seconds = 3.2) {
  game.bannerTitle = title;
  game.bannerSub = sub;
  game.bannerT = seconds;
  game.bannerMax = seconds;
}

function scatterGems(level, maze, start, exit) {
  const rng = makeRng(level.seed * 7 + 13);
  const ends = shuffleWith(rng, deadEnds(maze))
    .filter((t) => !(t.x === start.x && t.y === start.y) && !(t.x === exit.x && t.y === exit.y));
  const gems = ends.slice(0, level.gems).map((t) => ({ x: t.x, y: t.y, taken: false }));
  // Any shortfall goes to far-flung floor tiles instead.
  let guard = 0;
  while (gems.length < level.gems && guard++ < 4000) {
    const x = 1 + Math.floor(rng() * (maze.width - 2));
    const y = 1 + Math.floor(rng() * (maze.height - 2));
    if (!isFloor(maze, x, y)) continue;
    if (gems.some((g) => g.x === x && g.y === y)) continue;
    if ((x === start.x && y === start.y) || (x === exit.x && y === exit.y)) continue;
    gems.push({ x, y, taken: false });
  }
  return gems;
}

function startLevel(index) {
  const level = levelAt(index);
  const maze = carveMaze(level.cellsWide, level.cellsHigh, level.seed);
  const start = { x: 1, y: 1 };
  const exit = farthestTile(maze, start.x, start.y);

  game.levelIndex = index;
  game.level = level;
  game.palette = level.palette;
  game.maze = maze;
  game.explored = new Uint8Array(maze.width * maze.height);
  game.exploredShare = 0;
  game.exit = { x: exit.x, y: exit.y };
  game.gems = scatterGems(level, maze, start, exit);
  game.gemsTaken = 0;
  game.player = { x: start.x, y: start.y, px: start.x + 0.5, py: start.y + 0.5, facing: 1, moving: false };
  game.camera = { x: start.x + 0.5, y: start.y + 0.5 };
  game.route = [];
  game.routeTarget = null;
  game.elapsed = 0;
  game.steps = 0;
  game.oil = level.oilSeconds;
  game.oilWarned = false;
  game.parSteps = exit.dist;
  game.parSeconds = Math.round(exit.dist / WALK_SPEED * 1.9);
  game.particles = [];
  game.state = "playing";
  game.isFinalLevel = index === LEVELS.length - 1;
  markExplored();
  showBanner(`Level ${index + 1} — ${level.name}`,
    "Follow the compass. The gate glows at the far end of the dark.");
}

function markExplored() {
  const { maze, player } = game;
  const r = Math.ceil(game.lightRadius);
  let changed = false;
  for (let y = Math.floor(player.py) - r; y <= Math.floor(player.py) + r; y++) {
    for (let x = Math.floor(player.px) - r; x <= Math.floor(player.px) + r; x++) {
      if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) continue;
      if (Math.hypot(x + 0.5 - player.px, y + 0.5 - player.py) > game.lightRadius * 0.82) continue;
      const i = y * maze.width + x;
      if (!game.explored[i]) { game.explored[i] = 1; changed = true; }
    }
  }
  if (changed) {
    let seen = 0;
    for (const v of game.explored) seen += v;
    game.exploredShare = seen / game.explored.length;
  }
}

function spawnParticles(x, y, rgb, count, speed = 1.6) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.7,
      life: 0.7 + Math.random() * 0.8,
      maxLife: 1.5,
      size: 2.6 + Math.random() * 2.6,
      rgb,
    });
  }
}

function arriveAtTile(x, y) {
  game.steps++;
  playStep();
  const gem = game.gems.find((g) => !g.taken && g.x === x && g.y === y);
  if (gem) {
    gem.taken = true;
    game.gemsTaken++;
    game.oil = Math.min(game.level.oilSeconds, game.oil + 18);
    playGem();
    spawnParticles(x + 0.5, y + 0.5, "140,240,230", 16);
  }
  if (x === game.exit.x && y === game.exit.y) {
    game.state = "won";
    game.totals.time += game.elapsed;
    game.totals.steps += game.steps;
    game.totals.gems += game.gemsTaken;
    playGateBell();
    spawnParticles(x + 0.5, y + 0.5, "255,210,90", 70, 2.6);
  }
}

// One tile of walking at a time, tweened smoothly; holding a key or a
// clicked route queues the next tile the moment the last one lands.
function updatePlayer(dt) {
  const p = game.player;
  const targetX = p.x + 0.5, targetY = p.y + 0.5;
  const dx = targetX - p.px, dy = targetY - p.py;
  const dist = Math.hypot(dx, dy);
  const stride = WALK_SPEED * dt;

  if (dist > 0.001) {
    p.moving = true;
    const move = Math.min(stride, dist);
    p.px += (dx / dist) * move;
    p.py += (dy / dist) * move;
    if (Math.hypot(targetX - p.px, targetY - p.py) <= 0.001) {
      p.px = targetX; p.py = targetY;
      arriveAtTile(p.x, p.y);
    }
    return;
  }

  p.moving = false;
  if (game.state !== "playing") return;

  let next = null;
  if (game.route.length > 0) {
    next = game.route.shift();
    if (game.route.length === 0) game.routeTarget = null;
  } else if (game.heldDir) {
    const nx = p.x + game.heldDir.dx, ny = p.y + game.heldDir.dy;
    if (isFloor(game.maze, nx, ny)) next = { x: nx, y: ny };
    else if (!game.bumpCooldown || game.clock > game.bumpCooldown) {
      playBump();
      game.bumpCooldown = game.clock + 0.35;
    }
  }
  if (next) {
    if (next.x !== p.x) p.facing = next.x > p.x ? 1 : -1;
    p.x = next.x;
    p.y = next.y;
    p.moving = true;
  }
}

function update(dt) {
  game.clock += dt;
  if (game.bannerT > 0) game.bannerT -= dt;

  if (game.state === "playing") {
    game.elapsed += dt;
    game.oil -= dt;
    if (game.oil < game.level.oilSeconds * 0.18 && !game.oilWarned) {
      game.oilWarned = true;
      playOilWarning();
      showBanner("The lantern gutters…", "Find a gem to feed the flame, or walk by ember-light.", 2.6);
    }
    // Oil is light: full tank, wide radius; empty, a close ember glow.
    const oilShare = Math.max(0, game.oil / game.level.oilSeconds);
    game.lightRadius = 2.7 + oilShare * 3.1;
  }

  updatePlayer(dt);
  markExplored();

  // The gate sheds motes of light whether you are near or not.
  if (Math.random() < dt * 14) {
    spawnParticles(game.exit.x + 0.5 + (Math.random() - 0.5) * 0.7,
      game.exit.y + 0.9, "255,210,90", 1, 0.35);
  }
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy -= 0.55 * dt; // embers rise
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);

  // Camera glides after the lantern, clamped so the maze edge stays framed.
  const ease = 1 - Math.pow(0.0018, dt);
  game.camera.x += (game.player.px - game.camera.x) * ease;
  game.camera.y += (game.player.py - game.camera.y) * ease;
  const halfW = VIEW_W / TILE / 2, halfH = VIEW_H / TILE / 2;
  game.camera.x = game.maze.width <= halfW * 2
    ? game.maze.width / 2
    : Math.max(halfW, Math.min(game.maze.width - halfW, game.camera.x));
  game.camera.y = game.maze.height <= halfH * 2
    ? game.maze.height / 2
    : Math.max(halfH, Math.min(game.maze.height - halfH, game.camera.y));
}

function draw() {
  drawWorld(ctx, game);
  drawMinimap(ctx, game);
  drawHud(ctx, game);
  drawBanner(ctx, game);
  if (game.state === "won") drawWinScreen(ctx, game);
}

attachInput(canvas, {
  onDirection(dir) {
    game.heldDir = dir;
    if (dir) { game.route = []; game.routeTarget = null; }
  },
  onClickTile(screenX, screenY) {
    if (game.state !== "playing") return;
    const worldX = Math.floor((screenX - VIEW_W / 2) / TILE + game.camera.x);
    const worldY = Math.floor((screenY - VIEW_H / 2) / TILE + game.camera.y);
    const route = findRoute(game.maze, game.player.x, game.player.y, worldX, worldY);
    if (route && route.length > 0) {
      game.route = route;
      game.routeTarget = { x: worldX, y: worldY };
    }
  },
  onRestart() {
    if (game.state === "playing") startLevel(game.levelIndex);
  },
  onMute() {
    showBanner(toggleMute() ? "Sound off" : "Sound on", "", 1.2);
  },
  onContinue() {
    if (game.state !== "won") return;
    if (game.isFinalLevel) {
      game.totals = { time: 0, steps: 0, gems: 0 };
      startLevel(0);
    } else {
      startLevel(game.levelIndex + 1);
    }
  },
});

// Staging for screenshots and demos: ?level=2&walk=0.45 walks that share of
// the honest route to the gate before the first frame settles, ?win=1
// finishes the level. The rendering is always the game's own.
function stageFromUrl() {
  const params = new URLSearchParams(location.search);
  const level = Number(params.get("level") || 0);
  startLevel(Number.isFinite(level) ? level : 0);
  const walkShare = Number(params.get("walk") || 0);
  if (walkShare > 0) {
    const route = findRoute(game.maze, game.player.x, game.player.y, game.exit.x, game.exit.y) || [];
    const stepsToWalk = Math.floor(route.length * Math.min(1, walkShare));
    // Detour through a gem or two so the HUD shows a run in progress.
    for (let i = 0; i < stepsToWalk; i++) {
      const tile = route[i];
      game.player.x = tile.x;
      game.player.y = tile.y;
      game.player.px = tile.x + 0.5;
      game.player.py = tile.y + 0.5;
      game.steps++;
      const gem = game.gems.find((g) => !g.taken && g.x === tile.x && g.y === tile.y);
      if (gem) { gem.taken = true; game.gemsTaken++; }
      markExplored();
    }
    // A real run detours for gems; credit the ones the explored map reached.
    for (const gem of game.gems) {
      if (game.gemsTaken >= 2) break;
      if (!gem.taken && game.explored[gem.y * game.maze.width + gem.x]) {
        gem.taken = true;
        game.gemsTaken++;
        game.steps += 14;
      }
    }
    game.elapsed = stepsToWalk / WALK_SPEED * 1.45 + game.gemsTaken * 4;
    game.oil = game.level.oilSeconds - game.elapsed * 0.82 + game.gemsTaken * 18;
    game.camera.x = game.player.px;
    game.camera.y = game.player.py;
    game.bannerT = 0;
  }
  if (params.get("win") === "1") {
    game.player.x = game.exit.x;
    game.player.y = game.exit.y;
    game.player.px = game.exit.x + 0.5;
    game.player.py = game.exit.y + 0.5;
    game.camera.x = game.player.px;
    game.camera.y = game.player.py;
    markExplored();
    game.state = "won";
    game.bannerT = 0;
    spawnParticles(game.exit.x + 0.5, game.exit.y + 0.5, "255,210,90", 60, 2.4);
  }
}

stageFromUrl();

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
