import { CheckCircle2, Minus, Plus } from 'lucide-react';
import { useMemo, useRef, useState, type PointerEvent } from 'react';

import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';
import { angleFrom, clockTasks, digital, MINUTE_STEP, snapHour, snapMinute } from './clockTasks';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './ClockMaster.module.css';

type Hand = 'hour' | 'minute';
const C = 120;

function handEnd(angle: number, length: number): { x: number; y: number } {
  const rad = (angle * Math.PI) / 180;
  return { x: C + Math.sin(rad) * length, y: C - Math.cos(rad) * length };
}

/** Clock of the day: drag the hour and minute hands (or use the buttons) to the activity time. */
export function ClockMaster({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const tasks = useMemo(() => clockTasks(level, random), [level, random]);
  const step = MINUTE_STEP[level];
  const [index, setIndex] = useState(0);
  const [hour, setHour] = useState(12);
  const [minute, setMinute] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const dragging = useRef<Hand | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const sound = useGameSound();
  const task = tasks[index];
  if (!task) return null;

  const hourAngle = (hour % 12) * 30 + minute * 0.5;
  const minuteAngle = minute * 6;
  const hourTip = handEnd(hourAngle, 55);
  const minuteTip = handEnd(minuteAngle, 88);

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const hand = dragging.current;
    const rect = svg.current?.getBoundingClientRect();
    if (!hand || !rect || rect.width === 0 || locked) return;
    const scale = 240 / rect.width;
    const angle = angleFrom(
      (event.clientX - rect.left) * scale - C,
      (event.clientY - rect.top) * scale - C,
    );
    if (hand === 'minute') setMinute(snapMinute(angle, step));
    else setHour(snapHour(angle, minute));
  };

  const shiftHour = (delta: number) => {
    if (!locked) setHour(((((hour - 1 + delta) % 12) + 12) % 12) + 1);
  };
  const shiftMinute = (delta: number) => {
    if (!locked) setMinute((((minute + delta * step) % 60) + 60) % 60);
  };

  const check = () => {
    const ok = hour === task.hour && minute === task.minute;
    if (!ok && mode === 'training') {
      sound('wrong');
      setMistakes(mistakes + 1);
      const parts: string[] = [];
      if (minute !== task.minute) parts.push('العقرب الطويل (الدقائق) ليس في مكانه.');
      if (hour !== task.hour) parts.push('العقرب القصير (الساعات) ليس في مكانه.');
      setFeedback({ tone: 'try', text: parts.join(' ') });
      return;
    }
    sound(ok ? 'correct' : 'tap');
    const nextCorrect = correct + (ok ? 1 : 0);
    setCorrect(nextCorrect);
    if (!ok) setMistakes(mistakes + 1);
    setLocked(true);
    setFeedback(
      ok
        ? { tone: 'good', text: `أحسنت! الساعة ${task.words}.` }
        : { tone: 'info', text: 'تم تسجيل الإجابة.' },
    );
    window.setTimeout(() => {
      setLocked(false);
      setFeedback(null);
      setHour(12);
      setMinute(0);
      if (index + 1 < tasks.length) {
        setIndex(index + 1);
        return;
      }
      sound('win');
      onComplete([
        { label: 'أوقات صحيحة', value: outOf(nextCorrect, tasks.length) },
        { label: 'محاولات غير صحيحة', value: String(mistakes + (ok ? 0 : 1)) },
      ]);
    }, 1300);
  };

  const minuteHint =
    task.minute === 0
      ? 'العقرب الطويل يشير إلى 12.'
      : `العقرب الطويل يشير إلى ${String(task.minute / 5 || 12)}.`;

  return (
    <GameFrame
      scene="home"
      place="ساعة اليوم"
      instruction="حرّك العقارب إلى الوقت المطلوب، ثم اضغط «تحقّق»."
      speech={`${task.activity} في الساعة ${task.words}`}
      step={{ current: index + 1, total: tasks.length }}
      mode={mode}
      hints={[minuteHint, `العقرب القصير قريب من ${String(task.hour)}.`]}
      feedback={feedback}
    >
      <div className={styles.room}>
        <div className={styles.card}>
          <p className={styles.activity}>{task.activity}</p>
          <p className={styles.words}>{`الساعة ${task.words}`}</p>
          {level === 'hard' ? null : (
            <p className={styles.digital} dir="ltr">
              {digital(task.hour, task.minute)}
            </p>
          )}
        </div>
        <svg
          ref={svg}
          viewBox="0 0 240 240"
          className={styles.clock}
          role="img"
          aria-label={`الساعة الآن ${digital(hour, minute)}`}
          onPointerMove={onMove}
          onPointerUp={() => (dragging.current = null)}
          onPointerCancel={() => (dragging.current = null)}
        >
          <circle cx={C} cy={C} r="114" className={styles.rim} />
          <circle cx={C} cy={C} r="104" className={styles.face} />
          {Array.from({ length: 60 }, (_, i) => {
            const a = handEnd(i * 6, 100);
            const b = handEnd(i * 6, i % 5 === 0 ? 90 : 96);
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={i % 5 === 0 ? styles.tickBig : styles.tick}
              />
            );
          })}
          {Array.from({ length: 12 }, (_, i) => {
            const p = handEnd((i + 1) * 30, 76);
            return (
              <text key={i} x={p.x} y={p.y + 7} textAnchor="middle" className={styles.number}>
                {i + 1}
              </text>
            );
          })}
          <g
            className={styles.handHour}
            onPointerDown={(event) => {
              dragging.current = 'hour';
              svg.current?.setPointerCapture(event.pointerId);
            }}
          >
            <line x1={C} y1={C} x2={hourTip.x} y2={hourTip.y} className={styles.grab} />
            <line x1={C} y1={C} x2={hourTip.x} y2={hourTip.y} />
          </g>
          <g
            className={styles.handMinute}
            onPointerDown={(event) => {
              dragging.current = 'minute';
              svg.current?.setPointerCapture(event.pointerId);
            }}
          >
            <line x1={C} y1={C} x2={minuteTip.x} y2={minuteTip.y} className={styles.grab} />
            <line x1={C} y1={C} x2={minuteTip.x} y2={minuteTip.y} />
            <circle cx={minuteTip.x} cy={minuteTip.y} r="7" />
          </g>
          <circle cx={C} cy={C} r="8" className={styles.pin} />
        </svg>
        <div className={styles.controls}>
          <div className={styles.dial} role="group" aria-label="عقرب الساعات (القصير)">
            <span>العقرب القصير</span>
            <button
              type="button"
              className={kit.tool}
              aria-label="ساعة للخلف"
              onClick={() => {
                shiftHour(-1);
              }}
            >
              <Minus aria-hidden="true" />
            </button>
            <button
              type="button"
              className={kit.tool}
              aria-label="ساعة للأمام"
              onClick={() => {
                shiftHour(1);
              }}
            >
              <Plus aria-hidden="true" />
            </button>
          </div>
          <div className={styles.dial} role="group" aria-label="عقرب الدقائق (الطويل)">
            <span>العقرب الطويل</span>
            <button
              type="button"
              className={kit.tool}
              aria-label={`${String(step)} دقيقة للخلف`}
              onClick={() => {
                shiftMinute(-1);
              }}
            >
              <Minus aria-hidden="true" />
            </button>
            <button
              type="button"
              className={kit.tool}
              aria-label={`${String(step)} دقيقة للأمام`}
              onClick={() => {
                shiftMinute(1);
              }}
            >
              <Plus aria-hidden="true" />
            </button>
          </div>
          {mode === 'training' ? (
            <p className={styles.readout} dir="ltr" aria-hidden="true">
              {digital(hour, minute)}
            </p>
          ) : null}
          <button type="button" className={kit.primary} onClick={check} disabled={locked}>
            <CheckCircle2 aria-hidden="true" />
            تحقّق
          </button>
        </div>
      </div>
    </GameFrame>
  );
}
