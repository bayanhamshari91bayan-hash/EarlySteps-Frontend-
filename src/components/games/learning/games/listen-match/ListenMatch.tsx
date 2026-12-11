import { Eye, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { cx } from '@/utils/classNames';

import type { Difficulty } from '@/components/games/real/types';
import { ARABIC_LETTERS, LETTER_POOLS } from '@/components/games/learning/content/letters';
import { PICTURE_WORDS } from '@/components/games/learning/content/words';
import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import { useGameSound, useLearningSettings } from '@/components/games/learning/kit/settings';
import { speakArabic } from '@/components/games/learning/kit/speech';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';
import { useRoundLog } from '@/components/games/shared/roundLog';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './ListenMatch.module.css';

interface Option {
  id: string;
  label: string;
  kind: 'letter' | 'picture' | 'word';
  art?: (typeof PICTURE_WORDS)[number]['art'];
}

interface Round {
  say: string;
  answer: string;
  options: Option[];
}

const ROUNDS = 5;

function makeRounds(level: Difficulty, random: () => number): Round[] {
  if (level === 'easy') {
    const pool = ARABIC_LETTERS.filter((l) =>
      (LETTER_POOLS.easy as readonly string[]).includes(l.char),
    );
    return pick(pool, ROUNDS, random).map((letter) => ({
      say: `${letter.name}. ${letter.sound}`,
      answer: letter.char,
      options: shuffle(
        [
          letter,
          ...pick(
            pool.filter((l) => l.char !== letter.char),
            2,
            random,
          ),
        ].map((l) => ({
          id: l.char,
          label: `الحرف ${l.name}`,
          kind: 'letter' as const,
        })),
        random,
      ),
    }));
  }
  const words = PICTURE_WORDS.filter((w) => w.letters.length <= 5);
  return pick(words, ROUNDS, random).map((word) => {
    // Hard: words that share the first letter, so the child must listen to the whole word.
    const sameStart = words.filter((w) => w.first === word.first && w.word !== word.word);
    const others = words.filter((w) => w.word !== word.word && w.first !== word.first);
    const distractors =
      level === 'hard'
        ? [...pick(sameStart, 2, random), ...pick(others, 3, random)].slice(0, 3)
        : pick(others, 3, random);
    return {
      say: word.word,
      answer: word.word,
      options: shuffle(
        [word, ...distractors].map((w) => ({
          id: w.word,
          label: level === 'hard' ? `الكلمة ${w.word}` : `صورة ${w.word}`,
          kind: level === 'hard' ? ('word' as const) : ('picture' as const),
          art: w.art,
        })),
        random,
      ),
    };
  });
}

/** Listen and match: hear a letter or word (replay, volume), then drop its match on the speaker. */
export function ListenMatch({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const rounds = useMemo(() => makeRounds(level, random), [level, random]);
  const { volume, muted } = useLearningSettings();
  const [round, setRound] = useState(0);
  const [plays, setPlays] = useState(0);
  const [noVoice, setNoVoice] = useState(false);
  const [showText, setShowText] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const current = rounds[round];
  const recordRound = useRoundLog();
  // What the child chose in this round, in order (saved for the specialist, 2026-12-11).
  const tried = useRef<string[]>([]);

  const listen = () => {
    if (!current) return;
    setPlays((value) => value + 1);
    const ok = speakArabic(current.say, { volume: muted ? 0 : volume, rate: 0.7 });
    setNoVoice(!ok);
  };

  useEffect(() => {
    // Say the first prompt of every round once; the child can replay it at any time.
    if (!current || muted) return;
    const timer = window.setTimeout(() => {
      setNoVoice(!speakArabic(current.say, { volume, rate: 0.7 }));
    }, 350);
    return () => {
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item) => {
      if (!current || locked) return;
      const ok = item === current.answer;
      const nameOf = (id: string) =>
        current.options.find((option) => option.id === id)?.label ?? id;
      tried.current = [...tried.current, nameOf(item)];
      if (!ok && mode === 'training') {
        sound('wrong');
        setMistakes(mistakes + 1);
        setFeedback({ tone: 'try', text: 'استمع مرة أخرى ثم اختر.' });
        return;
      }
      sound(ok ? 'correct' : 'tap');
      recordRound({
        prompt: `استمع واختر: «${current.say}»`,
        childAnswer: tried.current.join('، '),
        correctAnswer: nameOf(current.answer),
        isCorrect: ok && tried.current.length === 1,
        attempts: tried.current.length,
      });
      tried.current = [];
      const nextCorrect = correct + (ok ? 1 : 0);
      const nextMistakes = mistakes + (ok ? 0 : 1);
      setCorrect(nextCorrect);
      setMistakes(nextMistakes);
      setLocked(true);
      setFeedback(
        ok
          ? { tone: 'good', text: 'أحسنت! سمعت جيدًا.' }
          : { tone: 'info', text: 'تم تسجيل الإجابة.' },
      );
      window.setTimeout(() => {
        setLocked(false);
        setFeedback(null);
        setShowText(false);
        if (round + 1 < rounds.length) {
          setRound(round + 1);
          return;
        }
        onComplete([
          { label: 'إجابات صحيحة', value: outOf(nextCorrect, rounds.length) },
          { label: 'محاولات غير صحيحة', value: String(nextMistakes) },
          { label: 'مرات إعادة الاستماع', value: String(plays) },
        ]);
      }, 900);
    },
  });

  if (!current) return null;

  return (
    <GameFrame
      scene="lab"
      place="استوديو الصوت"
      instruction={
        level === 'easy'
          ? 'استمع لاسم الحرف ثم ضعه في السمّاعة.'
          : 'استمع للكلمة ثم ضع ما يطابقها في السمّاعة.'
      }
      speech={current.say}
      step={{ current: round + 1, total: rounds.length }}
      mode={mode}
      hints={['اضغط زر الاستماع مرة أخرى، واستمع ببطء.']}
      feedback={feedback}
    >
      <div className={styles.studio}>
        <div className={styles.speakerRow}>
          <button type="button" className={cx(kit.primary, styles.listen)} onClick={listen}>
            <Volume2 aria-hidden="true" />
            استمع
          </button>
          <button
            type="button"
            className={cx(kit.zone, styles.speaker, locked && kit.zoneFilled)}
            aria-label="السمّاعة: ضع الإجابة هنا"
            {...zoneProps('speaker')}
          >
            <svg viewBox="0 0 64 64" aria-hidden="true" className={styles.speakerArt}>
              <rect x="10" y="6" width="44" height="52" rx="10" fill="#334155" />
              <circle cx="32" cy="38" r="13" fill="#64748b" />
              <circle cx="32" cy="38" r="6" fill="#0f172a" />
              <circle cx="32" cy="17" r="5" fill="#64748b" />
            </svg>
            <span>ضع الإجابة هنا</span>
          </button>
        </div>
        {noVoice ? (
          <div className={styles.fallback} role="status">
            <span>لا يتوفر صوت عربي على هذا الجهاز.</span>
            {showText ? (
              <strong className={styles.fallbackText}>{current.say}</strong>
            ) : (
              <button
                type="button"
                className={kit.tool}
                onClick={() => {
                  setShowText(true);
                }}
              >
                <Eye aria-hidden="true" />
                اعرض الكلمة مكتوبة
              </button>
            )}
          </div>
        ) : null}
        <div className={styles.options} role="group" aria-label="الإجابات">
          {current.options.map((option) => (
            <button
              key={option.id}
              type="button"
              className={cx(kit.tile, styles.option)}
              aria-label={option.label}
              {...itemProps(option.id, locked)}
            >
              {option.kind === 'letter' ? <span className={kit.bigLetter}>{option.id}</span> : null}
              {option.kind === 'picture' && option.art ? (
                <Art id={option.art} className={kit.tileArt} />
              ) : null}
              {option.kind === 'word' ? <span className={styles.word}>{option.id}</span> : null}
            </button>
          ))}
        </div>
      </div>
    </GameFrame>
  );
}
