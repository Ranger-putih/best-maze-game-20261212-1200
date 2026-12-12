// Deterministic screenshot scenes (?shot=cover|garden|deep|dawn): each one
// really plays the run forward along true routes — walking, exploring,
// catching fireflies — then freezes the counters at a readable moment, so
// the screenshots are honest renders of the game itself.

import { startLevel, revealAround, finishLevel } from './world.js';
import { findPath, cellKey } from './maze.js';

function walkAlong(game, cells) {
  const run = game.run;
  for (const cell of cells) {
    run.player.x = cell.x;
    run.player.y = cell.y;
    run.player.px = cell.x;
    run.player.py = cell.y;
    run.walked.add(cellKey(cell.x, cell.y));
    run.steps++;
    revealAround(run);
    for (const fly of run.fireflies) {
      if (!fly.taken && fly.x === cell.x && fly.y === cell.y) {
        fly.taken = true;
        run.collected++;
      }
    }
    if (run.key && !run.key.taken && cell.x === run.key.x && cell.y === run.key.y) {
      run.key.taken = true;
      run.hasKey = true;
    }
  }
}

function walkTo(game, target, blocked) {
  const run = game.run;
  const path = findPath(run.maze, run.player, target, blocked);
  if (path) walkAlong(game, path);
}

// Detour to the nearest few fireflies, the way a real run collects them.
function collectFireflies(game, count) {
  const run = game.run;
  let guard = 0;
  while (run.collected < count && guard++ < 12) {
    const blocked = run.gate && !run.gate.open ? new Set([cellKey(run.gate.x, run.gate.y)]) : null;
    const options = run.fireflies
      .filter((fly) => !fly.taken)
      .map((fly) => ({ fly, path: findPath(run.maze, run.player, fly, blocked) }))
      .filter((option) => option.path)
      .sort((a, b) => a.path.length - b.path.length);
    if (options.length === 0) break;
    walkAlong(game, options[0].path);
  }
}

export function setupShot(game, name) {
  if (name === 'garden') {
    // Night 1, early: lantern bright, map just starting to fill.
    startLevel(game, 0);
    const run = game.run;
    walkAlong(game, run.solution.slice(0, Math.floor(run.solution.length * 0.34)));
    collectFireflies(game, 2);
    run.time = 37;
    run.oil = 84;
    run.toast = 'The map fills in as you explore.';
    run.toastT = 99;
  } else if (name === 'deep') {
    // Night 3: the big maze, oil low, key still hidden, dark closing in.
    startLevel(game, 2);
    const run = game.run;
    const blocked = new Set([cellKey(run.gate.x, run.gate.y)]);
    walkAlong(game, run.solution.slice(0, Math.floor(run.solution.length * 0.3)));
    collectFireflies(game, 3);
    walkTo(game, run.solution[Math.floor(run.solution.length * 0.42)], blocked);
    run.time = 148;
    run.oil = 26;
    run.toast = 'The lantern is nearly out — catch a firefly!';
    run.toastT = 99;
  } else if (name === 'dawn') {
    // The finish: Night 3 cleared, stars and totals on show.
    startLevel(game, 2);
    const run = game.run;
    collectFireflies(game, 4);
    if (run.key) walkTo(game, run.key, new Set([cellKey(run.gate.x, run.gate.y)]));
    if (run.gate) run.gate.open = true;
    walkTo(game, run.exit, null);
    run.time = 196;
    run.oil = 41;
    game.totalTime = 402;
    game.totalSteps = run.steps + 118;
    game.totalFireflies = run.collected + 9;
    finishLevel(game);
    game.totalTime = 402;
    game.totalSteps = run.steps + 118;
    game.totalFireflies = run.collected + 9;
  } else {
    // Cover: Night 2 mid-run — key in hand, red gate ahead, EXIT glowing,
    // map half filled, clock and counters running.
    startLevel(game, 1);
    const run = game.run;
    const blocked = new Set([cellKey(run.gate.x, run.gate.y)]);
    walkAlong(game, run.solution.slice(0, Math.floor(run.solution.length * 0.3)));
    collectFireflies(game, 3);
    if (run.key) walkTo(game, run.key, blocked);
    collectFireflies(game, 4);
    const gateIndex = run.solution.findIndex((cell) => cell.x === run.gate.x && cell.y === run.gate.y);
    walkTo(game, run.solution[Math.max(0, gateIndex - 5)], blocked);
    run.player.facing = 'east';
    run.time = 83;
    run.oil = 67;
    run.toast = 'Brass key in hand — the red gate is just ahead!';
    run.toastT = 99;
  }
  return game;
}
