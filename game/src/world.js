// The run itself: where the lantern-bearer stands, what the map has filled
// in, how much oil is left, and what happens on each step. Rendering and
// input only read this state; every rule lives here.

import { LEVELS, STEP_SECONDS, FIREFLY_OIL, SIGHT_CELLS } from './config.js';
import { makeRandom } from './random.js';
import { generateMaze, findPath, distanceMap, deadEnds, cellKey, DIRS } from './maze.js';

export function createGame(seed) {
  return {
    seed,
    levelIndex: 0,
    state: 'title', // title | playing | won | finished
    muted: false,
    totalTime: 0,
    totalSteps: 0,
    totalFireflies: 0,
    run: null,
  };
}

export function startLevel(game, levelIndex) {
  const level = LEVELS[levelIndex];
  const random = makeRandom(game.seed + levelIndex * 7919);
  const maze = generateMaze(level.cols, level.rows, random, level.braid);
  const start = { x: 0, y: level.rows - 1 };
  const exit = { x: level.cols - 1, y: 0 };
  const solution = findPath(maze, start, exit, null) || [];
  const onSolution = new Set(solution.map((cell) => cellKey(cell.x, cell.y)));

  // The locked gate sits on the true route, three quarters of the way out.
  let gate = null;
  if (level.lockedGate && solution.length > 8) {
    const spot = solution[Math.floor(solution.length * 0.72)];
    gate = { x: spot.x, y: spot.y, open: false };
  }
  if (gate) sealGateBypasses(maze, start, exit, gate, solution);
  const blocked = gate ? new Set([cellKey(gate.x, gate.y)]) : null;

  // The brass key hides in a dead end you can reach without passing the gate,
  // as far from the start (and off the true route) as the garden allows.
  let key = null;
  if (gate) {
    const reachable = distanceMap(maze, start, blocked);
    const candidates = deadEnds(maze)
      .filter((cell) => reachable.has(cellKey(cell.x, cell.y)))
      .filter((cell) => !(cell.x === start.x && cell.y === start.y))
      .sort((a, b) => {
        const score = (cell) => reachable.get(cellKey(cell.x, cell.y)) + (onSolution.has(cellKey(cell.x, cell.y)) ? -100 : 0);
        return score(b) - score(a);
      });
    const spot = candidates[0] || solution[Math.floor(solution.length * 0.3)];
    key = { x: spot.x, y: spot.y, taken: false };
  }

  // Fireflies reward the detours: dead ends first, then far-off corners,
  // never on the start, the exit, the key or the gate.
  const reserved = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);
  if (key) reserved.add(cellKey(key.x, key.y));
  if (gate) reserved.add(cellKey(gate.x, gate.y));
  const fromStart = distanceMap(maze, start, null);
  const fireflySpots = random.shuffle(deadEnds(maze))
    .concat(random.shuffle(maze.cells).sort((a, b) => (fromStart.get(cellKey(b.x, b.y)) || 0) - (fromStart.get(cellKey(a.x, a.y)) || 0)))
    .filter((cell) => !reserved.has(cellKey(cell.x, cell.y)));
  const fireflies = [];
  for (const spot of fireflySpots) {
    if (fireflies.length >= level.fireflies) break;
    if (fireflies.some((fly) => Math.abs(fly.x - spot.x) + Math.abs(fly.y - spot.y) < 3)) continue;
    fireflies.push({ x: spot.x, y: spot.y, taken: false, phase: random.next() * Math.PI * 2 });
  }

  game.levelIndex = levelIndex;
  game.state = 'playing';
  game.run = {
    level,
    maze,
    start,
    exit,
    solution,
    gate,
    key,
    hasKey: false,
    fireflies,
    collected: 0,
    player: { x: start.x, y: start.y, px: start.x, py: start.y, facing: 'east' },
    walkQueue: [],
    walkFrom: null,
    walkT: 1,
    seen: new Set(),
    walked: new Set([cellKey(start.x, start.y)]),
    time: 0,
    steps: 0,
    oil: 100,
    toast: gate ? 'Find the brass key, then open the red gate.' : 'Follow the lantern light to the glowing EXIT gate.',
    toastT: 5,
    bumpT: 0,
    stars: 0,
  };
  revealAround(game.run);
  return game.run;
}

// Braided loops must not let the player stroll around the locked gate:
// while a route to the exit avoids the gate cell, grow bamboo across one
// of its non-solution edges. The true route (through the gate) stays open.
function sealGateBypasses(maze, start, exit, gate, solution) {
  const solutionEdges = new Set();
  let previous = start;
  for (const cell of solution) {
    solutionEdges.add(`${cellKey(previous.x, previous.y)}>${cellKey(cell.x, cell.y)}`);
    solutionEdges.add(`${cellKey(cell.x, cell.y)}>${cellKey(previous.x, previous.y)}`);
    previous = cell;
  }
  for (let attempt = 0; attempt < 40; attempt++) {
    const bypass = findPath(maze, start, exit, new Set([cellKey(gate.x, gate.y)]));
    if (!bypass) return;
    let sealed = false;
    let from = start;
    for (const cell of bypass) {
      if (!solutionEdges.has(`${cellKey(from.x, from.y)}>${cellKey(cell.x, cell.y)}`)) {
        const dir = DIRS.find((entry) => from.x + entry.dx === cell.x && from.y + entry.dy === cell.y);
        maze.at(from.x, from.y).walls[dir.wall] = true;
        maze.at(cell.x, cell.y).walls[dir.opposite] = true;
        sealed = true;
        break;
      }
      from = cell;
    }
    if (!sealed) return;
  }
}

export function revealAround(run) {
  const { x, y } = run.player;
  for (let dy = -SIGHT_CELLS; dy <= SIGHT_CELLS; dy++) {
    for (let dx = -SIGHT_CELLS; dx <= SIGHT_CELLS; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > SIGHT_CELLS) continue;
      const cell = run.maze.at(x + dx, y + dy);
      if (cell) run.seen.add(cellKey(cell.x, cell.y));
    }
  }
}

function blockedCells(run) {
  return run.gate && !run.gate.open ? new Set([cellKey(run.gate.x, run.gate.y)]) : null;
}

// Ask to walk one cell in a direction. Returns what happened, for sound.
export function stepInDirection(game, dirName) {
  const run = game.run;
  if (!run || game.state !== 'playing' || run.walkQueue.length > 0) return 'idle';
  const dir = DIRS.find((entry) => entry.name === dirName);
  run.player.facing = dirName;
  const cell = run.maze.at(run.player.x, run.player.y);
  if (cell.walls[dir.wall]) {
    run.bumpT = 0.22;
    return 'bump';
  }
  const target = { x: run.player.x + dir.dx, y: run.player.y + dir.dy };
  return queueWalk(game, [target]);
}

// Ask to walk to a clicked cell along the true corridors.
export function walkToCell(game, target) {
  const run = game.run;
  if (!run || game.state !== 'playing') return 'idle';
  let path = findPath(run.maze, run.player, target, blockedCells(run));
  if ((!path || path.length === 0) && run.gate && !run.gate.open && target.x === run.gate.x && target.y === run.gate.y) {
    // Walk up to the locked gate itself; updateGame stops there (or opens
    // it with the brass key) when the walk reaches the gate cell.
    path = findPath(run.maze, run.player, target, null);
  }
  if (!path || path.length === 0) {
    run.toast = 'No open path there — the bamboo is in the way.';
    run.toastT = 2.4;
    return 'blocked';
  }
  return queueWalk(game, path);
}

function queueWalk(game, path) {
  const run = game.run;
  run.walkQueue = path;
  return 'walk';
}

function arriveAtCell(game) {
  const run = game.run;
  const { x, y } = run.player;
  run.walked.add(cellKey(x, y));
  revealAround(run);

  for (const fly of run.fireflies) {
    if (!fly.taken && fly.x === x && fly.y === y) {
      fly.taken = true;
      run.collected++;
      run.oil = Math.min(100, run.oil + FIREFLY_OIL);
      run.toast = `Firefly caught! Lantern oil +${FIREFLY_OIL}.  (${run.collected}/${run.fireflies.length})`;
      run.toastT = 2.6;
      return 'firefly';
    }
  }
  if (run.key && !run.key.taken && run.key.x === x && run.key.y === y) {
    run.key.taken = true;
    run.hasKey = true;
    run.toast = 'Brass key found! Now open the red bamboo gate.';
    run.toastT = 3.2;
    return 'key';
  }
  if (x === run.exit.x && y === run.exit.y) {
    finishLevel(game);
    return 'exit';
  }
  return 'step';
}

export function finishLevel(game) {
  const run = game.run;
  const par = run.solution.length + (run.key ? 14 : 0);
  run.stars = run.steps <= par * 1.25 && run.collected >= Math.ceil(run.fireflies.length / 2)
    ? 3
    : run.steps <= par * 1.9
      ? 2
      : 1;
  game.totalTime += run.time;
  game.totalSteps += run.steps;
  game.totalFireflies += run.collected;
  game.state = game.levelIndex >= LEVELS.length - 1 ? 'finished' : 'won';
}

export function nextLevel(game) {
  if (game.state === 'won') startLevel(game, game.levelIndex + 1);
}

// Advance time: the clock, the draining oil, and the walk tween.
export function updateGame(game, dt) {
  const run = game.run;
  if (!run) return [];
  const events = [];
  if (run.toastT > 0) run.toastT -= dt;
  if (run.bumpT > 0) run.bumpT -= dt;
  if (game.state !== 'playing') return events;

  run.time += dt;
  run.oil = Math.max(0, run.oil - (100 / run.level.oilSeconds) * dt);
  if (run.oil <= 0 && run.toastT <= 0) {
    run.toast = 'The lantern is nearly out — catch a firefly to refill it!';
    run.toastT = 3;
  }

  if (run.walkQueue.length > 0) {
    if (!run.walkFrom) {
      const target = run.walkQueue[0];
      // A locked gate stops the walk unless the brass key opens it.
      if (run.gate && !run.gate.open && target.x === run.gate.x && target.y === run.gate.y) {
        run.walkQueue = [];
        if (run.hasKey) {
          run.gate.open = true;
          run.toast = 'The brass key turns — the bamboo gate swings open!';
          run.toastT = 3;
          events.push('gate');
          run.walkQueue = [target];
        } else {
          run.toast = 'Locked. The brass key is hidden in a dead end.';
          run.toastT = 3;
          run.bumpT = 0.25;
          events.push('locked');
          return events;
        }
      }
      run.walkFrom = { x: run.player.x, y: run.player.y };
      run.walkT = 0;
      run.player.facing = target.x > run.player.x ? 'east' : target.x < run.player.x ? 'west' : target.y > run.player.y ? 'south' : 'north';
    }
    run.walkT += dt / STEP_SECONDS;
    const target = run.walkQueue[0];
    const t = Math.min(1, run.walkT);
    run.player.px = run.walkFrom.x + (target.x - run.walkFrom.x) * t;
    run.player.py = run.walkFrom.y + (target.y - run.walkFrom.y) * t;
    if (t >= 1) {
      run.player.x = target.x;
      run.player.y = target.y;
      run.player.px = target.x;
      run.player.py = target.y;
      run.walkQueue.shift();
      run.walkFrom = null;
      run.steps++;
      events.push(arriveAtCell(game));
      if (game.state !== 'playing') run.walkQueue = [];
    }
  }
  return events;
}

// Lantern light radius, in cells: full oil reaches far, an empty lantern
// leaves only a small pool of light — wrong turns cost you your view.
export function lanternRadiusCells(run) {
  return 1.6 + (run.oil / 100) * 3.4;
}

export function formatTime(seconds) {
  const whole = Math.floor(seconds);
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}
