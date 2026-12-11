import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { cx } from '@/utils/classNames';

import type { PlayMode } from '../types';
import { useGameSound } from './settings';
import { useDragDrop } from './useDragDrop';

import styles from './kit.module.css';

export interface SequenceItem {
  id: string;
  label: string;
  content: ReactNode;
}

export interface SequenceResult {
  correct: boolean;
  /** Checks that were not right before this one. */
  wrongChecks: number;
}

export interface SequenceBoardProps {
  /** Items in the order shown to the child (already shuffled). */
  items: readonly SequenceItem[];
  /** The ids in the right order (alternatives allowed, e.g. two valid sentences). */
  answers: readonly (readonly string[])[];
  mode: PlayMode;
  onSolved: (result: SequenceResult) => void;
  onMessage: (tone: 'good' | 'try' | 'info', text: string) => void;
  /** Visual style of the slots. */
  variant?: 'strip' | 'train' | 'words';
  slotLabel?: (index: number) => string;
  checkLabel?: string;
}

/**
 * Put items in order: drag into a numbered slot, or tap an item to send it to the next free slot;
 * tap a filled slot to take it back. «تحقّق» compares with the answer — training marks the
 * misplaced slots, assessment only records the check.
 */
export function SequenceBoard({
  items,
  answers,
  mode,
  onSolved,
  onMessage,
  variant = 'strip',
  slotLabel = (index) => `الخانة ${String(index + 1)}`,
  checkLabel = 'تحقّق من الترتيب',
}: SequenceBoardProps) {
  const length = answers[0]?.length ?? items.length;
  const [slots, setSlots] = useState<(string | null)[]>(() => Array.from({ length }, () => null));
  const [wrong, setWrong] = useState<number[]>([]);
  const [checks, setChecks] = useState(0);
  const [done, setDone] = useState(false);
  const sound = useGameSound();

  const put = (id: string, at?: number) => {
    if (done || slots.includes(id)) return;
    const target = at ?? slots.findIndex((slot) => slot === null);
    if (target < 0 || slots[target] !== null) return;
    sound('tap');
    setWrong([]);
    setSlots(slots.map((slot, i) => (i === target ? id : slot)));
  };

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item, zone) => {
      put(item, Number(zone.replace('seq-', '')));
    },
    onTap: (item) => {
      put(item);
    },
  });

  const check = () => {
    const order = slots.filter((slot): slot is string => slot !== null);
    if (order.length < length) return;
    const best = answers.find((answer) => answer.every((id, i) => order[i] === id));
    if (best) {
      sound('correct');
      setDone(true);
      onSolved({ correct: true, wrongChecks: checks });
      return;
    }
    setChecks(checks + 1);
    if (mode === 'assessment') {
      setDone(true);
      onSolved({ correct: false, wrongChecks: checks + 1 });
      return;
    }
    sound('wrong');
    const reference = answers[0] ?? [];
    setWrong(order.flatMap((id, i) => (reference[i] === id ? [] : [i])));
    onMessage('try', 'بعض القطع في غير مكانها. غيّر المظلّل منها.');
  };

  const byId = (id: string | null) => items.find((item) => item.id === id);

  return (
    <div className={styles.sequence} data-variant={variant}>
      <ol className={styles.sequenceSlots} aria-label="الترتيب">
        {slots.map((slot, i) => {
          const item = byId(slot);
          return (
            <li key={i} className={styles.sequenceSlotWrap}>
              <span className={styles.sequenceNumber} aria-hidden="true">
                {String(i + 1)}
              </span>
              <button
                type="button"
                className={cx(
                  styles.zone,
                  styles.sequenceSlot,
                  item && styles.zoneFilled,
                  wrong.includes(i) && styles.sequenceWrong,
                )}
                aria-label={`${slotLabel(i)}: ${item ? item.label : 'فارغة'}`}
                {...zoneProps(`seq-${String(i)}`)}
                onClick={() => {
                  if (done) return;
                  if (item) {
                    setSlots(slots.map((value, j) => (j === i ? null : value)));
                    setWrong([]);
                    return;
                  }
                  zoneProps(`seq-${String(i)}`).onClick();
                }}
              >
                {item ? item.content : null}
              </button>
            </li>
          );
        })}
      </ol>
      <div className={styles.sequencePool} role="group" aria-label="القطع">
        {items.map((item) =>
          slots.includes(item.id) ? null : (
            <button
              key={item.id}
              type="button"
              className={cx(styles.tile, styles.sequenceTile)}
              aria-label={item.label}
              {...itemProps(item.id, done)}
            >
              {item.content}
            </button>
          ),
        )}
      </div>
      {done ? null : (
        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.tool}
            disabled={slots.every((slot) => slot === null)}
            onClick={() => {
              setSlots(slots.map(() => null));
              setWrong([]);
            }}
          >
            <RotateCcw aria-hidden="true" />
            <span className={styles.toolText}>إعادة</span>
          </button>
          <button
            type="button"
            className={styles.primary}
            disabled={slots.includes(null)}
            onClick={check}
          >
            <CheckCircle2 aria-hidden="true" />
            {checkLabel}
          </button>
        </div>
      )}
    </div>
  );
}
