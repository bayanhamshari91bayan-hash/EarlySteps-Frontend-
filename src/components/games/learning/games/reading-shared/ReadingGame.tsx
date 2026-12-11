import { BookOpen } from 'lucide-react';
import { useMemo, useState } from 'react';

import type { ReadingText } from '@/components/games/learning/content/reading';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback, type Scene } from '@/components/games/learning/kit/GameFrame';
import { pick } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';
import { MissionView, Passage } from './Missions';

import kit from '@/components/games/learning/kit/kit.module.css';

export interface ReadingGameProps extends LearningGameProps {
  texts: readonly ReadingText[];
  scene: Scene;
  place: string;
  count: number;
}

/** Read a text, then complete its missions one by one (shared by the two reading games). */
export function ReadingGame({
  texts,
  scene,
  place,
  count,
  level: _level,
  mode,
  onComplete,
  random = Math.random,
}: ReadingGameProps) {
  const chosen = useMemo(() => pick(texts, count, random), [texts, count, random]);
  const [textIndex, setTextIndex] = useState(0);
  const [missionIndex, setMissionIndex] = useState(-1);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const text = chosen[textIndex];
  if (!text) return null;
  const mission = missionIndex >= 0 ? text.missions[missionIndex] : undefined;
  const totalMissions = chosen.reduce((sum, item) => sum + item.missions.length, 0);
  const doneBefore = chosen
    .slice(0, textIndex)
    .reduce((sum, item) => sum + item.missions.length, 0);

  return (
    <GameFrame
      scene={scene}
      place={place}
      instruction={mission ? mission.prompt : 'اقرأ النص جيدًا، ثم ابدأ المهام.'}
      speech={mission ? mission.prompt : text.sentences.join(' ')}
      step={{
        current: Math.min(totalMissions, doneBefore + Math.max(0, missionIndex) + 1),
        total: totalMissions,
      }}
      mode={mode}
      hints={['ارجع إلى النص واقرأ الجملة التي تتحدث عن السؤال.']}
      feedback={feedback}
    >
      <div className={kit.boardColumn} style={{ alignItems: 'stretch' }}>
        {mission?.kind === 'highlight' ? null : <Passage text={text} />}
        {mission ? (
          <MissionView
            key={`${text.id}-${String(missionIndex)}`}
            mission={mission}
            text={text}
            mode={mode}
            random={random}
            onMessage={(tone, message) => {
              setFeedback({ tone, text: message });
            }}
            onDone={(result) => {
              const nextCorrect = correct + (result.correct ? 1 : 0);
              const nextWrong = wrong + result.wrong;
              setCorrect(nextCorrect);
              setWrong(nextWrong);
              setFeedback(result.correct ? { tone: 'good', text: 'مهمة منجزة!' } : null);
              if (missionIndex + 1 < text.missions.length) {
                setMissionIndex(missionIndex + 1);
                return;
              }
              if (textIndex + 1 < chosen.length) {
                setTextIndex(textIndex + 1);
                setMissionIndex(-1);
                return;
              }
              sound('win');
              onComplete([
                { label: 'نصوص قُرئت', value: String(chosen.length) },
                { label: 'مهام صحيحة', value: outOf(nextCorrect, totalMissions) },
                { label: 'محاولات غير صحيحة', value: String(nextWrong) },
              ]);
            }}
          />
        ) : (
          <button
            type="button"
            className={kit.primary}
            style={{ justifySelf: 'center' }}
            onClick={() => {
              setMissionIndex(0);
              setFeedback(null);
            }}
          >
            <BookOpen aria-hidden="true" />
            قرأت النص، ابدأ المهام
          </button>
        )}
      </div>
    </GameFrame>
  );
}
