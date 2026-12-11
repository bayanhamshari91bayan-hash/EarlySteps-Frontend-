import { Eraser, Paintbrush, RotateCcw, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { cx } from '@/utils/classNames';

import {
  CANVAS_SIZE,
  context2d,
  coverageFromAlpha,
  drawCenteredText,
  fontReady,
  makeCanvas,
  useStrokeHandlers,
} from './canvas';
import type { Point } from './strokes';

import styles from './kit.module.css';

const PAINT_COLORS = [
  { value: '#ef4444', name: 'أحمر' },
  { value: '#f97316', name: 'برتقالي' },
  { value: '#facc15', name: 'أصفر' },
  { value: '#22c55e', name: 'أخضر' },
  { value: '#14b8a6', name: 'فيروزي' },
  { value: '#3b82f6', name: 'أزرق' },
  { value: '#6366f1', name: 'نيلي' },
  { value: '#a855f7', name: 'بنفسجي' },
  { value: '#ec4899', name: 'وردي' },
  { value: '#92400e', name: 'بني' },
] as const;

const BRUSHES = [
  { size: 14, name: 'فرشاة رفيعة' },
  { size: 28, name: 'فرشاة متوسطة' },
  { size: 48, name: 'فرشاة عريضة' },
] as const;

interface PaintStroke {
  color: string;
  size: number;
  erase: boolean;
  points: Point[];
}

const COVERAGE_SIZE = 120;

export interface ColoringBoardProps {
  /** The hollow shape to colour: one letter or digit, drawn with the Arabic display font. */
  glyph: string;
  /** Accessible description of the canvas. */
  label: string;
  onCoverage: (coverage: number) => void;
}

/**
 * Real colouring inside a hollow glyph (Canvas). Strokes are clipped to the glyph's own shape, so
 * colour never leaves the letter; brush sizes, eraser, undo and reset; coverage is measured from
 * pixels (painted share of the glyph area). Coverage is a colouring measure only — never treated
 * as evidence of handwriting.
 */
export function ColoringBoard({ glyph, label, onCoverage }: ColoringBoardProps) {
  const display = useRef<HTMLCanvasElement>(null);
  const mask = useRef<HTMLCanvasElement | null>(null);
  const paint = useRef<HTMLCanvasElement | null>(null);
  const strokes = useRef<PaintStroke[]>([]);
  const current = useRef<PaintStroke | null>(null);
  const [color, setColor] = useState<string>(PAINT_COLORS[5].value);
  const [brush, setBrush] = useState<number>(BRUSHES[1].size);
  const [erasing, setErasing] = useState(false);
  const [count, setCount] = useState(0);
  const [shownGlyph, setShownGlyph] = useState(glyph);
  if (shownGlyph !== glyph) {
    // A new letter starts with an empty history (state adjusted during render, not in an effect).
    setShownGlyph(glyph);
    setCount(0);
  }
  const [unsupported] = useState(() => !context2d(makeCanvas()));
  const report = useRef(onCoverage);
  useEffect(() => {
    report.current = onCoverage;
  }, [onCoverage]);

  const compose = useCallback(() => {
    const ctx = context2d(display.current);
    const shape = mask.current;
    const layer = paint.current;
    if (!ctx || !shape || !layer) return;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(shape, 0, 0);
    ctx.globalAlpha = 1;
    const clipped = makeCanvas();
    const cctx = context2d(clipped);
    if (cctx) {
      cctx.drawImage(layer, 0, 0);
      cctx.globalCompositeOperation = 'destination-in';
      cctx.drawImage(shape, 0, 0);
      ctx.drawImage(clipped, 0, 0);
    }
    ctx.save();
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#334155';
    drawCenteredText(ctx, glyph, 'stroke');
    ctx.restore();
  }, [glyph]);

  const drawStroke = (ctx: CanvasRenderingContext2D, stroke: PaintStroke) => {
    ctx.save();
    ctx.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.lineWidth = stroke.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const [first, ...rest] = stroke.points;
    if (first) {
      ctx.beginPath();
      ctx.arc(first.x, first.y, stroke.size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      for (const point of rest) ctx.lineTo(point.x, point.y);
      ctx.stroke();
    }
    ctx.restore();
  };

  const repaint = useCallback(() => {
    const ctx = context2d(paint.current);
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    for (const stroke of strokes.current) drawStroke(ctx, stroke);
    compose();
  }, [compose]);

  const measure = useCallback(() => {
    const shape = mask.current;
    const layer = paint.current;
    if (!shape || !layer) return;
    const small = makeCanvas(COVERAGE_SIZE);
    const sctx = context2d(small);
    if (!sctx) return;
    sctx.drawImage(shape, 0, 0, COVERAGE_SIZE, COVERAGE_SIZE);
    const maskData = sctx.getImageData(0, 0, COVERAGE_SIZE, COVERAGE_SIZE).data;
    sctx.clearRect(0, 0, COVERAGE_SIZE, COVERAGE_SIZE);
    sctx.drawImage(layer, 0, 0, COVERAGE_SIZE, COVERAGE_SIZE);
    const paintData = sctx.getImageData(0, 0, COVERAGE_SIZE, COVERAGE_SIZE).data;
    report.current(coverageFromAlpha(maskData, paintData));
  }, []);

  useEffect(() => {
    let active = true;
    strokes.current = [];
    const shape = makeCanvas();
    const layer = makeCanvas();
    const sctx = context2d(shape);
    if (!sctx || !context2d(display.current)) return;
    void fontReady().then(() => {
      if (!active) return;
      sctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      sctx.fillStyle = '#e2e8f0';
      drawCenteredText(sctx, glyph, 'fill');
      mask.current = shape;
      paint.current = layer;
      compose();
      report.current(0);
    });
    return () => {
      active = false;
    };
  }, [glyph, compose]);

  const handlers = useStrokeHandlers(CANVAS_SIZE, {
    onStart: (point) => {
      const stroke: PaintStroke = { color, size: brush, erase: erasing, points: [point] };
      current.current = stroke;
      const ctx = context2d(paint.current);
      if (ctx) drawStroke(ctx, stroke);
      compose();
    },
    onMove: (point) => {
      const stroke = current.current;
      const ctx = context2d(paint.current);
      if (!stroke || !ctx) return;
      const last = stroke.points[stroke.points.length - 1];
      stroke.points.push(point);
      if (last) drawStroke(ctx, { ...stroke, points: [last, point] });
      compose();
    },
    onEnd: () => {
      const stroke = current.current;
      current.current = null;
      if (!stroke) return;
      strokes.current.push(stroke);
      setCount(strokes.current.length);
      measure();
    },
  });

  if (unsupported) {
    return (
      <p className={styles.note} role="status">
        لا يدعم هذا المتصفح الرسم على اللوحة. جرّب متصفحًا آخر.
      </p>
    );
  }

  return (
    <div className={styles.boardColumn}>
      <div className={styles.canvasWrap}>
        <canvas
          ref={display}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          role="img"
          aria-label={label}
          {...handlers}
        />
      </div>
      <div className={styles.boardColumn}>
        <ul className={styles.swatches} aria-label="الألوان">
          {PAINT_COLORS.map((swatch) => (
            <li key={swatch.value}>
              <button
                type="button"
                className={styles.swatch}
                style={{ background: swatch.value }}
                aria-label={swatch.name}
                aria-pressed={!erasing && color === swatch.value}
                onClick={() => {
                  setColor(swatch.value);
                  setErasing(false);
                }}
              />
            </li>
          ))}
        </ul>
        <div className={styles.toolbar} role="group" aria-label="حجم الفرشاة">
          {BRUSHES.map((option) => (
            <button
              key={option.size}
              type="button"
              className={styles.tool}
              aria-pressed={!erasing && brush === option.size}
              aria-label={option.name}
              onClick={() => {
                setBrush(option.size);
                setErasing(false);
              }}
            >
              <Paintbrush aria-hidden="true" />
              <span
                aria-hidden="true"
                style={{
                  inlineSize: `${String(option.size / 4)}px`,
                  blockSize: `${String(option.size / 4)}px`,
                  borderRadius: '50%',
                  background: 'currentColor',
                }}
              />
            </button>
          ))}
        </div>
        <div className={styles.toolbar}>
          <button
            type="button"
            className={cx(styles.tool)}
            aria-pressed={erasing}
            onClick={() => {
              setErasing((value) => !value);
            }}
          >
            <Eraser aria-hidden="true" />
            <span className={styles.toolText}>ممحاة</span>
          </button>
          <button
            type="button"
            className={styles.tool}
            disabled={count === 0}
            onClick={() => {
              strokes.current.pop();
              setCount(strokes.current.length);
              repaint();
              measure();
            }}
          >
            <Undo2 aria-hidden="true" />
            <span className={styles.toolText}>تراجع</span>
          </button>
          <button
            type="button"
            className={styles.tool}
            disabled={count === 0}
            onClick={() => {
              strokes.current = [];
              setCount(0);
              repaint();
              measure();
            }}
          >
            <RotateCcw aria-hidden="true" />
            <span className={styles.toolText}>مسح الكل</span>
          </button>
        </div>
      </div>
    </div>
  );
}
