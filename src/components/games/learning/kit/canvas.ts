import { useEffect, useMemo, useRef, type PointerEvent, type RefObject } from 'react';

import type { Point } from './strokes';

/** Internal canvas resolution (CSS scales it to the container). */
export const CANVAS_SIZE = 480;

/** Pointer position in the element's own coordinate space of `size`×`size`. */
export function localPoint(event: PointerEvent, element: Element, size: number): Point {
  const rect = element.getBoundingClientRect();
  const width = rect.width || size;
  const height = rect.height || size;
  return {
    x: ((event.clientX - rect.left) / width) * size,
    y: ((event.clientY - rect.top) / height) * size,
  };
}

export interface StrokeHandlers {
  onStart: (point: Point) => void;
  onMove: (point: Point) => void;
  onEnd: () => void;
}

/**
 * Pointer handlers for drawing (mouse, finger, stylus). Captures the pointer so a line keeps
 * drawing when it leaves the surface; ignores a second finger while one is drawing. The active
 * pointer and the latest callbacks live in refs, so re-renders during a stroke never drop it.
 */
export function useStrokeHandlers(size: number, handlers: StrokeHandlers) {
  const active = useRef<number | null>(null);
  const latest = useLatest(handlers);
  return useMemo(
    () => ({
      onPointerDown: (event: PointerEvent) => {
        if (active.current !== null || event.button > 0) return;
        active.current = event.pointerId;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Optional.
        }
        event.preventDefault();
        latest.current.onStart(localPoint(event, event.currentTarget, size));
      },
      onPointerMove: (event: PointerEvent) => {
        if (event.pointerId !== active.current) return;
        latest.current.onMove(localPoint(event, event.currentTarget, size));
      },
      onPointerUp: (event: PointerEvent) => {
        if (event.pointerId !== active.current) return;
        active.current = null;
        latest.current.onEnd();
      },
      onPointerCancel: (event: PointerEvent) => {
        if (event.pointerId !== active.current) return;
        active.current = null;
        latest.current.onEnd();
      },
    }),
    [size, latest],
  );
}

/** Share of mask pixels that are painted (alpha arrays of equal length, 0–1). */
export function coverageFromAlpha(mask: Uint8ClampedArray, paint: Uint8ClampedArray): number {
  let inside = 0;
  let painted = 0;
  for (let i = 3; i < mask.length; i += 4) {
    if ((mask[i] ?? 0) > 127) {
      inside += 1;
      if ((paint[i] ?? 0) > 60) painted += 1;
    }
  }
  return inside === 0 ? 0 : painted / inside;
}

export function context2d(canvas: HTMLCanvasElement | null): CanvasRenderingContext2D | null {
  if (!canvas) return null;
  try {
    return canvas.getContext('2d');
  } catch {
    return null;
  }
}

export function makeCanvas(size = CANVAS_SIZE): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

export const GLYPH_FONT_FAMILY =
  "'Tajawal', 'Cairo Variable', 'Cairo', 'Noto Sans Arabic', sans-serif";

/** Waits for the display font (so the glyph is drawn with the real Arabic letter shape). */
export async function fontReady(weight = 900, size = 300): Promise<void> {
  try {
    await document.fonts.load(`${String(weight)} ${String(size)}px ${GLYPH_FONT_FAMILY}`, 'ب');
  } catch {
    // Fall back to whatever font is available.
  }
}

/** Draws `text` centred and scaled to fill ~`fill` of the canvas. */
export function drawCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  mode: 'fill' | 'stroke',
  fill = 0.72,
  size = CANVAS_SIZE,
): void {
  const probe = 200;
  ctx.font = `900 ${String(probe)}px ${GLYPH_FONT_FAMILY}`;
  ctx.direction = 'rtl';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(text);
  const width = (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || probe * 0.6);
  const height = (m.actualBoundingBoxAscent || probe * 0.7) + (m.actualBoundingBoxDescent || 0);
  const scale = Math.min((size * fill) / Math.max(width, 1), (size * fill) / Math.max(height, 1));
  const fontSize = probe * scale;
  ctx.font = `900 ${String(fontSize)}px ${GLYPH_FONT_FAMILY}`;
  const scaled = ctx.measureText(text);
  const w = (scaled.actualBoundingBoxLeft || 0) + (scaled.actualBoundingBoxRight || fontSize * 0.6);
  const ascent = scaled.actualBoundingBoxAscent || fontSize * 0.7;
  const descent = scaled.actualBoundingBoxDescent || 0;
  const x = (size - w) / 2 + (scaled.actualBoundingBoxLeft || 0);
  const y = (size - (ascent + descent)) / 2 + ascent;
  if (mode === 'fill') ctx.fillText(text, x, y);
  else ctx.strokeText(text, x, y);
}

/** Keeps the latest value in a ref (for handlers that must not re-subscribe). */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}
