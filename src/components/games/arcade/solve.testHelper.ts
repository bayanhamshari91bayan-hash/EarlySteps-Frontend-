import { Run, type Mission } from './missions';
export function solve(m: Mission) {
  const run = new Run(m);
  if (m.maze) {
    const maze = m.maze;
    const seen = new Set<string>();
    const queue: number[][] = [];
    maze.grid.forEach((line, r) => {
      if (line.includes('S')) queue.push([r, line.indexOf('S')]);
    });
    while (queue.length) {
      const [r, c] = queue.shift() ?? [];
      if (r === undefined || c === undefined) continue;
      const cell = maze.grid[r]?.[c],
        key = String([r, c]);
      if (!cell || cell === '#' || seen.has(key)) continue;
      if (cell === maze.correct) {
        run.success();
        break;
      }
      seen.add(key);
      queue.push([r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]);
    }
  } else if (m.mode === 'pairs') {
    for (const group of new Set(m.items.map((v) => v.group)))
      for (const item of m.items.filter((v) => v.group === group)) run.choose(item);
  } else if (m.mode === 'cargo') {
    for (const t of m.items.filter((v) => !v.station)) {
      run.choose(t);
      const shop = m.items.find((v) => v.id === t.group);
      if (shop) run.choose(shop);
    }
  } else if (m.solutions) {
    for (const label of m.solutions[0] ?? []) {
      const t = m.items.find((v) => v.label === label && !run.taken.has(v.id));
      if (t) run.choose(t);
    }
  } else for (const t of m.items.filter((v) => v.group === 'yes')) run.choose(t);
  expect(run.done).toBe(true);
  expect(run.mistakes).toBe(0);
  expect(run.points).toBe(m.goal);
}
