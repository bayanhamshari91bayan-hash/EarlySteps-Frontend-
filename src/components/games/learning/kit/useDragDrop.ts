import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';

/** Movement (px) before a press becomes a drag; below it the press is a tap. */
const DRAG_THRESHOLD = 8;

interface DragState {
  id: string;
  dx: number;
  dy: number;
}

export interface DragDropOptions {
  /** Called when an item is dropped on (or tapped onto) a zone. */
  onDrop: (itemId: string, zoneId: string) => void;
  /** Called while dragging, with the zone under the pointer (null when none). */
  onHover?: (zoneId: string | null) => void;
  /** A tap on an item does this instead of selecting it (e.g. «put in the next free slot»). */
  onTap?: (itemId: string) => void;
}

/** Finds the drop zone under a screen point (elements marked `data-drop-id`). */
export function zoneAt(x: number, y: number, ignore?: Element | null): string | null {
  if (typeof document.elementsFromPoint !== 'function') return null;
  for (const element of document.elementsFromPoint(x, y)) {
    if (ignore && (element === ignore || ignore.contains(element))) continue;
    const zone = element.closest<HTMLElement>('[data-drop-id]');
    if (zone?.dataset.dropId) return zone.dataset.dropId;
  }
  return null;
}

/**
 * Drag-and-drop with a tap alternative, for mouse, touch and stylus (Pointer Events). Drag an item
 * onto a zone, or tap an item then tap a zone (also Enter/Space on the native buttons). The
 * dragged item follows the pointer with a transform only — no layout thrash.
 */
export function useDragDrop({ onDrop, onHover, onTap }: DragDropOptions) {
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [hoverZone, setHoverZone] = useState<string | null>(null);
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const finish = useCallback(() => {
    start.current = null;
    setDrag(null);
    setHoverZone(null);
    onHover?.(null);
  }, [onHover]);

  const itemProps = (id: string, disabled = false) => ({
    'data-drag-id': id,
    'aria-pressed': selected === id,
    disabled,
    style: (drag?.id === id
      ? {
          transform: `translate(${String(drag.dx)}px, ${String(drag.dy)}px) scale(1.06)`,
          zIndex: 20,
          touchAction: 'none',
          position: 'relative',
        }
      : { touchAction: 'none' }) satisfies CSSProperties,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (disabled || event.button > 0) return;
      start.current = { id, x: event.clientX, y: event.clientY, moved: false };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const origin = start.current;
      if (origin?.id !== id) return;
      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      if (!origin.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      if (!origin.moved) {
        origin.moved = true;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Capture is a nicety; dragging still works without it.
        }
      }
      setDrag({ id, dx, dy });
      const zone = zoneAt(event.clientX, event.clientY, event.currentTarget);
      setHoverZone(zone);
      onHover?.(zone);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const origin = start.current;
      if (origin?.id !== id) return;
      if (origin.moved) {
        suppressClick.current = true;
        const zone = zoneAt(event.clientX, event.clientY, event.currentTarget);
        finish();
        setSelected(null);
        if (zone) onDrop(id, zone);
        return;
      }
      start.current = null;
    },
    onPointerCancel: () => {
      finish();
    },
    onClick: (event: MouseEvent<HTMLElement>) => {
      event.preventDefault();
      if (suppressClick.current) {
        suppressClick.current = false;
        return;
      }
      if (disabled) return;
      if (onTap) {
        onTap(id);
        return;
      }
      setSelected((current) => (current === id ? null : id));
    },
  });

  const zoneProps = (zoneId: string) => ({
    'data-drop-id': zoneId,
    'data-armed': selected !== null || undefined,
    'data-hover': hoverZone === zoneId || undefined,
    onClick: () => {
      if (selected === null) return;
      const item = selected;
      setSelected(null);
      onDrop(item, zoneId);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Escape') setSelected(null);
    },
  });

  return {
    selected,
    setSelected,
    dragging: drag?.id ?? null,
    hoverZone,
    itemProps,
    zoneProps,
  };
}
