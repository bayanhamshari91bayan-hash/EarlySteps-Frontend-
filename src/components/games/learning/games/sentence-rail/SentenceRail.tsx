import { useMemo, useState } from 'react';

import { SENTENCES } from '@/components/games/learning/content/sentences';
import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import { SequenceBoard } from '@/components/games/learning/kit/SequenceBoard';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';

const ROUNDS = 4;

/** Sentence train: drag word wagons behind the engine to build a meaningful sentence. */
export function SentenceRail({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const sentences = useMemo(() => pick(SENTENCES[level], ROUNDS, random), [level, random]);
  const [round, setRound] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [checks, setChecks] = useState(0);
  const [built, setBuilt] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const sentence = sentences[round];
  const items = useMemo(
    () =>
      sentence
        ? shuffle(
            sentence.words.map((word, i) => ({
              id: String(i),
              label: word,
              content: <span style={{ fontSize: '1.5rem' }}>{word}</span>,
            })),
            random,
          )
        : [],
    [sentence, random],
  );
  if (!sentence) return null;
  const answers = [
    sentence.words.map((_, i) => String(i)),
    ...(sentence.alternatives ?? []).map((order) => order.map(String)),
  ];

  return (
    <GameFrame
      scene="city"
      place="محطة القطار"
      instruction="رتّب عربات الكلمات خلف القاطرة لتصنع جملة مفيدة."
      speech={level === 'hard' ? 'رتّب الكلمات لتصنع جملة مفيدة' : sentence.words.join(' ')}
      step={{ current: round + 1, total: sentences.length }}
      mode={mode}
      hints={[
        `الجملة تبدأ بكلمة «${sentence.words[0] ?? ''}».`,
        'اقرأ الجملة بصوت عالٍ: هل لها معنى؟',
      ]}
      feedback={feedback}
    >
      <div className={kit.row} style={{ justifyContent: 'flex-start' }} aria-hidden="true">
        <Art id="train" size="4.5rem" />
        {built ? (
          <strong className={kit.pop} style={{ fontSize: '1.5rem' }}>
            {built}
          </strong>
        ) : null}
      </div>
      <SequenceBoard
        key={round}
        items={items}
        answers={answers}
        mode={mode}
        variant="words"
        slotLabel={(i) => `العربة ${String(i + 1)}`}
        checkLabel="انطلق بالقطار"
        onMessage={(tone, text) => {
          setFeedback({ tone, text });
        }}
        onSolved={(result) => {
          const nextCorrect = correct + (result.correct ? 1 : 0);
          const nextChecks = checks + result.wrongChecks;
          setCorrect(nextCorrect);
          setChecks(nextChecks);
          setBuilt(result.correct ? sentence.words.join(' ') : null);
          setFeedback(
            result.correct
              ? { tone: 'good', text: 'انطلق القطار! جملة صحيحة.' }
              : { tone: 'info', text: 'تم تسجيل الجملة.' },
          );
          window.setTimeout(() => {
            setFeedback(null);
            setBuilt(null);
            if (round + 1 < sentences.length) {
              setRound(round + 1);
              return;
            }
            sound('win');
            onComplete([
              { label: 'جمل صحيحة', value: outOf(nextCorrect, sentences.length) },
              { label: 'محاولات غير صحيحة', value: String(nextChecks) },
            ]);
          }, 1300);
        }}
      />
    </GameFrame>
  );
}
