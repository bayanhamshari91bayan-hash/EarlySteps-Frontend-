import { RotateCcw, Undo2, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { cx } from '@/utils/classNames';

import type { Difficulty } from '@/components/games/real/types';
import { DIGIT_NAMES } from '@/components/games/learning/content/digits';
import { PICTURE_WORDS } from '@/components/games/learning/content/words';
import { Art, type ArtId } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { pick } from '@/components/games/learning/kit/random';
import { useGameSound, useLearningSettings } from '@/components/games/learning/kit/settings';
import { speakArabic, stopSpeech } from '@/components/games/learning/kit/speech';
import type { LearningGameProps } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './AuditoryMemory.module.css';

interface Card {
  id: string;
  say: string;
  art?: ArtId;
  digit?: number;
}

interface EchoRound {
  sequence: Card[];
  cards: Card[];
  reverse: boolean;
}

const LENGTHS: Record<Difficulty, number[]> = {
  easy: [2, 2, 3, 3],
  medium: [3, 3, 4, 4],
  hard: [4, 4, 5, 3],
};
const STEP_MS = 1200;
const WORDS = [
  ...new Map(PICTURE_WORDS.filter((w) => w.letters.length <= 5).map((w) => [w.art, w])).values(),
];

function echoRounds(level: Difficulty, random: () => number): EchoRound[] {
  return LENGTHS[level].map((length, r) => {
    const digits = level !== 'easy' && r % 2 === 1;
    const pool: Card[] = digits
      ? pick([1, 2, 3, 4, 5, 6, 7, 8, 9], length + 2, random).map((n) => ({
          id: `d${String(n)}`,
          say: DIGIT_NAMES[n] ?? String(n),
          digit: n,
        }))
      : pick(WORDS, length + 2, random).map((w) => ({ id: w.art, say: w.word, art: w.art }));
    const sequence = pool.slice(0, length);
    const cards = [...pool].sort((a, b) => a.id.localeCompare(b.id));
    return { sequence, cards, reverse: level === 'hard' && r === LENGTHS.hard.length - 1 };
  });
}

/** Word echo: listen to a sequence of words or numbers, then touch the cards in the same order. */
export function AuditoryMemory({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const rounds = useMemo(() => echoRounds(level, random), [level, random]);
  const { muted, volume } = useLearningSettings();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState<number | null>(null);
  const [heard, setHeard] = useState(false);
  const [noVoice, setNoVoice] = useState(false);
  const [answer, setAnswer] = useState<string[]>([]);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [replays, setReplays] = useState(0);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const timers = useRef<number[]>([]);
  const sound = useGameSound();
  const round = rounds[index];

  useEffect(
    () => () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
      });
      stopSpeech();
    },
    [],
  );

  if (!round) return null;
  const expected = round.reverse ? [...round.sequence].reverse() : round.sequence;

  const play = () => {
    timers.current.forEach((id) => {
      window.clearTimeout(id);
    });
    timers.current = [];
    setAnswer([]);
    let voiced = !muted;
    round.sequence.forEach((card, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setPlaying(i);
          if (!muted && !speakArabic(card.say, { volume, rate: 0.75 })) voiced = false;
          if (i === 0) setNoVoice(!voiced);
        }, i * STEP_MS),
      );
    });
    timers.current.push(
      window.setTimeout(() => {
        setPlaying(null);
        setHeard(true);
      }, round.sequence.length * STEP_MS),
    );
  };

  const choose = (card: Card) => {
    if (!heard || locked || playing !== null || answer.length >= expected.length) return;
    sound('tap');
    const next = [...answer, card.id];
    setAnswer(next);
    if (next.length < expected.length) return;
    const ok = next.every((id, i) => expected[i]?.id === id);
    if (!ok && mode === 'training') {
      sound('wrong');
      setMistakes(mistakes + 1);
      setFeedback({ tone: 'try', text: 'الترتيب مختلف. استمع مرة أخرى ثم أعد المحاولة.' });
      setAnswer([]);
      return;
    }
    if (!ok) setMistakes(mistakes + 1);
    const nextCorrect = correct + (ok ? 1 : 0);
    setCorrect(nextCorrect);
    sound(ok ? 'correct' : 'tap');
    setFeedback(
      ok
        ? { tone: 'good', text: 'أحسنت! أعدت السلسلة كما سمعتها.' }
        : { tone: 'info', text: 'تم تسجيل الإجابة.' },
    );
    setLocked(true);
    window.setTimeout(() => {
      setLocked(false);
      setFeedback(null);
      setAnswer([]);
      setHeard(false);
      if (index + 1 < rounds.length) {
        setIndex(index + 1);
        return;
      }
      sound('win');
      onComplete([
        { label: 'سلاسل صحيحة', value: outOf(nextCorrect, rounds.length) },
        { label: 'محاولات غير صحيحة', value: String(mistakes + (ok ? 0 : 1)) },
        ...(mode === 'training' ? [{ label: 'مرات الإعادة', value: String(replays) }] : []),
      ]);
    }, 1300);
  };

  const shown = playing === null ? null : round.sequence[playing];
  const canReplay = mode === 'training' || !heard;

  return (
    <GameFrame
      scene="studio"
      place="استوديو الصدى"
      instruction={
        round.reverse
          ? 'استمع ثم المس البطاقات بالترتيب المعكوس: من الأخير إلى الأول.'
          : 'استمع إلى السلسلة ثم المس البطاقات بالترتيب نفسه.'
      }
      step={{ current: index + 1, total: rounds.length }}
      mode={mode}
      hints={['كرّر الكلمات في نفسك وأنت تستمع.', `في السلسلة ${String(expected.length)} بطاقات.`]}
      feedback={feedback}
    >
      <div className={styles.studio}>
        <div
          className={cx(styles.speaker, playing !== null && styles.speakerOn)}
          aria-live="polite"
        >
          <Volume2 aria-hidden="true" className={styles.speakerIcon} />
          {noVoice && shown ? <span className={styles.caption}>{shown.say}</span> : null}
          <span className={styles.dots} aria-hidden="true">
            {round.sequence.map((card, i) => (
              <span
                key={card.id}
                className={cx(styles.dot, playing !== null && i <= playing && styles.dotOn)}
              />
            ))}
          </span>
        </div>
        <div className={kit.row}>
          <button
            type="button"
            className={kit.primary}
            disabled={playing !== null || locked || !canReplay}
            onClick={() => {
              if (heard) setReplays(replays + 1);
              play();
            }}
          >
            {heard ? <RotateCcw aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
            {heard ? 'استمع مرة أخرى' : 'استمع إلى السلسلة'}
          </button>
          {heard && answer.length > 0 && !locked ? (
            <button
              type="button"
              className={kit.tool}
              onClick={() => {
                setAnswer(answer.slice(0, -1));
              }}
            >
              <Undo2 aria-hidden="true" />
              <span className={kit.toolText}>تراجع</span>
            </button>
          ) : null}
        </div>
        {noVoice ? (
          <p className={kit.note}>
            لا يتوفر صوت عربي على هذا الجهاز، فتظهر الكلمات مكتوبة أثناء التشغيل.
          </p>
        ) : null}
        <ol className={styles.answer} aria-label="إجابتك">
          {expected.map((_, i) => {
            const card = round.cards.find((entry) => entry.id === answer[i]);
            return (
              <li key={i} className={cx(styles.answerSlot, card && styles.answerFilled)}>
                <span className={styles.answerNumber}>{i + 1}</span>
                {card ? <CardFace card={card} /> : null}
              </li>
            );
          })}
        </ol>
        <ul className={styles.cards} aria-label="البطاقات">
          {round.cards.map((card) => (
            <li key={card.id}>
              <button
                type="button"
                className={kit.tile}
                disabled={!heard || locked || playing !== null}
                onClick={() => {
                  choose(card);
                }}
              >
                <CardFace card={card} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </GameFrame>
  );
}

function CardFace({ card }: { card: Card }) {
  if (card.art) {
    return (
      <>
        <Art id={card.art} className={kit.tileArt} />
        <span className={kit.tileLabel}>{card.say}</span>
      </>
    );
  }
  return (
    <>
      <span className={styles.digit}>{card.digit}</span>
      <span className={kit.tileLabel}>{card.say}</span>
    </>
  );
}
