import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';

import { cx } from '@/utils/classNames';

import styles from './kit.module.css';

export interface ConnectNode {
  id: string;
  /** Accessible name of the node (e.g. «الحرف ب», «صورة باب»). */
  label: string;
  content: ReactNode;
}

export interface ConnectLink {
  from: string;
  to: string;
}

export interface ConnectBoardProps {
  /** The start column (right side in RTL). */
  start: readonly ConnectNode[];
  /** The end column. */
  end: readonly ConnectNode[];
  links: readonly ConnectLink[];
  /** A link the child just tried that was not accepted (drawn briefly, dashed). */
  rejected?: ConnectLink | null;
  onConnect: (from: string, to: string) => void;
  /** Accessible name of the whole board. */
  label: string;
  /** Visual tone of accepted lines (assessment mode keeps a neutral colour). */
  tone?: 'success' | 'neutral';
}

interface Point {
  x: number;
  y: number;
}

const DRAG_THRESHOLD = 8;

function nodeAt(x: number, y: number): { id: string; side: string } | null {
  if (typeof document.elementsFromPoint !== 'function') return null;
  for (const element of document.elementsFromPoint(x, y)) {
    const node = element.closest<HTMLElement>('[data-node-id]');
    if (node?.dataset.nodeId && node.dataset.side) {
      return { id: node.dataset.nodeId, side: node.dataset.side };
    }
  }
  return null;
}

/**
 * Two columns joined by drawn lines: drag from one item to its partner (mouse, touch, stylus), or
 * tap one item then its partner (keyboard: Enter/Space on the native buttons). Lines are an SVG
 * overlay computed from the real element positions, so the layout can wrap on small screens.
 */
export function ConnectBoard({
  start,
  end,
  links,
  rejected = null,
  onConnect,
  label,
  tone = 'success',
}: ConnectBoardProps) {
  const box = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  const [anchors, setAnchors] = useState<Record<string, Point>>({});
  const [selected, setSelected] = useState<{ id: string; side: 'start' | 'end' } | null>(null);
  const [pointer, setPointer] = useState<Point | null>(null);
  const press = useRef<{
    id: string;
    side: 'start' | 'end';
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);

  const measure = useCallback(() => {
    const container = box.current;
    if (!container) return;
    const origin = container.getBoundingClientRect();
    const next: Record<string, Point> = {};
    nodes.current.forEach((element, key) => {
      const rect = element.getBoundingClientRect();
      const side = element.dataset.side;
      // RTL: the start column is on the right, so its anchor is its left edge, and vice versa.
      const startOnRight = getComputedStyle(container).direction !== 'ltr';
      const anchorLeft = (side === 'start') === startOnRight;
      next[key] = {
        x: (anchorLeft ? rect.left : rect.right) - origin.left,
        y: rect.top + rect.height / 2 - origin.top,
      };
    });
    setAnchors(next);
  }, []);

  useLayoutEffect(() => {
    measure();
    const container = box.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, [measure, start, end]);

  const key = (side: 'start' | 'end', id: string) => `${side}:${id}`;
  const linkedStart = new Set(links.map((link) => link.from));
  const linkedEnd = new Set(links.map((link) => link.to));

  const attempt = (a: { id: string; side: 'start' | 'end' }, b: { id: string; side: string }) => {
    if (a.side === b.side) return false;
    const from = a.side === 'start' ? a.id : b.id;
    const to = a.side === 'start' ? b.id : a.id;
    onConnect(from, to);
    return true;
  };

  const local = (event: PointerEvent): Point | null => {
    const container = box.current;
    if (!container) return null;
    const origin = container.getBoundingClientRect();
    return { x: event.clientX - origin.left, y: event.clientY - origin.top };
  };

  const renderNode = (node: ConnectNode, side: 'start' | 'end') => {
    const done = side === 'start' ? linkedStart.has(node.id) : linkedEnd.has(node.id);
    const isSelected = selected?.id === node.id && selected.side === side;
    return (
      <li key={node.id}>
        <button
          type="button"
          ref={(element) => {
            if (element) nodes.current.set(key(side, node.id), element);
            else nodes.current.delete(key(side, node.id));
          }}
          data-node-id={node.id}
          data-side={side}
          className={cx(
            styles.connectNode,
            done && styles.connectDone,
            isSelected && styles.connectSelected,
          )}
          aria-pressed={isSelected}
          aria-label={done ? `${node.label} (موصول)` : node.label}
          disabled={done}
          style={{ touchAction: 'none' }}
          onPointerDown={(event) => {
            if (done || event.button > 0) return;
            press.current = { id: node.id, side, x: event.clientX, y: event.clientY, moved: false };
          }}
          onPointerMove={(event) => {
            const current = press.current;
            if (current?.id !== node.id || current.side !== side) return;
            if (
              !current.moved &&
              Math.hypot(event.clientX - current.x, event.clientY - current.y) < DRAG_THRESHOLD
            ) {
              return;
            }
            if (!current.moved) {
              current.moved = true;
              setSelected({ id: node.id, side });
              try {
                event.currentTarget.setPointerCapture(event.pointerId);
              } catch {
                // Optional.
              }
            }
            setPointer(local(event));
          }}
          onPointerUp={(event) => {
            const current = press.current;
            press.current = null;
            if (!current?.moved) return;
            suppressClick.current = true;
            setPointer(null);
            setSelected(null);
            const target = nodeAt(event.clientX, event.clientY);
            if (target) attempt({ id: current.id, side: current.side }, target);
          }}
          onPointerCancel={() => {
            press.current = null;
            setPointer(null);
            setSelected(null);
          }}
          onClick={() => {
            if (suppressClick.current) {
              suppressClick.current = false;
              return;
            }
            if (selected && selected.side !== side) {
              attempt(selected, { id: node.id, side });
              setSelected(null);
              return;
            }
            setSelected(isSelected ? null : { id: node.id, side });
          }}
        >
          {node.content}
        </button>
      </li>
    );
  };

  const line = (from: string, to: string) => {
    const a = anchors[key('start', from)];
    const b = anchors[key('end', to)];
    return a && b ? { a, b } : null;
  };
  const selectedAnchor = selected ? anchors[key(selected.side, selected.id)] : undefined;
  const rejectedLine = rejected ? line(rejected.from, rejected.to) : null;

  return (
    <div ref={box} className={styles.connect} role="group" aria-label={label}>
      <ul className={styles.connectColumn} aria-label="العمود الأول">
        {start.map((node) => renderNode(node, 'start'))}
      </ul>
      <ul className={styles.connectColumn} aria-label="العمود الثاني">
        {end.map((node) => renderNode(node, 'end'))}
      </ul>
      <svg className={styles.connectLines} aria-hidden="true">
        {links.map((link) => {
          const points = line(link.from, link.to);
          return points ? (
            <line
              key={`${link.from}-${link.to}`}
              className={cx(styles.connectLine, tone === 'neutral' && styles.connectNeutral)}
              x1={points.a.x}
              y1={points.a.y}
              x2={points.b.x}
              y2={points.b.y}
            />
          ) : null;
        })}
        {rejectedLine ? (
          <line
            className={styles.connectRejected}
            x1={rejectedLine.a.x}
            y1={rejectedLine.a.y}
            x2={rejectedLine.b.x}
            y2={rejectedLine.b.y}
          />
        ) : null}
        {selectedAnchor && pointer ? (
          <line
            className={styles.connectPending}
            x1={selectedAnchor.x}
            y1={selectedAnchor.y}
            x2={pointer.x}
            y2={pointer.y}
          />
        ) : null}
      </svg>
    </div>
  );
}
