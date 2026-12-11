import { useMemo, useState } from 'react';

import type { Difficulty } from '@/components/games/real/types';
import { ROUTINES, type Routine } from '@/components/games/learning/content/stories';
import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import { SequenceBoard } from '@/components/games/learning/kit/SequenceBoard';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';

import styles from './StoryOrder.module.css';

const SCENES: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 5 };

/** First, last and evenly spread middle scenes, keeping the story order. */
function trim(routine: Routine, count: number) {
  const all = routine.scenes;
  if (all.length <= count) return all;
  const step = (all.length - 1) / (count - 1);
  return Array.from({ length: count }, (_, i) => all[Math.round(i * step)]).filter(
    (scene): scene is (typeof all)[number] => scene !== undefined,
  );
}

/** Story strip: put illustrated scenes of an everyday routine in their logical order. */
export function StoryOrder({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const rounds = useMemo(() => {
    const pool = level === 'hard' ? ROUTINES.filter((r) => r.scenes.length >= 5) : ROUTINES;
    const chosen =
      level === 'hard'
        ? [
            ...pool,
            ...pick(
              ROUTINES.filter((r) => r.scenes.length < 5),
              1,
              random,
            ),
          ]
        : pick(pool, 2, random);
    return chosen.slice(0, 2).map((routine) => ({
      routine,
      scenes: trim(routine, Math.min(SCENES[level], routine.scenes.length)),
    }));
  }, [level, random]);
  const [round, setRound] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrongChecks, setWrongChecks] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const current = rounds[round];
  const items = useMemo(
    () =>
      current
        ? shuffle(
            current.scenes.map((scene, i) => ({
              id: String(i),
              label: scene.caption,
              content: (
                <span className={styles.scene}>
                  <span className={styles.sceneArt}>
                    {scene.art.map((art) => (
                      <Art key={art} id={art} size="3.5rem" />
                    ))}
                  </span>
                  <span className={styles.caption}>{scene.caption}</span>
                </span>
              ),
            })),
            random,
          )
        : [],
    [current, random],
  );
  if (!current) return null;

  return (
    <GameFrame
      scene="home"
      place="شريط الحكاية"
      instruction={`${current.routine.title}: رتّب المشاهد من الأول إلى الأخير.`}
      speech={`${current.routine.title}. ${current.scenes.map((scene) => scene.caption).join('. ')}`}
      step={{ current: round + 1, total: rounds.length }}
      mode={mode}
      hints={[
        'ماذا يحدث أولًا؟ ابدأ به.',
        `المشهد الأخير: ${current.scenes[current.scenes.length - 1]?.caption ?? ''}`,
      ]}
      feedback={feedback}
    >
      <SequenceBoard
        key={current.routine.id}
        items={items}
        answers={[current.scenes.map((_, i) => String(i))]}
        mode={mode}
        slotLabel={(i) => `المشهد ${String(i + 1)}`}
        onMessage={(tone, text) => {
          setFeedback({ tone, text });
        }}
        onSolved={(result) => {
          const nextCorrect = correct + (result.correct ? 1 : 0);
          const nextWrong = wrongChecks + result.wrongChecks;
          setCorrect(nextCorrect);
          setWrongChecks(nextWrong);
          setFeedback(
            result.correct
              ? { tone: 'good', text: 'أحسنت! الحكاية مرتّبة.' }
              : { tone: 'info', text: 'تم تسجيل الترتيب.' },
          );
          window.setTimeout(() => {
            setFeedback(null);
            if (round + 1 < rounds.length) {
              setRound(round + 1);
              return;
            }
            sound('win');
            onComplete([
              { label: 'حكايات مرتّبة', value: outOf(nextCorrect, rounds.length) },
              { label: 'محاولات ترتيب غير صحيحة', value: String(nextWrong) },
            ]);
          }, 1000);
        }}
      />
    </GameFrame>
  );
}
