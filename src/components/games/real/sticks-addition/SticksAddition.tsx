import { Fragment, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';

import { ProgressBar } from '@/components/ui/Feedback';
import { cx } from '@/utils/classNames';

import { useGameSound } from '@/components/games/learning/kit/settings';
import { useRoundLog } from '@/components/games/shared/roundLog';

import { numberChoices } from '../numberChoices';
import type { EngineProps, SticksAdditionLevel } from '../types';

import styles from './SticksAddition.module.css';

type Zone = 'first' | 'second';

interface Drag {
  pointerId: number;
  from: 'box' | Zone;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
}

const DRAG_THRESHOLD_PX = 8;
const ZONE_LABELS: Record<Zone, string> = {
  first: 'العدد الأول',
  second: 'العدد الثاني',
};

/**
 * «عيدان الجمع» — addition with counting sticks. For «3 + 2» the child moves 3 sticks from the box
 * into «العدد الأول» and 2 into «العدد الثاني» (drag, or tap a stick then tap the box; tapping a
 * stick inside a box returns it), presses «دمج», sees all sticks together and picks how many
 * there are. One attempt per problem: the build and the count are recorded and the game moves on.
 * Nothing is timed.
 */
export function SticksAddition({
  level,
  onComplete,
  random = Math.random,
}: EngineProps<SticksAdditionLevel>) {
  const [index, setIndex] = useState(0);
  const [counts, setCounts] = useState<Record<Zone, number>>({
    first: 0,
    second: 0,
  });
  const [held, setHeld] = useState(false);
  const [merged, setMerged] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [drag, setDrag] = useState<Drag | null>(null);
  const justDragged = useRef(false);
  const finished = useRef(false);
  const recordRound = useRoundLog();
  const sound = useGameSound();
  const total = level.problems.length;
  const problem = level.problems[index];
  const inBox = level.sticks - counts.first - counts.second;
  const sum = problem ? problem.a + problem.b : 0;
  const choices = useMemo(() => numberChoices(sum, 3, random), [sum, random]);

  useEffect(() => {
    if (finished.current || index < total) return;
    finished.current = true;
    onComplete([
      {
        label: 'الإجابات الصحيحة',
        value: `${correct.toString()} من ${total.toString()}`,
      },
    ]);
  }, [index, total, correct, onComplete]);

  const put = (zone: Zone) => {
    setHeld(false);
    if (merged || inBox <= 0) return;
    setCounts((current) => ({ ...current, [zone]: current[zone] + 1 }));
    sound('tap');
  };
  const takeBack = (zone: Zone) => {
    if (merged || counts[zone] <= 0) return;
    setCounts((current) => ({ ...current, [zone]: current[zone] - 1 }));
  };

  const merge = () => {
    if (!problem || merged) return;
    setMerged(true);
    sound('correct');
  };

  const answer = (value: number) => {
    if (!problem || !merged) return;
    const built = counts.first === problem.a && counts.second === problem.b;
    const isCorrect = built && value === sum;
    recordRound({
      prompt: `كوّن بالعيدان: ${problem.a.toString()} + ${problem.b.toString()}`,
      childAnswer: `العيدان: ${counts.first.toString()} + ${counts.second.toString()}، المجموع: ${value.toString()}`,
      correctAnswer: `العيدان: ${problem.a.toString()} + ${problem.b.toString()}، المجموع: ${sum.toString()}`,
      isCorrect,
      attempts: 1,
    });
    if (isCorrect) setCorrect((count) => count + 1);
    sound(index + 1 < total ? 'tap' : 'win');
    setCounts({ first: 0, second: 0 });
    setMerged(false);
    setHeld(false);
    setIndex((current) => current + 1);
  };

  const onPointerDown = (from: Drag['from'], event: PointerEvent<HTMLButtonElement>) => {
    if (merged) return;
    if (typeof event.currentTarget.setPointerCapture === 'function') {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setDrag({
      pointerId: event.pointerId,
      from,
      startX: event.clientX,
      startY: event.clientY,
      dx: 0,
      dy: 0,
    });
  };
  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag?.pointerId !== event.pointerId) return;
    setDrag({
      ...drag,
      dx: event.clientX - drag.startX,
      dy: event.clientY - drag.startY,
    });
  };
  const onPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag?.pointerId !== event.pointerId) return;
    const moved = Math.hypot(drag.dx, drag.dy) > DRAG_THRESHOLD_PX;
    setDrag(null);
    if (!moved) return;
    justDragged.current = true;
    const under =
      typeof document.elementsFromPoint === 'function'
        ? document.elementsFromPoint(event.clientX, event.clientY)
        : [];
    const target = under.find((element) => element instanceof HTMLElement && element.dataset.drop);
    const to = target instanceof HTMLElement ? target.dataset.drop : undefined;
    if (to === drag.from) return;
    if (drag.from !== 'box') takeBack(drag.from);
    if (to === 'first' || to === 'second') {
      if (drag.from === 'box') put(to);
      else setCounts((current) => ({ ...current, [to]: current[to] + 1 }));
    }
  };
  const consumeDrag = () => {
    const was = justDragged.current;
    justDragged.current = false;
    return was;
  };

  const dragStyle = (from: Drag['from'], position: number) =>
    drag?.from === from && position === 0
      ? {
          transform: `translate(${drag.dx.toString()}px, ${drag.dy.toString()}px)`,
        }
      : undefined;

  const sticks = (count: number, from: Drag['from'], label: string) =>
    Array.from({ length: count }, (_, position) => (
      <button
        key={position}
        type="button"
        className={cx(styles.stick, from === 'box' && held && position === 0 && styles.held)}
        aria-label={label}
        disabled={merged}
        style={dragStyle(from, position)}
        onPointerDown={(event) => {
          onPointerDown(from, event);
        }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onClick={(event) => {
          event.stopPropagation();
          if (consumeDrag()) return;
          if (from === 'box') setHeld(!held);
          else if (held) put(from);
          else takeBack(from);
        }}
      />
    ));

  if (!problem) return <p className={styles.status}>أحسنت! انتهت عمليات الجمع.</p>;

  return (
    <div className={styles.game}>
      <p className={styles.prompt}>
        كوّن بالعيدان: {`${problem.a.toString()} + ${problem.b.toString()}`}
      </p>
      <ProgressBar
        label="عمليات الجمع"
        value={index}
        max={total}
        tone="success"
        showLabel
        valueText={`${index.toString()} من ${total.toString()}`}
      />
      <div className={styles.box} data-drop="box" role="group" aria-label="صندوق العيدان">
        <div className={styles.row}>{sticks(inBox, 'box', 'عود في الصندوق')}</div>
      </div>

      <div className={styles.sum}>
        {(['first', 'second'] as const).map((zone, position) => (
          <Fragment key={zone}>
            {position === 1 && (
              <span className={styles.sign} aria-hidden="true">
                +
              </span>
            )}
            <div
              role="button"
              tabIndex={merged ? -1 : 0}
              data-drop={zone}
              className={cx(styles.zone, styles[zone], held && styles.ready)}
              aria-label={`${ZONE_LABELS[zone]}: ${counts[zone].toString()} عيدان${held ? ' — ضع العود هنا' : ''}`}
              onClick={() => {
                if (held) put(zone);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  put(zone);
                }
              }}
            >
              <span className={styles.caption}>{ZONE_LABELS[zone]}</span>
              <div className={styles.row}>
                {sticks(counts[zone], zone, `عود في ${ZONE_LABELS[zone]}`)}
              </div>
              <span className={styles.count} aria-hidden="true">
                {counts[zone]}
              </span>
            </div>
          </Fragment>
        ))}
      </div>

      {merged ? (
        <div className={styles.result}>
          <span className={styles.caption}>ناتج الجمع</span>
          <div className={styles.row} aria-label={`${sum.toString()} عيدان معاً`} role="img">
            {Array.from({ length: sum }, (_, position) => (
              <span key={position} className={cx(styles.stick, styles.still)} />
            ))}
          </div>
          <div className={styles.choices} role="group" aria-label="كم عوداً صار المجموع؟">
            {choices.map((value) => (
              <button
                key={value}
                type="button"
                className={styles.choice}
                onClick={() => {
                  answer(value);
                }}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button type="button" className={styles.merge} onClick={merge}>
          دمج
        </button>
      )}
    </div>
  );
}
