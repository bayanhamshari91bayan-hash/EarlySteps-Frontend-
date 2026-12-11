import type { Difficulty } from '@/components/games/real/types';
import { pick } from '@/components/games/learning/kit/random';

export type Command = 'up' | 'down' | 'left' | 'right';
export interface Point {
  r: number;
  c: number;
}

export interface Maze {
  rows: number;
  cols: number;
  walls: Set<string>;
  start: Point;
  flag: Point;
  star: Point | null;
}

export const MOVES: Record<Command, Point> = {
  up: { r: -1, c: 0 },
  down: { r: 1, c: 0 },
  left: { r: 0, c: -1 },
  right: { r: 0, c: 1 },
};

const MAPS: Record<Difficulty, readonly string[][]> = {
  easy: [
    ['R...', '....', '....', '...F'],
    ['....', 'R..F', '....', '....'],
    ['F...', '....', '....', '..R.'],
    ['...R', '....', 'F...', '....'],
  ],
  medium: [
    ['R.#..', '..#..', '..#..', '.....', '..#.F'],
    ['.....', '.###.', 'R#F..', '.#...', '.....'],
    ['R....', '####.', '.....', '.####', '....F'],
    ['..#.F', '..#..', '.....', '.##..', 'R....'],
  ],
  hard: [
    ['R..#..', '.#.#S.', '.#....', '.####.', '......', '#..#.F'],
    ['S....#', '.##..#', '...#..', '##.#.#', 'R..#..', '.#...F'],
    ['R.#...', '..#.#.', '.##.#S', '....#.', '.####.', 'F.....'],
  ],
};

export const key = (p: Point) => `${String(p.r)}:${String(p.c)}`;

export function parseMaze(lines: readonly string[]): Maze {
  const walls = new Set<string>();
  let start: Point = { r: 0, c: 0 };
  let flag: Point = { r: 0, c: 0 };
  let star: Point | null = null;
  lines.forEach((line, r) => {
    Array.from(line).forEach((ch, c) => {
      if (ch === '#') walls.add(key({ r, c }));
      if (ch === 'R') start = { r, c };
      if (ch === 'F') flag = { r, c };
      if (ch === 'S') star = { r, c };
    });
  });
  return { rows: lines.length, cols: lines[0]?.length ?? 0, walls, start, flag, star };
}

export function step(maze: Maze, at: Point, command: Command): Point | null {
  const move = MOVES[command];
  const next = { r: at.r + move.r, c: at.c + move.c };
  if (next.r < 0 || next.c < 0 || next.r >= maze.rows || next.c >= maze.cols) return null;
  if (maze.walls.has(key(next))) return null;
  return next;
}

/** Shortest program length (BFS), visiting the star first when there is one. */
export function shortest(maze: Maze): number {
  const dist = (from: Point, to: Point): number => {
    const seen = new Map([[key(from), 0]]);
    const queue = [from];
    while (queue.length) {
      const at = queue.shift();
      if (!at) break;
      const d = seen.get(key(at)) ?? 0;
      if (key(at) === key(to)) return d;
      for (const command of Object.keys(MOVES) as Command[]) {
        const next = step(maze, at, command);
        if (next && !seen.has(key(next))) {
          seen.set(key(next), d + 1);
          queue.push(next);
        }
      }
    }
    return Infinity;
  };
  return maze.star
    ? dist(maze.start, maze.star) + dist(maze.star, maze.flag)
    : dist(maze.start, maze.flag);
}

export function mazesFor(level: Difficulty, random: () => number): Maze[] {
  return pick(MAPS[level], 3, random).map(parseMaze);
}

export interface RunResult {
  path: Point[];
  crashedAt: number | null;
  gotStar: boolean;
  reached: boolean;
}

export function runProgram(maze: Maze, program: readonly Command[]): RunResult {
  const path = [maze.start];
  let at = maze.start;
  let gotStar = maze.star === null;
  for (let i = 0; i < program.length; i += 1) {
    const command = program[i];
    if (!command) break;
    const next = step(maze, at, command);
    if (!next) return { path, crashedAt: i, gotStar, reached: false };
    at = next;
    path.push(at);
    if (maze.star && key(at) === key(maze.star)) gotStar = true;
  }
  return { path, crashedAt: null, gotStar, reached: gotStar && key(at) === key(maze.flag) };
}
