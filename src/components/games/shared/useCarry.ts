import { useRef, type PointerEvent } from 'react'; // Pointer capture keeps a finger attached to its piece. A short press remains a native click.
export function useCarry(drop?: (from: string, to: string) => void) {
  const drag = useRef<{
    piece: HTMLElement;
    x: number;
    y: number;
    pointer: number;
    moving: boolean;
  } | null>(null);
  const suppress = useRef(false);
  function clear() {
    const d = drag.current;
    if (d) {
      d.piece.style.removeProperty('translate');
      d.piece.removeAttribute('data-flying');
      drag.current = null;
    }
  }
  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      suppress.current = false;
      if (e.button !== 0 || !e.isPrimary || !(e.target instanceof Element)) return;
      const piece = e.target.closest<HTMLElement>('[data-piece]');
      if (!piece || piece.matches(':disabled') || e.target.closest('[data-no-drag]')) return;
      drag.current = { piece, x: e.clientX, y: e.clientY, pointer: e.pointerId, moving: false };
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const d = drag.current;
      if (d?.pointer !== e.pointerId) return;
      const x = e.clientX - d.x,
        y = e.clientY - d.y;
      if (!d.moving && Math.hypot(x, y) < 9) return;
      d.moving = true;
      d.piece.setPointerCapture(e.pointerId);
      d.piece.dataset.flying = 'yes';
      d.piece.style.translate = String(x) + 'px ' + String(y) + 'px';
    },
    onPointerCancel: clear,
    onLostPointerCapture(e: PointerEvent<HTMLElement>) {
      if (e.target === drag.current?.piece) clear();
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const d = drag.current;
      if (d?.pointer !== e.pointerId) return;
      clear();
      if (!d.moving) return;
      suppress.current = true;
      const target = document
        .elementsFromPoint(e.clientX, e.clientY)
        .map((n) => n.closest<HTMLElement>('[data-dock]'))
        .find((n) => n && e.currentTarget.contains(n));
      if (target) {
        if (drop) drop(d.piece.dataset.piece ?? '', target.dataset.dock ?? '');
        else d.piece.click();
      }
    },
    onClickCapture(e: React.MouseEvent<HTMLElement>) {
      if (suppress.current && e.detail > 0) {
        e.preventDefault();
        e.stopPropagation();
        suppress.current = false;
      }
    },
  };
}
