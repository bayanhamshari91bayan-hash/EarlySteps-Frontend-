import { RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { Difficulty } from '@/components/games/real/types';
import type { PlayMode } from '../types';
import { useStrokeHandlers } from './canvas';
import {
  acceptTrace,
  angleAt,
  distance,
  samplePath,
  scoreTrace,
  toPathData,
  type Glyph,
  type Point,
  type TraceRules,
  type TraceScore,
} from './strokes';

import styles from './kit.module.css';

const BOX = 100;

interface LevelStyle {
  rules: TraceRules;
  band: number;
  /** Arrows along the whole path (true) or only at the start. */
  arrowsEverywhere: boolean;
  /** The guide stays visible (easy/medium) or fades to the dotted line only (hard). */
  showFuture: boolean;
}

const TRACE_LEVELS: Record<Difficulty, LevelStyle> = {
  easy: {
    rules: { tolerance: 9, minCoverage: 0.6, minPrecision: 0.55 },
    band: 16,
    arrowsEverywhere: true,
    showFuture: true,
  },
  medium: {
    rules: { tolerance: 7.5, minCoverage: 0.7, minPrecision: 0.65 },
    band: 12,
    arrowsEverywhere: false,
    showFuture: true,
  },
  hard: {
    rules: { tolerance: 6.5, minCoverage: 0.78, minPrecision: 0.72 },
    band: 0,
    arrowsEverywhere: false,
    showFuture: false,
  },
};

export interface StrokeOutcome {
  attempts: number;
  /** Mean of coverage and precision of the accepted try (0–1); 0 when skipped. */
  accuracy: number;
  accepted: boolean;
}

export interface TracingBoardProps {
  glyph: Glyph;
  /** Accessible name, e.g. «تتبّع حرف ب». */
  label: string;
  level: Difficulty;
  mode: PlayMode;
  /** Ask the frame to show a message. */
  onMessage: (tone: 'good' | 'try' | 'info', text: string) => void;
  onDone: (outcomes: readonly StrokeOutcome[]) => void;
  /** Set by the frame's hint button: shows the moving demonstration. */
  demoRequest?: number;
}

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

/** Why a try was not accepted, in gentle words. */
function advice(score: TraceScore): string {
  if (!score.startedRight) return 'ابدأ من النقطة الخضراء.';
  if (!score.direction) return 'اتبع اتجاه الأسهم.';
  if (score.coverage < 0.6) return 'أكمل الخط حتى نهايته.';
  return 'حاول أن تبقى على الخط المنقّط.';
}

/**
 * Letter / digit tracing on real handwriting paths: dotted guide, green starting point, direction
 * arrows, strokes in the taught order (body, then dots). Each try is measured for path coverage,
 * precision, direction and start. Training mode adds progressive help: a moving demonstration
 * after two tries and a wider tolerance after four. Assessment mode gives no demonstration.
 */
export function TracingBoard({
  glyph,
  label,
  level,
  mode,
  onMessage,
  onDone,
  demoRequest = 0,
}: TracingBoardProps) {
  const style = TRACE_LEVELS[level];
  const strokes = glyph.strokes;
  const samples = useMemo(
    () => strokes.map((stroke) => (stroke.kind === 'path' ? samplePath(stroke.d, 2) : [stroke.at])),
    [strokes],
  );
  const [index, setIndex] = useState(0);
  const [ink, setInk] = useState<Point[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [outcomes, setOutcomes] = useState<StrokeOutcome[]>([]);
  const [demo, setDemo] = useState<Point | null>(null);
  const [shake, setShake] = useState(false);
  const inkRef = useRef<Point[]>([]);
  const frame = useRef<number | null>(null);

  const stroke = strokes[index];
  const guide = samples[index] ?? [];
  const finished = index >= strokes.length;

  const playDemo = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    if (reducedMotion() || guide.length === 0) {
      onMessage('info', 'انظر إلى الأسهم: ابدأ من النقطة الخضراء واتبعها حتى النهاية.');
      return;
    }
    const startAt = performance.now();
    const duration = Math.max(900, guide.length * 30);
    const tick = (now: number) => {
      const t = Math.min(1, (now - startAt) / duration);
      setDemo(guide[Math.min(guide.length - 1, Math.floor(t * guide.length))] ?? null);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else {
        frame.current = null;
        setDemo(null);
      }
    };
    frame.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    if (demoRequest > 0 && mode === 'training') playDemo();
    // playDemo reads the current stroke; re-run only on a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoRequest]);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const complete = (outcome: StrokeOutcome) => {
    const next = [...outcomes, outcome];
    setOutcomes(next);
    setAttempts(0);
    setInk([]);
    inkRef.current = [];
    setIndex(index + 1);
    if (index + 1 >= strokes.length) onDone(next);
  };

  const rules: TraceRules =
    mode === 'training' && attempts >= 4
      ? {
          ...style.rules,
          tolerance: style.rules.tolerance * 1.5,
          minCoverage: style.rules.minCoverage - 0.1,
        }
      : style.rules;

  const judge = (points: readonly Point[]) => {
    if (!stroke) return;
    const tries = attempts + 1;
    if (stroke.kind === 'dot') {
      const tap = points[0];
      const hit = tap !== undefined && distance(tap, stroke.at) <= rules.tolerance + 3;
      if (hit) {
        onMessage('good', 'أحسنت! وضعت النقطة في مكانها.');
        complete({ attempts: tries, accuracy: 1, accepted: true });
      } else {
        setAttempts(tries);
        onMessage('try', 'ضع النقطة داخل الدائرة.');
      }
      return;
    }
    if (points.length < 3) return;
    const score = scoreTrace(guide, points, rules.tolerance);
    if (acceptTrace(score, rules)) {
      onMessage('good', 'رائع! تابع الخطوة التالية.');
      complete({
        attempts: tries,
        accuracy: (score.coverage + score.precision) / 2,
        accepted: true,
      });
      return;
    }
    setAttempts(tries);
    setShake(true);
    window.setTimeout(() => {
      setShake(false);
    }, 380);
    setInk([]);
    inkRef.current = [];
    if (mode === 'assessment' && tries >= 3) {
      onMessage('info', 'ننتقل إلى الخطوة التالية.');
      complete({ attempts: tries, accuracy: 0, accepted: false });
      return;
    }
    onMessage('try', advice(score));
    if (mode === 'training' && tries === 2) playDemo();
  };

  const handlers = useStrokeHandlers(BOX, {
    onStart: (point) => {
      if (finished) return;
      inkRef.current = [point];
      setInk([point]);
    },
    onMove: (point) => {
      if (finished || inkRef.current.length === 0) return;
      const last = inkRef.current[inkRef.current.length - 1];
      if (last && distance(last, point) < 0.8) return;
      inkRef.current = [...inkRef.current, point];
      setInk(inkRef.current);
    },
    onEnd: () => {
      if (finished) return;
      judge(inkRef.current);
    },
  });

  const arrows = (points: readonly Point[]) => {
    const every = style.arrowsEverywhere ? 9 : 6;
    const limit = style.arrowsEverywhere ? points.length - 3 : Math.min(points.length - 3, 13);
    const out: { at: Point; angle: number }[] = [];
    for (let i = every; i < limit; i += every) {
      const at = points[i];
      if (at) out.push({ at, angle: angleAt(points, i) });
    }
    return out;
  };

  return (
    <div className={styles.toolbar} style={{ flexDirection: 'column' }}>
      <div className={`${styles.canvasWrap} ${shake ? styles.shake : ''}`}>
        <svg
          viewBox={`0 0 ${String(BOX)} ${String(BOX)}`}
          role="img"
          aria-label={label}
          {...handlers}
        >
          <line
            x1="4"
            x2="96"
            y1="64"
            y2="64"
            stroke="#cbd5e1"
            strokeWidth="0.6"
            strokeDasharray="2 2"
          />
          {strokes.map((item, i) => {
            const points = samples[i] ?? [];
            const done = i < index;
            const now = i === index;
            if (item.kind === 'dot') {
              return (
                <circle
                  key={i}
                  cx={item.at.x}
                  cy={item.at.y}
                  r={done ? 3.6 : 4.4}
                  fill={done ? '#4f46e5' : 'none'}
                  stroke={now ? '#16a34a' : '#94a3b8'}
                  strokeWidth={now ? 1.4 : 0.8}
                  strokeDasharray={done ? undefined : '1.5 1.2'}
                  opacity={!done && !now && !style.showFuture ? 0.25 : 1}
                />
              );
            }
            const d = toPathData(points);
            if (done) {
              return (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            }
            return (
              <g key={i} opacity={now || style.showFuture ? 1 : 0.25}>
                {style.band > 0 ? (
                  <path
                    d={d}
                    fill="none"
                    stroke={now ? '#e0e7ff' : '#f1f5f9'}
                    strokeWidth={style.band}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : null}
                <path
                  d={d}
                  fill="none"
                  stroke={now ? '#6366f1' : '#cbd5e1'}
                  strokeWidth="1.4"
                  strokeDasharray="0.1 3.2"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
          {stroke?.kind === 'path' && guide.length > 0 ? (
            <>
              {arrows(guide).map((arrow, i) => (
                <path
                  key={i}
                  d="M-2.2 -2.2 L2 0 L-2.2 2.2"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  transform={`translate(${arrow.at.x.toFixed(1)} ${arrow.at.y.toFixed(1)}) rotate(${arrow.angle.toFixed(0)})`}
                />
              ))}
              <circle cx={guide[0]?.x} cy={guide[0]?.y} r="4.2" fill="#16a34a" />
              <text
                x={guide[0]?.x}
                y={(guide[0]?.y ?? 0) + 1.6}
                fontSize="4.4"
                textAnchor="middle"
                fill="#ffffff"
                fontWeight="700"
              >
                {String(index + 1)}
              </text>
            </>
          ) : null}
          {ink.length > 1 ? (
            <path
              d={toPathData(ink)}
              fill="none"
              stroke="#0f172a"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
          {demo ? (
            <circle
              cx={demo.x}
              cy={demo.y}
              r="3.4"
              fill="#f59e0b"
              stroke="#ffffff"
              strokeWidth="1"
            />
          ) : null}
        </svg>
      </div>
      <p className={styles.note}>
        {finished
          ? 'أكملت كل الخطوات.'
          : `الخطوة ${String(index + 1)} من ${String(strokes.length)}: ${stroke?.kind === 'dot' ? 'المس داخل الدائرة لتضع النقطة' : 'ارسم من النقطة الخضراء على الخط المنقّط'}`}
      </p>
      {!finished && ink.length > 0 ? (
        <button
          type="button"
          className={styles.tool}
          onClick={() => {
            setInk([]);
            inkRef.current = [];
          }}
        >
          <RotateCcw aria-hidden="true" />
          <span className={styles.toolText}>امسح المحاولة</span>
        </button>
      ) : null}
    </div>
  );
}
