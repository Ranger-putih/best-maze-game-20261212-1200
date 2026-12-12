// Maze generation and route-finding: a seeded recursive backtracker carves
// the bamboo garden, a few extra walls are knocked through so wrong turns
// loop instead of always dead-ending, and breadth-first search answers
// "how do I walk there?" for mouse clicks, placement and the star rating.

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { name: 'east', dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { name: 'south', dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { name: 'west', dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export const cellKey = (x, y) => `${x},${y}`;

export function generateMaze(cols, rows, random, braidCount) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, visited: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? null : cells[y * cols + x]);

  // Recursive backtracker, written with an explicit stack.
  const stack = [at(0, 0)];
  stack[0].visited = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRS
      .map((dir) => ({ dir, next: at(current.x + dir.dx, current.y + dir.dy) }))
      .filter((option) => option.next && !option.next.visited);
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const { dir, next } = random.pick(options);
    current.walls[dir.wall] = false;
    next.walls[dir.opposite] = false;
    next.visited = true;
    stack.push(next);
  }

  // Braiding: knock a few interior walls through so the garden has loops —
  // a wrong turn can circle back instead of always costing a full retreat.
  let knocked = 0;
  let guard = 0;
  while (knocked < braidCount && guard++ < braidCount * 40) {
    const cell = random.pick(cells);
    const dir = random.pick(DIRS);
    const next = at(cell.x + dir.dx, cell.y + dir.dy);
    if (next && cell.walls[dir.wall]) {
      cell.walls[dir.wall] = false;
      next.walls[dir.opposite] = false;
      knocked++;
    }
  }

  return { cols, rows, cells, at };
}

export function openNeighbours(maze, x, y, blocked) {
  const cell = maze.at(x, y);
  const result = [];
  for (const dir of DIRS) {
    if (cell.walls[dir.wall]) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (blocked && blocked.has(cellKey(nx, ny))) continue;
    result.push({ x: nx, y: ny, dir });
  }
  return result;
}

// Breadth-first route from one cell to another; returns the cells to walk
// through (excluding the start, including the goal), or null if unreachable.
export function findPath(maze, from, to, blocked) {
  if (from.x === to.x && from.y === to.y) return [];
  const cameFrom = new Map([[cellKey(from.x, from.y), null]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const next of openNeighbours(maze, current.x, current.y, blocked)) {
      const key = cellKey(next.x, next.y);
      if (cameFrom.has(key)) continue;
      cameFrom.set(key, current);
      if (next.x === to.x && next.y === to.y) {
        const path = [];
        let step = next;
        while (step && !(step.x === from.x && step.y === from.y)) {
          path.unshift({ x: step.x, y: step.y });
          step = cameFrom.get(cellKey(step.x, step.y));
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

export function distanceMap(maze, from, blocked) {
  const distances = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length > 0) {
    const current = queue.shift();
    const base = distances.get(cellKey(current.x, current.y));
    for (const next of openNeighbours(maze, current.x, current.y, blocked)) {
      const key = cellKey(next.x, next.y);
      if (!distances.has(key)) {
        distances.set(key, base + 1);
        queue.push(next);
      }
    }
  }
  return distances;
}

export function deadEnds(maze) {
  return maze.cells.filter((cell) => DIRS.filter((dir) => !cell.walls[dir.wall]).length === 1);
}
