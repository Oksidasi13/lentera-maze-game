// Maze carving and route-finding. A maze is a tile grid: 1 is stone wall,
// 0 is open floor. Cells live on odd coordinates, walls between them are
// knocked through by a recursive backtracker, then a few extra loops are
// opened so a wrong turn is a detour rather than a dead sentence.

import { makeRng, shuffleWith } from "./rng.js";

export const WALL = 1;
export const FLOOR = 0;

const DIRS = [
  { dx: 1, dy: 0 }, { dx: -1, dy: 0 },
  { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
];

export function carveMaze(cellsWide, cellsHigh, seed) {
  const rng = makeRng(seed);
  const width = cellsWide * 2 + 1;
  const height = cellsHigh * 2 + 1;
  const tiles = new Uint8Array(width * height).fill(WALL);
  const at = (x, y) => y * width + x;

  const visited = new Uint8Array(cellsWide * cellsHigh);
  const stack = [{ cx: 0, cy: 0 }];
  visited[0] = 1;
  tiles[at(1, 1)] = FLOOR;

  while (stack.length > 0) {
    const { cx, cy } = stack[stack.length - 1];
    const neighbours = shuffleWith(rng, DIRS)
      .map((d) => ({ cx: cx + d.dx, cy: cy + d.dy, dx: d.dx, dy: d.dy }))
      .filter((n) => n.cx >= 0 && n.cy >= 0 && n.cx < cellsWide && n.cy < cellsHigh
        && !visited[n.cy * cellsWide + n.cx]);
    if (neighbours.length === 0) { stack.pop(); continue; }
    const next = neighbours[0];
    visited[next.cy * cellsWide + next.cx] = 1;
    tiles[at(cx * 2 + 1 + next.dx, cy * 2 + 1 + next.dy)] = FLOOR;
    tiles[at(next.cx * 2 + 1, next.cy * 2 + 1)] = FLOOR;
    stack.push({ cx: next.cx, cy: next.cy });
  }

  // Open a handful of loops: braided mazes reward exploration over memorising.
  const loops = Math.floor(cellsWide * cellsHigh / 14);
  for (let i = 0; i < loops; i++) {
    const x = 1 + Math.floor(rng() * (width - 2));
    const y = 1 + Math.floor(rng() * (height - 2));
    if (tiles[at(x, y)] !== WALL) continue;
    const horizontal = tiles[at(x - 1, y)] === FLOOR && tiles[at(x + 1, y)] === FLOOR;
    const vertical = tiles[at(x, y - 1)] === FLOOR && tiles[at(x, y + 1)] === FLOOR;
    if (horizontal !== vertical) tiles[at(x, y)] = FLOOR;
  }

  return { tiles, width, height };
}

export function isFloor(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height
    && maze.tiles[y * maze.width + x] === FLOOR;
}

// Breadth-first distances from one tile; -1 where stone blocks the way.
export function distanceField(maze, fromX, fromY) {
  const dist = new Int32Array(maze.width * maze.height).fill(-1);
  const queue = [fromY * maze.width + fromX];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    const x = here % maze.width;
    const y = (here / maze.width) | 0;
    for (const d of DIRS) {
      const nx = x + d.dx, ny = y + d.dy;
      if (!isFloor(maze, nx, ny)) continue;
      const ni = ny * maze.width + nx;
      if (dist[ni] !== -1) continue;
      dist[ni] = dist[here] + 1;
      queue.push(ni);
    }
  }
  return dist;
}

// The walking route between two tiles, as a list of tiles to step onto.
// Used for click-to-move and for measuring the honest par of a level.
export function findRoute(maze, fromX, fromY, toX, toY) {
  if (!isFloor(maze, toX, toY)) return null;
  const dist = distanceField(maze, toX, toY);
  if (dist[fromY * maze.width + fromX] < 0) return null;
  const route = [];
  let x = fromX, y = fromY;
  while (x !== toX || y !== toY) {
    const here = dist[y * maze.width + x];
    const step = DIRS.find((d) => isFloor(maze, x + d.dx, y + d.dy)
      && dist[(y + d.dy) * maze.width + (x + d.dx)] === here - 1);
    if (!step) return null;
    x += step.dx; y += step.dy;
    route.push({ x, y });
  }
  return route;
}

// Dead ends are where gems hide: floor tiles with a single open neighbour.
export function deadEnds(maze) {
  const ends = [];
  for (let y = 1; y < maze.height - 1; y++) {
    for (let x = 1; x < maze.width - 1; x++) {
      if (!isFloor(maze, x, y)) continue;
      const open = DIRS.filter((d) => isFloor(maze, x + d.dx, y + d.dy)).length;
      if (open === 1) ends.push({ x, y });
    }
  }
  return ends;
}

// The exit gate stands at the far end of the longest honest walk from start.
export function farthestTile(maze, fromX, fromY) {
  const dist = distanceField(maze, fromX, fromY);
  let best = { x: fromX, y: fromY, dist: 0 };
  for (let y = 1; y < maze.height - 1; y += 2) {
    for (let x = 1; x < maze.width - 1; x += 2) {
      const d = dist[y * maze.width + x];
      if (d > best.dist) best = { x, y, dist: d };
    }
  }
  return best;
}
