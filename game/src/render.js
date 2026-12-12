// Drawing the night garden: bamboo-pole walls, the lantern's pool of light,
// the glowing EXIT gate, fireflies, the brass key and the locked red gate.
// The sidebar (map + counters) lives in hud.js; this file draws the maze.

import { VIEW, MAZE_BOX, COLORS } from './config.js';
import { cellKey } from './maze.js';
import { lanternRadiusCells } from './world.js';

export function mazeGeometry(run) {
  const cell = Math.floor(Math.min(MAZE_BOX.w / run.maze.cols, MAZE_BOX.h / run.maze.rows));
  const w = cell * run.maze.cols;
  const h = cell * run.maze.rows;
  return { cell, x: MAZE_BOX.x + (MAZE_BOX.w - w) / 2, y: MAZE_BOX.y + (MAZE_BOX.h - h) / 2, w, h };
}

export function cellCenter(geo, x, y) {
  return { x: geo.x + (x + 0.5) * geo.cell, y: geo.y + (y + 0.5) * geo.cell };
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

export function drawBackdrop(ctx, now) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, COLORS.nightTop);
  sky.addColorStop(1, COLORS.nightBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Stars and a small moon over the garden.
  ctx.fillStyle = 'rgba(220,235,255,0.8)';
  for (let i = 0; i < 90; i++) {
    const sx = (i * 173) % VIEW.width;
    const sy = (i * 97) % 90;
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(now * 0.7 + i));
    ctx.globalAlpha = twinkle * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f4ecd2';
  ctx.beginPath();
  ctx.arc(1218, 42, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.nightTop;
  ctx.beginPath();
  ctx.arc(1207, 36, 18, 0, Math.PI * 2);
  ctx.fill();

  // Title bar.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.lantern;
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText('LENTERA BAMBU', 26, 40);
  ctx.fillStyle = COLORS.inkDim;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('Lantern Maze — carry the light, fill the map, find the glowing gate', 28, 70);
}

function drawFloor(ctx, run, geo) {
  roundRect(ctx, geo.x - 10, geo.y - 10, geo.w + 20, geo.h + 20, 18);
  ctx.fillStyle = '#0c1c14';
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  for (const cell of run.maze.cells) {
    const key = cellKey(cell.x, cell.y);
    let fill = (cell.x + cell.y) % 2 === 0 ? COLORS.earthA : COLORS.earthB;
    if (run.seen.has(key)) fill = COLORS.earthSeen;
    if (run.walked.has(key)) fill = COLORS.earthWalked;
    ctx.fillStyle = fill;
    ctx.fillRect(geo.x + cell.x * geo.cell, geo.y + cell.y * geo.cell, geo.cell, geo.cell);
    // A few grass flecks, placed by a hash so they never move.
    const hash = (cell.x * 31 + cell.y * 57) % 5;
    ctx.fillStyle = 'rgba(150,210,130,0.25)';
    for (let i = 0; i < hash; i++) {
      const gx = geo.x + cell.x * geo.cell + ((cell.x * 13 + i * 17) % Math.max(8, geo.cell - 6)) + 3;
      const gy = geo.y + cell.y * geo.cell + ((cell.y * 19 + i * 11) % Math.max(8, geo.cell - 6)) + 3;
      ctx.fillRect(gx, gy, 2, 4);
    }
  }
}

function drawBambooSegment(ctx, x1, y1, x2, y2, thickness) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.bambooDark;
  ctx.lineWidth = thickness + 3;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = COLORS.bamboo;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  // Joints along the pole.
  const length = Math.hypot(x2 - x1, y2 - y1);
  const joints = Math.max(1, Math.floor(length / 26));
  ctx.strokeStyle = COLORS.bambooJoint;
  ctx.lineWidth = 2;
  for (let i = 1; i < joints; i++) {
    const t = i / joints;
    const jx = x1 + (x2 - x1) * t;
    const jy = y1 + (y2 - y1) * t;
    const nx = -(y2 - y1) / (length || 1);
    const ny = (x2 - x1) / (length || 1);
    ctx.beginPath();
    ctx.moveTo(jx - nx * thickness * 0.42, jy - ny * thickness * 0.42);
    ctx.lineTo(jx + nx * thickness * 0.42, jy + ny * thickness * 0.42);
    ctx.stroke();
  }
}

function drawWalls(ctx, run, geo) {
  const thickness = Math.max(5, geo.cell * 0.17);
  for (const cell of run.maze.cells) {
    const x = geo.x + cell.x * geo.cell;
    const y = geo.y + cell.y * geo.cell;
    const c = geo.cell;
    if (cell.walls.n) drawBambooSegment(ctx, x, y, x + c, y, thickness);
    if (cell.walls.w) drawBambooSegment(ctx, x, y, x, y + c, thickness);
    if (cell.x === run.maze.cols - 1 && cell.walls.e) drawBambooSegment(ctx, x + c, y, x + c, y + c, thickness);
    if (cell.y === run.maze.rows - 1 && cell.walls.s) drawBambooSegment(ctx, x, y + c, x + c, y + c, thickness);
  }
  // Fence posts at every corner of the outer boundary.
  ctx.fillStyle = '#6d4c2f';
  for (let gx = 0; gx <= run.maze.cols; gx += 2) {
    for (const gy of [0, run.maze.rows]) {
      ctx.beginPath();
      ctx.arc(geo.x + gx * geo.cell, geo.y + gy * geo.cell, thickness * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function glowDot(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawExitGate(ctx, run, geo, now, aboveFog) {
  const { x, y } = cellCenter(geo, run.exit.x, run.exit.y);
  const c = geo.cell;
  const pulse = 0.75 + 0.25 * Math.sin(now * 2.4);
  glowDot(ctx, x, y, c * 1.9 * pulse, 'rgba(93,242,160,0.55)');
  if (aboveFog) glowDot(ctx, x, y, c * 1.15, 'rgba(93,242,160,0.5)');

  // Two posts, a top beam and a hanging EXIT sign: the way out, marked.
  ctx.fillStyle = '#7a4a26';
  ctx.fillRect(x - c * 0.42, y - c * 0.42, c * 0.14, c * 0.9);
  ctx.fillRect(x + c * 0.28, y - c * 0.42, c * 0.14, c * 0.9);
  ctx.fillStyle = '#96602f';
  ctx.fillRect(x - c * 0.52, y - c * 0.52, c * 1.04, c * 0.16);
  ctx.fillStyle = COLORS.exitDeep;
  roundRect(ctx, x - c * 0.44, y - c * 0.3, c * 0.88, c * 0.34, 5);
  ctx.fill();
  ctx.strokeStyle = COLORS.exitGlow;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#d9ffe9';
  ctx.font = `800 ${Math.max(11, c * 0.3)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', x, y - c * 0.12);
  // Light spilling through the gate, with chevrons pointing out.
  ctx.fillStyle = 'rgba(190,255,220,0.85)';
  for (let i = 0; i < 2; i++) {
    const cy = y + c * (0.12 + i * 0.2);
    ctx.beginPath();
    ctx.moveTo(x - c * 0.16, cy);
    ctx.lineTo(x, cy + c * 0.13);
    ctx.lineTo(x + c * 0.16, cy);
    ctx.lineTo(x + c * 0.16, cy + c * 0.08);
    ctx.lineTo(x, cy + c * 0.21);
    ctx.lineTo(x - c * 0.16, cy + c * 0.08);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLockedGate(ctx, run, geo) {
  if (!run.gate || run.gate.open) return;
  const { x, y } = cellCenter(geo, run.gate.x, run.gate.y);
  const c = geo.cell;
  ctx.fillStyle = 'rgba(192,83,63,0.22)';
  ctx.fillRect(x - c / 2, y - c / 2, c, c);
  for (let i = -1; i <= 1; i++) {
    drawBambooSegment(ctx, x + i * c * 0.28, y - c * 0.46, x + i * c * 0.28, y + c * 0.46, Math.max(5, c * 0.15));
  }
  ctx.strokeStyle = COLORS.gateRed;
  ctx.lineWidth = Math.max(3, c * 0.09);
  ctx.beginPath();
  ctx.moveTo(x - c * 0.42, y);
  ctx.lineTo(x + c * 0.42, y);
  ctx.stroke();
  // Padlock.
  ctx.fillStyle = COLORS.keyGold;
  roundRect(ctx, x - c * 0.17, y - c * 0.05, c * 0.34, c * 0.3, 4);
  ctx.fill();
  ctx.strokeStyle = '#8a6a1d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y - c * 0.05, c * 0.12, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#4a3808';
  ctx.beginPath();
  ctx.arc(x, y + c * 0.1, c * 0.05, 0, Math.PI * 2);
  ctx.fill();
}

function drawKey(ctx, run, geo, now) {
  if (!run.key || run.key.taken) return;
  const { x, y } = cellCenter(geo, run.key.x, run.key.y);
  const c = geo.cell;
  const bob = Math.sin(now * 2.2) * c * 0.05;
  glowDot(ctx, x, y + bob, c * 0.75, 'rgba(255,207,77,0.5)');
  ctx.strokeStyle = COLORS.keyGold;
  ctx.lineWidth = Math.max(3, c * 0.09);
  ctx.beginPath();
  ctx.arc(x - c * 0.14, y + bob, c * 0.15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - c * 0.02, y + bob);
  ctx.lineTo(x + c * 0.3, y + bob);
  ctx.moveTo(x + c * 0.2, y + bob);
  ctx.lineTo(x + c * 0.2, y + bob + c * 0.14);
  ctx.moveTo(x + c * 0.3, y + bob);
  ctx.lineTo(x + c * 0.3, y + bob + c * 0.18);
  ctx.stroke();
}

function drawFireflies(ctx, run, geo, now) {
  for (const fly of run.fireflies) {
    if (fly.taken) continue;
    const { x, y } = cellCenter(geo, fly.x, fly.y);
    const driftX = Math.sin(now * 1.3 + fly.phase) * geo.cell * 0.16;
    const driftY = Math.cos(now * 1.7 + fly.phase) * geo.cell * 0.13;
    const pulse = 0.65 + 0.35 * Math.sin(now * 3 + fly.phase);
    glowDot(ctx, x + driftX, y + driftY, geo.cell * 0.55 * pulse, 'rgba(255,230,130,0.65)');
    ctx.fillStyle = '#fff7c9';
    ctx.beginPath();
    ctx.arc(x + driftX, y + driftY, Math.max(2.5, geo.cell * 0.07), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(x + driftX - geo.cell * 0.1, y + driftY - geo.cell * 0.07, geo.cell * 0.09, geo.cell * 0.045, -0.6, 0, Math.PI * 2);
    ctx.ellipse(x + driftX + geo.cell * 0.1, y + driftY - geo.cell * 0.07, geo.cell * 0.09, geo.cell * 0.045, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, run, geo, now) {
  const bump = run.bumpT > 0 ? Math.sin(run.bumpT * 40) * 2 : 0;
  const x = geo.x + (run.player.px + 0.5) * geo.cell + bump;
  const y = geo.y + (run.player.py + 0.5) * geo.cell;
  const c = geo.cell;
  const walking = run.walkQueue.length > 0;
  const bob = walking ? Math.abs(Math.sin(now * 14)) * c * 0.05 : Math.sin(now * 2) * c * 0.015;
  const side = run.player.facing === 'west' ? -1 : 1;

  glowDot(ctx, x + side * c * 0.3, y + c * 0.08, c * 1.25, 'rgba(255,205,90,0.5)');
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, y + c * 0.4, c * 0.3, c * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body: teal shirt, red scarf, dark trousers.
  ctx.fillStyle = '#274b73';
  roundRect(ctx, x - c * 0.16, y + c * 0.14 - bob, c * 0.13, c * 0.26, 4);
  ctx.fill();
  roundRect(ctx, x + c * 0.03, y + c * 0.14 - bob, c * 0.13, c * 0.26, 4);
  ctx.fill();
  ctx.fillStyle = '#1f9d8a';
  roundRect(ctx, x - c * 0.24, y - c * 0.14 - bob, c * 0.48, c * 0.34, c * 0.12);
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  roundRect(ctx, x - c * 0.24, y - c * 0.18 - bob, c * 0.48, c * 0.1, c * 0.05);
  ctx.fill();

  // Head with a black hair cap.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(x, y - c * 0.34 - bob, c * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20242c';
  ctx.beginPath();
  ctx.arc(x, y - c * 0.4 - bob, c * 0.21, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.fillStyle = '#20242c';
  ctx.beginPath();
  ctx.arc(x + side * c * 0.07, y - c * 0.33 - bob, c * 0.028, 0, Math.PI * 2);
  ctx.fill();

  // Arm reaching to the lantern, and the lantern itself.
  const lx = x + side * c * 0.42;
  const ly = y + c * 0.08 - bob + Math.sin(now * 3.1) * c * 0.02;
  ctx.strokeStyle = '#f2c79b';
  ctx.lineWidth = Math.max(3, c * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + side * c * 0.18, y - c * 0.02 - bob);
  ctx.lineTo(lx, ly - c * 0.16);
  ctx.stroke();
  ctx.strokeStyle = '#5a3d28';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, ly - c * 0.16);
  ctx.lineTo(lx, ly - c * 0.08);
  ctx.stroke();
  const flame = ctx.createRadialGradient(lx, ly + c * 0.05, 0, lx, ly + c * 0.05, c * 0.2);
  flame.addColorStop(0, COLORS.lanternHot);
  flame.addColorStop(0.55, COLORS.lantern);
  flame.addColorStop(1, '#e08a2e');
  ctx.fillStyle = flame;
  roundRect(ctx, lx - c * 0.13, ly - c * 0.08, c * 0.26, c * 0.3, c * 0.08);
  ctx.fill();
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lx - c * 0.13, ly + c * 0.02);
  ctx.lineTo(lx + c * 0.13, ly + c * 0.02);
  ctx.moveTo(lx - c * 0.13, ly + c * 0.12);
  ctx.lineTo(lx + c * 0.13, ly + c * 0.12);
  ctx.stroke();
}

function drawFog(ctx, run, geo) {
  const px = geo.x + (run.player.px + 0.5) * geo.cell;
  const py = geo.y + (run.player.py + 0.5) * geo.cell;
  const radius = lanternRadiusCells(run) * geo.cell;
  ctx.save();
  roundRect(ctx, geo.x - 10, geo.y - 10, geo.w + 20, geo.h + 20, 18);
  ctx.clip();
  const fog = ctx.createRadialGradient(px, py, radius * 0.25, px, py, radius);
  fog.addColorStop(0, 'rgba(255,190,90,0.10)');
  fog.addColorStop(0.55, 'rgba(10,20,40,0.08)');
  fog.addColorStop(1, 'rgba(3,8,20,0.50)');
  ctx.fillStyle = fog;
  ctx.fillRect(geo.x - 10, geo.y - 10, geo.w + 20, geo.h + 20);
  // The far corners sink deeper into night, but the maze stays readable.
  const corners = ctx.createRadialGradient(px, py, radius, px, py, Math.max(geo.w, geo.h));
  corners.addColorStop(0, 'rgba(3,8,20,0)');
  corners.addColorStop(1, 'rgba(3,8,20,0.27)');
  ctx.fillStyle = corners;
  ctx.fillRect(geo.x - 10, geo.y - 10, geo.w + 20, geo.h + 20);
  ctx.restore();
}

function drawStartMarker(ctx, run, geo) {
  const { x, y } = cellCenter(geo, run.start.x, run.start.y);
  ctx.strokeStyle = 'rgba(234,243,255,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(x, y, geo.cell * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawMaze(ctx, run, now) {
  const geo = mazeGeometry(run);
  drawFloor(ctx, run, geo);
  drawStartMarker(ctx, run, geo);
  drawExitGate(ctx, run, geo, now, false);
  drawLockedGate(ctx, run, geo);
  drawKey(ctx, run, geo, now);
  drawFireflies(ctx, run, geo, now);
  drawWalls(ctx, run, geo);
  drawPlayer(ctx, run, geo, now);
  drawFog(ctx, run, geo);
  // The way out stays marked through the dark — it is worth finding.
  drawExitGate(ctx, run, geo, now, true);
  drawFireflies(ctx, run, geo, now);
  return geo;
}

export { roundRect, glowDot };
