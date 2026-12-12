// The sidebar and overlays: the map that fills as you explore, the timed
// and counted run (clock, steps, fireflies), lantern oil, the objective
// checklist, and the title / level-clear panels.

import { VIEW, SIDE_BOX, COLORS, LEVELS } from './config.js';
import { cellKey } from './maze.js';
import { formatTime } from './world.js';
import { roundRect } from './render.js';

function panel(ctx, x, y, w, h, fill, edge) {
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawMinimap(ctx, game, run, x, y, w) {
  const cell = Math.min(w / run.maze.cols, 176 / run.maze.rows);
  const mapW = cell * run.maze.cols;
  const mapH = cell * run.maze.rows;
  const mx = x + (w - mapW) / 2;
  const my = y;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.lantern;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('MAP', x, y - 16);
  ctx.fillStyle = COLORS.inkDim;
  ctx.font = '600 13px system-ui, sans-serif';
  const explored = Math.round((run.seen.size / run.maze.cells.length) * 100);
  ctx.fillText(`fills as you explore · ${explored}%`, x + 52, y - 15);

  panel(ctx, mx - 6, my - 6, mapW + 12, mapH + 12, COLORS.parchment, COLORS.panelEdge);
  for (const cellData of run.maze.cells) {
    const key = cellKey(cellData.x, cellData.y);
    let fill = COLORS.mapUnseen;
    if (run.seen.has(key)) fill = COLORS.mapSeen;
    if (run.walked.has(key)) fill = COLORS.mapWalked;
    ctx.fillStyle = fill;
    ctx.fillRect(mx + cellData.x * cell, my + cellData.y * cell, cell, cell);
  }
  // Walls on the explored part of the map.
  ctx.strokeStyle = 'rgba(58,42,22,0.85)';
  ctx.lineWidth = Math.max(1.4, cell * 0.16);
  ctx.beginPath();
  for (const cellData of run.maze.cells) {
    if (!run.seen.has(cellKey(cellData.x, cellData.y))) continue;
    const cx = mx + cellData.x * cell;
    const cy = my + cellData.y * cell;
    if (cellData.walls.n) { ctx.moveTo(cx, cy); ctx.lineTo(cx + cell, cy); }
    if (cellData.walls.w) { ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + cell); }
    if (cellData.walls.e) { ctx.moveTo(cx + cell, cy); ctx.lineTo(cx + cell, cy + cell); }
    if (cellData.walls.s) { ctx.moveTo(cx, cy + cell); ctx.lineTo(cx + cell, cy + cell); }
  }
  ctx.stroke();

  const dot = (cellX, cellY, color, radius) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mx + (cellX + 0.5) * cell, my + (cellY + 0.5) * cell, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const fly of run.fireflies) {
    if (!fly.taken && run.seen.has(cellKey(fly.x, fly.y))) dot(fly.x, fly.y, '#ffe98a', Math.max(2, cell * 0.16));
  }
  if (run.key && !run.key.taken && run.seen.has(cellKey(run.key.x, run.key.y))) {
    dot(run.key.x, run.key.y, COLORS.keyGold, Math.max(3, cell * 0.24));
  }
  if (run.gate && !run.gate.open && run.seen.has(cellKey(run.gate.x, run.gate.y))) {
    dot(run.gate.x, run.gate.y, COLORS.gateRed, Math.max(3, cell * 0.24));
  }
  // The exit star is always on the map: the way out is marked.
  const ex = mx + (run.exit.x + 0.5) * cell;
  const ey = my + (run.exit.y + 0.5) * cell;
  ctx.fillStyle = COLORS.exitGlow;
  ctx.font = `800 ${Math.max(12, cell * 1.15)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('★', ex, ey + 1);
  // You are here.
  const px = mx + (run.player.px + 0.5) * cell;
  const py = my + (run.player.py + 0.5) * cell;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px, py, Math.max(3.5, cell * 0.3), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f9d8a';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  return my + mapH + 16;
}

function statCard(ctx, x, y, w, label, value, accent) {
  panel(ctx, x, y, w, 56, 'rgba(16,35,58,0.92)', COLORS.panelEdge);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.inkDim;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(label, x + 14, y + 15);
  ctx.fillStyle = accent || COLORS.ink;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(value, x + 14, y + 39);
}

function drawOilBar(ctx, run, x, y, w) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.inkDim;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('LANTERN OIL — fireflies refill it', x, y);
  panel(ctx, x, y + 12, w, 18, '#0d1a2b', COLORS.panelEdge);
  const fraction = run.oil / 100;
  const gradient = ctx.createLinearGradient(x, 0, x + w, 0);
  gradient.addColorStop(0, fraction < 0.25 ? '#e05252' : '#e08a2e');
  gradient.addColorStop(1, COLORS.lantern);
  ctx.fillStyle = gradient;
  if (fraction > 0.01) {
    roundRect(ctx, x + 3, y + 15, (w - 6) * fraction, 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.ink;
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(run.oil)}%`, x + w, y);
}

function objectiveLine(ctx, x, y, done, active, text) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = done ? COLORS.exitGlow : active ? COLORS.lantern : COLORS.inkDim;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(done ? '✓' : active ? '▸' : '·', x, y);
  ctx.fillStyle = done ? COLORS.inkDim : COLORS.ink;
  ctx.font = `${active ? '700' : '600'} 15px system-ui, sans-serif`;
  ctx.fillText(text, x + 22, y);
}

export function drawSidebar(ctx, game) {
  const run = game.run;
  panel(ctx, SIDE_BOX.x, SIDE_BOX.y, SIDE_BOX.w, SIDE_BOX.h, 'rgba(13,26,43,0.94)', COLORS.panelEdge);
  const x = SIDE_BOX.x + 20;
  const w = SIDE_BOX.w - 40;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.ink;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(run.level.name, x, SIDE_BOX.y + 26);

  let y = drawMinimap(ctx, game, run, x, SIDE_BOX.y + 62, w);

  const cardW = (w - 12) / 2;
  statCard(ctx, x, y, cardW, 'TIME', formatTime(run.time), COLORS.lantern);
  statCard(ctx, x + cardW + 12, y, cardW, 'STEPS', String(run.steps));
  y += 66;
  statCard(ctx, x, y, cardW, 'FIREFLIES', `${run.collected} / ${run.fireflies.length}`, '#ffe98a');
  statCard(ctx, x + cardW + 12, y, cardW, 'LEVEL', `${game.levelIndex + 1} / ${LEVELS.length}`);
  y += 76;

  drawOilBar(ctx, run, x, y, w);
  y += 48;

  const hasGate = Boolean(run.gate);
  if (hasGate) {
    objectiveLine(ctx, x, y, run.hasKey || run.gate.open, !run.hasKey && !run.gate.open, 'Find the brass key in a dead end');
    objectiveLine(ctx, x, y + 25, run.gate.open, run.hasKey && !run.gate.open, 'Open the red bamboo gate');
    objectiveLine(ctx, x, y + 50, false, run.gate.open, 'Reach the glowing EXIT gate');
  } else {
    objectiveLine(ctx, x, y, false, true, 'Reach the glowing EXIT gate');
    objectiveLine(ctx, x, y + 25, run.collected >= Math.ceil(run.fireflies.length / 2), false, 'Catch fireflies to keep the light');
  }

  ctx.fillStyle = COLORS.inkDim;
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — walk · Click — walk there', x, SIDE_BOX.y + SIDE_BOX.h - 36);
  ctx.fillText('R restart · M sound', x, SIDE_BOX.y + SIDE_BOX.h - 14);
}

export function drawToast(ctx, game) {
  const run = game.run;
  if (!run || run.toastT <= 0 || game.state !== 'playing') return;
  ctx.font = '700 17px system-ui, sans-serif';
  const w = ctx.measureText(run.toast).width + 36;
  const x = 24 + (856 - w) / 2;
  const y = 96 + 600 - 46;
  panel(ctx, x, y, w, 38, 'rgba(10,22,38,0.92)', COLORS.lantern);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(run.toast, x + w / 2, y + 20);
}

function overlayPanel(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(4,10,20,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620;
  const h = 118 + lines.length * 34;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  panel(ctx, x, y, w, h, 'rgba(13,28,46,0.97)', COLORS.lantern);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.lantern;
  ctx.font = '800 38px Georgia, serif';
  ctx.fillText(title, VIEW.width / 2, y + 46);
  ctx.fillStyle = COLORS.ink;
  ctx.font = '600 19px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 96 + i * 34));
  if (footer) {
    ctx.fillStyle = COLORS.exitGlow;
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(footer, VIEW.width / 2, y + h - 30);
  }
}

export function drawOverlays(ctx, game) {
  const run = game.run;
  if (game.state === 'title') {
    overlayPanel(ctx, 'LENTERA BAMBU', [
      'A lantern, a bamboo maze, and the way out glowing green.',
      'Walk with WASD / arrows, or click a corridor to walk there.',
      'Your map fills in as you explore. Fireflies refill the oil —',
      'let it run dry and the dark closes in. From Night 2, a brass',
      'key in a dead end opens the red gate. Every run is timed',
      'and every step is counted. Three nights await.',
    ], 'Press Enter or click to light the lantern');
  } else if (game.state === 'won') {
    const stars = '★★★'.slice(0, run.stars) + '☆☆☆'.slice(0, 3 - run.stars);
    overlayPanel(ctx, 'You found the way out!', [
      stars,
      `Time ${formatTime(run.time)}   ·   Steps ${run.steps}   ·   Fireflies ${run.collected}/${run.fireflies.length}`,
      `Map explored ${Math.round((run.seen.size / run.maze.cells.length) * 100)}%`,
    ], `Press Enter for ${LEVELS[game.levelIndex + 1].name}`);
  } else if (game.state === 'finished') {
    const stars = '★★★'.slice(0, run.stars) + '☆☆☆'.slice(0, 3 - run.stars);
    overlayPanel(ctx, 'Home before dawn!', [
      stars,
      `All three nights cleared.`,
      `Total time ${formatTime(game.totalTime)}   ·   Total steps ${game.totalSteps}   ·   Fireflies ${game.totalFireflies}`,
    ], 'Press Enter to play again');
  }
}
