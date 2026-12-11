/**
 * Handwriting geometry: stroke paths (absolute SVG `M L Q C` commands in a 100×100 box), even
 * sampling, and tracing evaluation. Pure functions — unit-tested, no DOM.
 */
export interface Point {
  x: number;
  y: number;
}

/** One stroke of a letter or digit: a path drawn in one movement, or a dot (a single tap). */
export type Stroke = { kind: 'path'; d: string } | { kind: 'dot'; at: Point };

export interface Glyph {
  /** In writing order. Dots come after the body, as children are taught. */
  strokes: readonly Stroke[];
}

type Segment =
  | { type: 'L'; from: Point; to: Point }
  | { type: 'Q'; from: Point; c: Point; to: Point }
  | { type: 'C'; from: Point; c1: Point; c2: Point; to: Point };

export function parsePath(d: string): Segment[] {
  const tokens = d.match(/[MLQC]|-?\d*\.?\d+/g) ?? [];
  const segments: Segment[] = [];
  let cursor: Point = { x: 0, y: 0 };
  let command = 'M';
  let index = 0;
  const num = (): number => {
    const token = tokens[index];
    index += 1;
    const value = Number(token);
    if (token === undefined || Number.isNaN(value)) throw new Error(`Bad path: ${d}`);
    return value;
  };
  const point = (): Point => ({ x: num(), y: num() });
  while (index < tokens.length) {
    const token = tokens[index];
    if (token !== undefined && /^[MLQC]$/.test(token)) {
      command = token;
      index += 1;
    }
    switch (command) {
      case 'M':
        cursor = point();
        command = 'L';
        break;
      case 'L': {
        const to = point();
        segments.push({ type: 'L', from: cursor, to });
        cursor = to;
        break;
      }
      case 'Q': {
        const c = point();
        const to = point();
        segments.push({ type: 'Q', from: cursor, c, to });
        cursor = to;
        break;
      }
      case 'C': {
        const c1 = point();
        const c2 = point();
        const to = point();
        segments.push({ type: 'C', from: cursor, c1, c2, to });
        cursor = to;
        break;
      }
      default:
        throw new Error(`Unsupported command ${command}`);
    }
  }
  return segments;
}

function evaluate(segment: Segment, t: number): Point {
  const u = 1 - t;
  switch (segment.type) {
    case 'L':
      return {
        x: segment.from.x + (segment.to.x - segment.from.x) * t,
        y: segment.from.y + (segment.to.y - segment.from.y) * t,
      };
    case 'Q':
      return {
        x: u * u * segment.from.x + 2 * u * t * segment.c.x + t * t * segment.to.x,
        y: u * u * segment.from.y + 2 * u * t * segment.c.y + t * t * segment.to.y,
      };
    case 'C':
      return {
        x:
          u * u * u * segment.from.x +
          3 * u * u * t * segment.c1.x +
          3 * u * t * t * segment.c2.x +
          t * t * t * segment.to.x,
        y:
          u * u * u * segment.from.y +
          3 * u * u * t * segment.c1.y +
          3 * u * t * t * segment.c2.y +
          t * t * t * segment.to.y,
      };
  }
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Points along the path about `step` units apart, from its start to its end. */
export function samplePath(d: string, step = 2): Point[] {
  const dense: Point[] = [];
  for (const segment of parsePath(d)) {
    const first = dense.length === 0;
    for (let i = first ? 0 : 1; i <= 40; i += 1) dense.push(evaluate(segment, i / 40));
  }
  const first = dense[0];
  if (!first) return [];
  const out: Point[] = [first];
  let carried = 0;
  for (let i = 1; i < dense.length; i += 1) {
    const prev = dense[i - 1];
    const next = dense[i];
    if (!prev || !next) continue;
    carried += distance(prev, next);
    if (carried >= step) {
      out.push(next);
      carried = 0;
    }
  }
  const last = dense[dense.length - 1];
  const tail = out[out.length - 1];
  if (last && tail && distance(last, tail) > 0.5) out.push(last);
  return out;
}

export function pathLength(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a && b) total += distance(a, b);
  }
  return total;
}

/** Index of the nearest sample, and the distance to it. */
function nearest(samples: readonly Point[], point: Point): { index: number; gap: number } {
  let index = 0;
  let gap = Number.POSITIVE_INFINITY;
  samples.forEach((sample, i) => {
    const d = distance(sample, point);
    if (d < gap) {
      gap = d;
      index = i;
    }
  });
  return { index, gap };
}

export interface TraceScore {
  /** Share of the guide path the child's line passed over (0–1). */
  coverage: number;
  /** Share of the child's points that stayed on the path (0–1). */
  precision: number;
  /** Whether the line was drawn in the taught direction (start → end). */
  direction: boolean;
  /** Whether the line began near the marked starting point. */
  startedRight: boolean;
}

/** How well a drawn line follows a guide path. `tolerance` is in the same 100-unit space. */
export function scoreTrace(
  guide: readonly Point[],
  drawn: readonly Point[],
  tolerance: number,
): TraceScore {
  if (guide.length === 0 || drawn.length === 0) {
    return { coverage: 0, precision: 0, direction: false, startedRight: false };
  }
  const covered = guide.filter((sample) => drawn.some((p) => distance(p, sample) <= tolerance));
  const onPath = drawn.filter((p) => nearest(guide, p).gap <= tolerance);
  // Direction: the guide positions reached by the child's line should mostly move forward.
  const indexes = drawn.map((p) => nearest(guide, p).index);
  let forward = 0;
  let backward = 0;
  for (let i = 1; i < indexes.length; i += 1) {
    const step = (indexes[i] ?? 0) - (indexes[i - 1] ?? 0);
    if (step > 0) forward += step;
    if (step < 0) backward -= step;
  }
  const firstGuide = guide[0];
  const firstDrawn = drawn[0];
  const startedRight =
    firstGuide !== undefined && firstDrawn !== undefined
      ? distance(firstGuide, firstDrawn) <= tolerance * 1.8
      : false;
  return {
    coverage: covered.length / guide.length,
    precision: onPath.length / drawn.length,
    direction: forward >= backward * 2 && forward > 0,
    startedRight,
  };
}

export interface TraceRules {
  tolerance: number;
  minCoverage: number;
  minPrecision: number;
}

/** Whether a traced stroke is accepted under the level's rules. */
export function acceptTrace(score: TraceScore, rules: TraceRules): boolean {
  return (
    score.coverage >= rules.minCoverage &&
    score.precision >= rules.minPrecision &&
    score.direction &&
    score.startedRight
  );
}

/** Direction (degrees) of the path at a sample, for drawing guide arrows. */
export function angleAt(samples: readonly Point[], index: number): number {
  const a = samples[Math.max(0, index - 1)];
  const b = samples[Math.min(samples.length - 1, index + 1)];
  if (!a || !b) return 0;
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

/** Turns a polyline into an SVG path string. */
export function toPathData(points: readonly Point[]): string {
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}
