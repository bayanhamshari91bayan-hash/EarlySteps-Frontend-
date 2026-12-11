import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';
import { hiddenRounds } from './scene';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './HiddenObjects.module.css';

/** Hidden objects: find the requested things in a busy classroom scene by touching them. */
export function HiddenObjects({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const rounds = useMemo(() => hiddenRounds(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const round = rounds[index];
  if (!round) return null;

  const wordsOnly = level === 'hard';
  const left = round.targets.filter((item) => !found.includes(item.key));

  const touch = (key: string) => {
    if (found.includes(key)) return;
    const object = round.objects.find((item) => item.key === key);
    if (!object) return;
    if (!object.target) {
      sound('wrong');
      setMisses(misses + 1);
      setWrongKey(key);
      window.setTimeout(() => {
        setWrongKey(null);
      }, 400);
      setFeedback(
        mode === 'training'
          ? { tone: 'try', text: `هذا «${object.name}»، وليس في القائمة.` }
          : null,
      );
      return;
    }
    sound('correct');
    const next = [...found, key];
    setFound(next);
    setFeedback(mode === 'training' ? { tone: 'good', text: `وجدت «${object.name}»!` } : null);
    if (next.length < round.targets.length) return;
    window.setTimeout(() => {
      setFound([]);
      setFeedback(null);
      if (index + 1 < rounds.length) {
        setIndex(index + 1);
        return;
      }
      sound('win');
      const total = rounds.reduce((sum, entry) => sum + entry.targets.length, 0);
      onComplete([
        { label: 'أشياء وجدتها', value: outOf(total, total) },
        { label: 'لمسات في غير مكانها', value: String(misses) },
      ]);
    }, 1200);
  };

  const first = left[0];
  return (
    <GameFrame
      scene="school"
      place="غرفة الصف"
      instruction={
        wordsOnly
          ? 'اقرأ أسماء الأشياء وابحث عنها في الغرفة.'
          : 'ابحث عن الأشياء المرسومة في القائمة والمسها.'
      }
      speech={`ابحث عن: ${round.targets.map((item) => item.name).join('، ')}`}
      step={{ current: index + 1, total: rounds.length }}
      mode={mode}
      hints={
        first
          ? [
              `ابحث عن «${first.name}» في ${first.y < 50 ? 'أعلى' : 'أسفل'} الغرفة.`,
              `«${first.name}» في جهة ${first.x < 50 ? 'اليسار' : 'اليمين'}.`,
            ]
          : []
      }
      feedback={feedback}
    >
      <div className={styles.layout}>
        <ul className={styles.list} aria-label="قائمة البحث">
          {round.targets.map((item) => {
            const done = found.includes(item.key);
            return (
              <li key={item.key} className={cx(styles.wanted, done && styles.wantedDone)}>
                {wordsOnly ? null : <Art id={item.art} size="2.75rem" />}
                <span>{item.name}</span>
                <span className={styles.mark} aria-label={done ? 'تم' : 'لم يوجد بعد'}>
                  {done ? '✓' : '○'}
                </span>
              </li>
            );
          })}
        </ul>
        <div className={styles.room} dir="ltr" role="group" aria-label="مشهد الغرفة">
          <div className={styles.board} aria-hidden="true" />
          <div className={styles.floor} aria-hidden="true" />
          {round.objects.map((item) => {
            const done = found.includes(item.key);
            return (
              <button
                key={item.key}
                type="button"
                className={cx(
                  styles.object,
                  done && styles.objectFound,
                  wrongKey === item.key && kit.shake,
                )}
                style={{
                  insetInlineStart: `${String(item.x)}%`,
                  insetBlockStart: `${String(item.y)}%`,
                  inlineSize: `${String(item.size)}%`,
                  transform: `translate(-50%, -50%) rotate(${String(item.rotation)}deg)`,
                }}
                aria-label={item.name}
                aria-pressed={done}
                onClick={() => {
                  touch(item.key);
                }}
              >
                <Art id={item.art} />
              </button>
            );
          })}
        </div>
      </div>
    </GameFrame>
  );
}
