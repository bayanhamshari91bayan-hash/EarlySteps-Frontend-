import { CheckCircle2 } from 'lucide-react';
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';
import { lineTasks, SCALES } from './lineTasks';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './NumberLine.module.css';

const PAD = 4;

/** Number line: move the car forward (add) or back (subtract) by dragging, buttons or arrows. */
export function NumberLine({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const tasks = useMemo(() => lineTasks(level, random), [level, random]);
  const scale = SCALES[level];
  const [index, setIndex] = useState(0);
  const [position, setPosition] = useState(() => tasks[0]?.start ?? 0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const sound = useGameSound();
  const task = tasks[index];

  const percent = (n: number) => PAD + (n / scale.max) * (100 - PAD * 2);
  const move = (value: number) => {
    if (locked) return;
    setPosition(Math.max(0, Math.min(scale.max, Math.round(value))));
  };
  const fromPointer = (event: PointerEvent) => {
    const rect = track.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const ratio = (((event.clientX - rect.left) / rect.width) * 100 - PAD) / (100 - PAD * 2);
    move(ratio * scale.max);
  };

  const check = () => {
    if (!task) return;
    const ok = position === task.target;
    if (!ok && mode === 'training') {
      sound('wrong');
      setMistakes(mistakes + 1);
      setFeedback({
        tone: 'try',
        text: position < task.target ? 'لم تصل بعد. تقدّم أكثر.' : 'تجاوزت الهدف. ارجع قليلًا.',
      });
      return;
    }
    sound(ok ? 'correct' : 'tap');
    const nextCorrect = correct + (ok ? 1 : 0);
    setCorrect(nextCorrect);
    if (!ok) setMistakes(mistakes + 1);
    setLocked(true);
    setFeedback(
      ok
        ? { tone: 'good', text: `وصلت إلى ${String(task.target)}!` }
        : { tone: 'info', text: 'تم تسجيل الإجابة.' },
    );
    window.setTimeout(() => {
      setLocked(false);
      setFeedback(null);
      const next = tasks[index + 1];
      if (!next) {
        sound('win');
        onComplete([
          { label: 'مهام خط الأعداد', value: outOf(nextCorrect, tasks.length) },
          { label: 'محاولات غير صحيحة', value: String(mistakes + (ok ? 0 : 1)) },
        ]);
        return;
      }
      setIndex(index + 1);
      setPosition(next.start);
    }, 1100);
  };

  if (!task) return null;
  const ticks = Array.from({ length: scale.max + 1 }, (_, n) => n).filter(
    (n) => scale.max <= 20 || n % 5 === 0,
  );

  return (
    <GameFrame
      scene="city"
      place="طريق الأعداد"
      instruction={task.text}
      step={{ current: index + 1, total: tasks.length }}
      mode={mode}
      hints={[
        'التقدّم يعني الجمع (إلى اليمين على الخط)، والرجوع يعني الطرح.',
        `عدّ الخطوات واحدة واحدة من ${String(task.start)}.`,
      ]}
      feedback={feedback}
    >
      <div className={styles.road}>
        <div
          ref={track}
          className={styles.track}
          dir="ltr"
          role="slider"
          tabIndex={0}
          aria-label="موقع السيارة على خط الأعداد"
          aria-valuemin={0}
          aria-valuemax={scale.max}
          aria-valuenow={position}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key === 'ArrowRight') move(position + 1);
            if (event.key === 'ArrowLeft') move(position - 1);
            if (event.key === 'PageUp') move(position + 10);
            if (event.key === 'PageDown') move(position - 10);
          }}
          onPointerDown={(event) => {
            dragging.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            fromPointer(event);
          }}
          onPointerMove={(event) => {
            if (dragging.current) fromPointer(event);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          style={{ touchAction: 'none' }}
        >
          <div className={styles.line} />
          {ticks.map((n) => (
            <span
              key={n}
              className={styles.tick}
              style={{ left: `${String(percent(n))}%` }}
              data-major={n % scale.labelEvery === 0 || undefined}
            >
              {n % scale.labelEvery === 0 ? <span className={styles.label}>{n}</span> : null}
            </span>
          ))}
          <span
            className={styles.startFlag}
            style={{ left: `${String(percent(task.start))}%` }}
            aria-hidden="true"
          />
          <span
            className={styles.car}
            style={{ left: `${String(percent(position))}%` }}
            aria-hidden="true"
          >
            <Art id="car" size="3.5rem" />
          </span>
        </div>
        <p className={styles.readout}>{`السيارة عند: ${String(position)}`}</p>
        <div className={kit.toolbar} dir="ltr">
          {scale.steps.map((step) => (
            <button
              key={step}
              type="button"
              className={kit.tool}
              onClick={() => {
                move(position + step);
              }}
              disabled={locked}
            >
              {step > 0 ? `+${String(step)}` : String(step)}
            </button>
          ))}
        </div>
        <button type="button" className={kit.primary} onClick={check} disabled={locked}>
          <CheckCircle2 aria-hidden="true" />
          وصلت
        </button>
      </div>
    </GameFrame>
  );
}
