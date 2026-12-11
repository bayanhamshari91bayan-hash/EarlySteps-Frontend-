import { Eraser, PenLine, RotateCcw, Undo2 } from 'lucide-react';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';

import { CANVAS_SIZE, context2d, drawCenteredText, fontReady, useStrokeHandlers } from './canvas';
import type { Point } from './strokes';

import styles from './kit.module.css';

export type ReferenceMode = 'overlay' | 'beside' | 'none';

interface InkStroke {
  erase: boolean;
  points: Point[];
}

export interface WritingBoardHandle {
  /** A PNG snapshot of the child's writing (kept on screen for comparison only). */
  snapshot: () => string | null;
  clear: () => void;
}

export interface WritingBoardProps {
  glyph: string;
  reference: ReferenceMode;
  label: string;
  onInk: (strokeCount: number) => void;
}

const BASELINE = 0.66;
const MIDLINE = 0.4;

/**
 * Free handwriting on a ruled canvas (baseline + midline). The model letter can be shown under the
 * pen, beside the canvas, or hidden — the game removes the help step by step. Pen, eraser, undo and
 * clear; touch, mouse and stylus. No automatic recognition is claimed: the child compares the
 * attempt with the model.
 */
export const WritingBoard = forwardRef<WritingBoardHandle, WritingBoardProps>(function WritingBoard(
  { glyph, reference, label, onInk },
  ref,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<InkStroke[]>([]);
  const current = useRef<InkStroke | null>(null);
  const [erasing, setErasing] = useState(false);
  const [count, setCount] = useState(0);
  const [fontLoaded, setFontLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void fontReady().then(() => {
      if (active) setFontLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const paint = useCallback(() => {
    const ctx = context2d(canvas.current);
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, CANVAS_SIZE * BASELINE);
    ctx.lineTo(CANVAS_SIZE - 16, CANVAS_SIZE * BASELINE);
    ctx.stroke();
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, CANVAS_SIZE * MIDLINE);
    ctx.lineTo(CANVAS_SIZE - 16, CANVAS_SIZE * MIDLINE);
    ctx.stroke();
    ctx.setLineDash([]);
    if (reference === 'overlay' && fontLoaded) {
      ctx.fillStyle = 'rgba(99, 102, 241, 0.16)';
      drawCenteredText(ctx, glyph, 'fill', 0.62);
    }
    // Ink on its own pass so the eraser removes ink only, never the guide lines.
    const ink = document.createElement('canvas');
    ink.width = CANVAS_SIZE;
    ink.height = CANVAS_SIZE;
    const ictx = context2d(ink);
    if (!ictx) return;
    for (const stroke of strokes.current) {
      ictx.save();
      ictx.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
      ictx.strokeStyle = '#1e293b';
      ictx.fillStyle = '#1e293b';
      ictx.lineWidth = stroke.erase ? 36 : 12;
      ictx.lineCap = 'round';
      ictx.lineJoin = 'round';
      const [first, ...rest] = stroke.points;
      if (first) {
        ictx.beginPath();
        ictx.arc(first.x, first.y, ictx.lineWidth / 2, 0, Math.PI * 2);
        ictx.fill();
        ictx.beginPath();
        ictx.moveTo(first.x, first.y);
        for (const point of rest) ictx.lineTo(point.x, point.y);
        ictx.stroke();
      }
      ictx.restore();
    }
    ctx.drawImage(ink, 0, 0);
  }, [glyph, reference, fontLoaded]);

  useEffect(() => {
    paint();
  }, [paint]);

  const clear = useCallback(() => {
    strokes.current = [];
    setCount(0);
    onInk(0);
    paint();
  }, [onInk, paint]);

  useImperativeHandle(
    ref,
    () => ({
      snapshot: () => {
        try {
          return canvas.current?.toDataURL('image/png') ?? null;
        } catch {
          return null;
        }
      },
      clear,
    }),
    [clear],
  );

  const handlers = useStrokeHandlers(CANVAS_SIZE, {
    onStart: (point) => {
      current.current = { erase: erasing, points: [point] };
      strokes.current.push(current.current);
      paint();
    },
    onMove: (point) => {
      current.current?.points.push(point);
      paint();
    },
    onEnd: () => {
      current.current = null;
      const inked = strokes.current.filter((stroke) => !stroke.erase).length;
      setCount(strokes.current.length);
      onInk(inked);
    },
  });

  return (
    <div className={styles.boardColumn}>
      <div className={styles.canvasWrap}>
        <canvas
          ref={canvas}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          role="img"
          aria-label={label}
          {...handlers}
        />
      </div>
      <div className={styles.toolbar} style={{ flexDirection: 'column' }}>
        {reference === 'beside' ? (
          <div className={styles.zone} aria-label={`النموذج: ${glyph}`}>
            <span className={styles.bigLetter} style={{ fontSize: '4.5rem' }} aria-hidden="true">
              {glyph}
            </span>
            <span className={styles.note}>النموذج</span>
          </div>
        ) : null}
        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.tool}
            aria-pressed={!erasing}
            onClick={() => {
              setErasing(false);
            }}
          >
            <PenLine aria-hidden="true" />
            <span className={styles.toolText}>قلم</span>
          </button>
          <button
            type="button"
            className={styles.tool}
            aria-pressed={erasing}
            onClick={() => {
              setErasing(true);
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
              onInk(strokes.current.filter((stroke) => !stroke.erase).length);
              paint();
            }}
          >
            <Undo2 aria-hidden="true" />
            <span className={styles.toolText}>تراجع</span>
          </button>
          <button type="button" className={styles.tool} disabled={count === 0} onClick={clear}>
            <RotateCcw aria-hidden="true" />
            <span className={styles.toolText}>مسح</span>
          </button>
        </div>
      </div>
    </div>
  );
});
