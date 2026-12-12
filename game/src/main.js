// Lentera Bambu — boot, the frame loop, and wiring input to the world.
// ?shot=cover|garden|deep|dawn renders a frozen scene for screenshots;
// ?selftest=1 plays a full route headlessly and reports on window.__selftest.

import { VIEW } from './config.js';
import { createGame, startLevel, stepInDirection, walkToCell, updateGame, nextLevel } from './world.js';
import { drawBackdrop, drawMaze, mazeGeometry } from './render.js';
import { drawSidebar, drawToast, drawOverlays } from './hud.js';
import { attachInput } from './input.js';
import { ensureAudio, playSound } from './audio.js';
import { setupShot } from './shots.js';
import { findPath, cellKey } from './maze.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261212);
const game = createGame(seed);
startLevel(game, 0);
game.state = 'title';

const shot = params.get('shot');
if (shot) setupShot(game, shot);

function confirm() {
  ensureAudio();
  if (game.state === 'title') {
    startLevel(game, 0);
  } else if (game.state === 'won') {
    nextLevel(game);
  } else if (game.state === 'finished') {
    game.totalTime = 0;
    game.totalSteps = 0;
    game.totalFireflies = 0;
    startLevel(game, 0);
  }
}

const input = attachInput(canvas, {
  onDirection(dir) {
    ensureAudio();
    if (game.state === 'playing') {
      const result = stepInDirection(game, dir);
      if (result === 'bump') playSound('bump', game.muted);
    }
  },
  onConfirm: confirm,
  onRestart() {
    if (game.state === 'playing' || game.state === 'won') startLevel(game, game.levelIndex);
  },
  onMute() {
    game.muted = !game.muted;
    if (game.run) {
      game.run.toast = game.muted ? 'Sound off.' : 'Sound on.';
      game.run.toastT = 1.6;
    }
  },
  onClick(x, y) {
    ensureAudio();
    if (game.state !== 'playing') {
      confirm();
      return;
    }
    const geo = mazeGeometry(game.run);
    const cellX = Math.floor((x - geo.x) / geo.cell);
    const cellY = Math.floor((y - geo.y) / geo.cell);
    if (game.run.maze.at(cellX, cellY)) {
      const result = walkToCell(game, { x: cellX, y: cellY });
      if (result === 'blocked') playSound('locked', game.muted);
    }
  },
});

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  const now = nowMs / 1000;

  if (!shot) {
    if (game.state === 'playing' && game.run.walkQueue.length === 0) {
      const held = input.heldDirection();
      if (held) stepInDirection(game, held);
    }
    for (const event of updateGame(game, dt)) {
      if (event !== 'step') playSound(event, game.muted);
    }
  }

  drawBackdrop(ctx, now);
  drawMaze(ctx, game.run, now);
  drawSidebar(ctx, game);
  drawToast(ctx, game);
  drawOverlays(ctx, game);

  if (status && game.run) {
    const run = game.run;
    status.textContent = `Level ${game.levelIndex + 1}, steps ${run.steps}, fireflies ${run.collected} of ${run.fireflies.length}, oil ${Math.ceil(run.oil)} percent.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Headless proof the whole game is winnable: solve every night by walking
// the true routes (key first, then gate, then exit) through the real rules.
if (params.get('selftest')) {
  const results = [];
  const test = createGame(seed);
  for (let level = 0; level < 3; level++) {
    startLevel(test, level);
    const run = test.run;
    const blocked = () => (run.gate && !run.gate.open ? new Set([cellKey(run.gate.x, run.gate.y)]) : null);
    const walk = (target) => {
      const path = findPath(run.maze, run.player, target, blocked())
        || (run.gate && target.x === run.gate.x && target.y === run.gate.y
          ? findPath(run.maze, run.player, target, null)
          : null);
      if (!path) return false;
      walkToCell(test, target);
      let guard = 0;
      while (run.walkQueue.length > 0 && guard++ < 4000) updateGame(test, 0.2);
      return run.player.x === target.x && run.player.y === target.y;
    };
    let ok = true;
    if (run.key) ok = walk(run.key) && run.hasKey;
    if (ok && run.gate) ok = walk(run.gate) && run.gate.open;
    if (ok) ok = walk(run.exit);
    results.push({ level: level + 1, ok, state: test.state, steps: run.steps, seen: run.seen.size });
  }
  window.__selftest = results;
  document.title = `selftest ${results.every((entry) => entry.ok) ? 'PASS' : 'FAIL'}`;
}
