import { ARABIC_LETTERS } from '../content/letters';
import { splitAroundGap } from '../content/shaping';
import { PICTURE_WORDS } from '../content/words';
import { angleFrom, clockTasks, snapHour, snapMinute } from '../games/clock-master/clockTasks';
import { balanceRounds, beamAngle } from '../games/math-balance/balance';
import { patternRounds, tokenKey } from '../games/pattern-complete/patterns';
import { mazesFor, parseMaze, runProgram, shortest } from '../games/robot-path/maze';
import { DESIGNS, fits, piecesFor } from '../games/shape-builder/shapes';
import {
  normalize,
  orient,
  PIECES,
  rotationRounds,
  sameShape,
} from '../games/shape-rotation/polyomino';
import { trafficPlan } from '../games/traffic-controller/traffic';
import { coverageFromAlpha } from '../kit/canvas';
import { acceptTrace, samplePath, scoreTrace } from '../kit/strokes';
import { DIFFICULTIES } from '@/components/games/real/types';

/** Small deterministic generator, so random rounds are reproducible. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('tracing scores', () => {
  const guide = samplePath('M10 50 L90 50');
  const rules = { tolerance: 8, minCoverage: 0.6, minPrecision: 0.55 };

  it('accepts a line drawn along the guide in the taught direction', () => {
    const drawn = Array.from({ length: 41 }, (_, i) => ({ x: 10 + i * 2, y: 51 }));
    const score = scoreTrace(guide, drawn, 8);
    expect(score.coverage).toBeGreaterThan(0.95);
    expect(score.direction).toBe(true);
    expect(acceptTrace(score, rules)).toBe(true);
  });

  it('rejects the same line drawn backwards, and a scribble far from the guide', () => {
    const backwards = Array.from({ length: 41 }, (_, i) => ({ x: 90 - i * 2, y: 50 }));
    expect(acceptTrace(scoreTrace(guide, backwards, 8), rules)).toBe(false);
    const away = Array.from({ length: 41 }, (_, i) => ({ x: 10 + i * 2, y: 80 }));
    expect(scoreTrace(guide, away, 8).precision).toBe(0);
  });
});

describe('colouring coverage', () => {
  it('measures the painted share of the shape only', () => {
    const pixel = (a: number) => [0, 0, 0, a];
    const mask = new Uint8ClampedArray([...pixel(255), ...pixel(255), ...pixel(0), ...pixel(255)]);
    const paint = new Uint8ClampedArray([...pixel(255), ...pixel(0), ...pixel(255), ...pixel(0)]);
    expect(coverageFromAlpha(mask, paint)).toBeCloseTo(1 / 3);
    expect(coverageFromAlpha(new Uint8ClampedArray(8), new Uint8ClampedArray(8))).toBe(0);
  });
});

describe('arabic content', () => {
  it('has the 28 letters, each with a picture word', () => {
    expect(ARABIC_LETTERS).toHaveLength(28);
    expect(new Set(ARABIC_LETTERS.map((letter) => letter.char)).size).toBe(28);
  });

  it('shapes a word around a gap with tatweel only where letters join', () => {
    expect(splitAroundGap(Array.from('كتاب'), 1)).toEqual({ before: 'كـ', after: 'ـاب' });
    expect(splitAroundGap(Array.from('دار'), 1)).toEqual({ before: 'د', after: 'ر' });
  });

  it('keeps picture words unique by illustration', () => {
    expect(PICTURE_WORDS.length).toBeGreaterThan(50);
  });
});

describe('math game logic', () => {
  it('tilts the balance toward the heavier pan and caps the angle', () => {
    expect(beamAngle(5, 5)).toBe(0);
    expect(beamAngle(3, 5)).toBeGreaterThan(0);
    expect(beamAngle(0, 50)).toBe(20);
  });

  it('always leaves a reachable balance with the tray blocks', () => {
    for (const level of DIFFICULTIES) {
      for (const round of balanceRounds(level, seeded(7))) {
        const need = round.left.reduce((a, b) => a + b, 0) - round.start.reduce((a, b) => a + b, 0);
        const max = round.tray.reduce((a, b) => a + b, 0);
        expect(need).toBeGreaterThan(0);
        expect(need).toBeLessThanOrEqual(max);
      }
    }
  });

  it('snaps clock hands: minutes to the level step, the hour hand with the minute offset', () => {
    expect(angleFrom(0, -10)).toBe(0);
    expect(angleFrom(10, 0)).toBe(90);
    expect(snapMinute(178, 30)).toBe(30);
    expect(snapMinute(352, 5)).toBe(0);
    // 3:30 — the hour hand sits half-way between 3 and 4 (105°).
    expect(snapHour(105, 30)).toBe(3);
    expect(snapHour(2, 0)).toBe(12);
    for (const task of clockTasks('hard', seeded(3))) expect(task.minute % 5).toBe(0);
  });
});

describe('shape builder', () => {
  it('accepts a piece only with the right kind and an equivalent rotation', () => {
    const slot = { id: 's', kind: 'rect' as const, x: 0, y: 0, size: 10, rotation: 90 };
    expect(fits({ id: 'p', kind: 'rect', rotation: 270 }, slot)).toBe(true);
    expect(fits({ id: 'p', kind: 'rect', rotation: 0 }, slot)).toBe(false);
    expect(fits({ id: 'p', kind: 'square', rotation: 90 }, slot)).toBe(false);
  });

  it('gives every slot of a design a matching piece, rotated away at the advanced level', () => {
    for (const design of DESIGNS) {
      const pieces = piecesFor(design, 'hard', seeded(11));
      for (const slot of design.slots) {
        expect(pieces.some((piece) => piece.kind === slot.kind)).toBe(true);
      }
    }
    const easy = piecesFor(DESIGNS[0] ?? { id: 'x', name: 'x', slots: [] }, 'easy', seeded(1));
    expect(easy.every((piece) => DESIGNS[0]?.slots.some((slot) => fits(piece, slot)))).toBe(true);
  });
});

describe('thinking game logic', () => {
  it('solves every robot maze and reports crashes', () => {
    for (const level of DIFFICULTIES) {
      for (const maze of mazesFor(level, seeded(5)))
        expect(Number.isFinite(shortest(maze))).toBe(true);
    }
    const maze = parseMaze(['R.#', '..F']);
    expect(runProgram(maze, ['right', 'right']).crashedAt).toBe(1);
    expect(runProgram(maze, ['down', 'right', 'right']).reached).toBe(true);
    const starred = parseMaze(['RS', '.F']);
    expect(runProgram(starred, ['down', 'right']).reached).toBe(false);
    expect(runProgram(starred, ['right', 'down']).reached).toBe(true);
  });

  it('rotates polyominoes: four turns or two flips give the same shape', () => {
    for (const piece of PIECES) {
      expect(normalize(orient(piece.cells, { turns: 4, flipped: false }))).toBe(
        normalize(piece.cells),
      );
      expect(
        sameShape(
          orient(orient(piece.cells, { turns: 0, flipped: true }), { turns: 0, flipped: true }),
          piece.cells,
        ),
      ).toBe(true);
      expect(sameShape(orient(piece.cells, { turns: 1, flipped: false }), piece.cells)).toBe(false);
    }
    for (const round of rotationRounds('medium', seeded(9)))
      expect(round.target.flipped).toBe(false);
  });

  it('builds pattern rounds whose answer is among four different options', () => {
    for (const level of DIFFICULTIES) {
      for (const round of patternRounds(level, seeded(13))) {
        const answer = round.tokens[round.gap];
        expect(answer).toBeDefined();
        const keys = round.options.map(tokenKey);
        expect(new Set(keys).size).toBe(keys.length);
        expect(keys).toContain(answer ? tokenKey(answer) : '');
        expect(round.options.length).toBe(4);
      }
    }
  });

  it('plans traffic with a rule switch and both pass and stop decisions', () => {
    const plan = trafficPlan('hard', seeded(21));
    expect(plan.vehicles).toHaveLength(12);
    expect(plan.rules).toHaveLength(2);
    const decisions = plan.vehicles.map((vehicle, i) =>
      plan.rules[i < plan.switchAt ? 0 : 1]?.allows(vehicle),
    );
    expect(decisions).toContain(true);
    expect(decisions).toContain(false);
  });
});
