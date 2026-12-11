import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import type { Difficulty } from '@/components/games/real/types';
import { PICTURE_WORDS } from '@/components/games/learning/content/words';
import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './VisualMemory.module.css';

interface ShelfRound {
  shelf: { word: string; art: (typeof PICTURE_WORDS)[number]['art'] }[];
  tray: { word: string; art: (typeof PICTURE_WORDS)[number]['art'] }[];
}

const SHAPE: Record<Difficulty, { items: number; extra: number }> = {
  easy: { items: 3, extra: 0 },
  medium: { items: 4, extra: 1 },
  hard: { items: 5, extra: 2 },
};
const ROUNDS = 3;
const POOL = [
  ...new Map(PICTURE_WORDS.filter((w) => w.topic !== 'food').map((w) => [w.art, w])).values(),
];

function shelfRounds(level: Difficulty, random: () => number): ShelfRound[] {
  const { items, extra } = SHAPE[level];
  return Array.from({ length: ROUNDS }, (_, r) => {
    const chosen = pick(POOL, items + extra, random).map((w) => ({ word: w.word, art: w.art }));
    // Rounds grow by one item from the second round on (up to the level size).
    const size = Math.max(2, items - (ROUNDS - 1 - r));
    const shelf = chosen.slice(0, size);
    return { shelf, tray: shuffle([...shelf, ...chosen.slice(items, items + extra)], random) };
  });
}

/** Memory shelf: look at the shelf, hide it, then put each thing back in its place. */
export function VisualMemory({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const rounds = useMemo(() => shelfRounds(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'look' | 'build'>('look');
  const [slots, setSlots] = useState<(string | null)[]>(() =>
    (rounds[0]?.shelf ?? []).map(() => null),
  );
  const [right, setRight] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [peeks, setPeeks] = useState(0);
  const [wrongSlots, setWrongSlots] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const round = rounds[index];

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (word, zone) => {
      const slot = Number(zone);
      if (locked || Number.isNaN(slot)) return;
      sound('tap');
      const next = slots.map((value) => (value === word ? null : value));
      next[slot] = word;
      setSlots(next);
      setWrongSlots([]);
    },
  });
  if (!round) return null;

  const total = rounds.reduce((sum, entry) => sum + entry.shelf.length, 0);
  const inTray = round.tray.filter((item) => !slots.includes(item.word));

  const nextRound = (gained: number, wrong: number) => {
    setLocked(true);
    window.setTimeout(() => {
      setLocked(false);
      setFeedback(null);
      setWrongSlots([]);
      const following = rounds[index + 1];
      if (following) {
        setIndex(index + 1);
        setSlots(following.shelf.map(() => null));
        setPhase('look');
        return;
      }
      sound('win');
      onComplete([
        { label: 'أشياء في مكانها', value: outOf(right + gained, total) },
        { label: 'أخطاء', value: String(mistakes + wrong) },
        ...(mode === 'training' ? [{ label: 'نظرات إضافية', value: String(peeks) }] : []),
      ]);
    }, 1300);
  };

  const check = () => {
    const wrong = round.shelf
      .map((item, i) => (slots[i] === item.word ? -1 : i))
      .filter((i) => i >= 0);
    if (wrong.length > 0 && mode === 'training') {
      sound('wrong');
      setMistakes(mistakes + wrong.length);
      setWrongSlots(wrong);
      setSlots(slots.map((value, i) => (wrong.includes(i) ? null : value)));
      setFeedback({
        tone: 'try',
        text: `${String(round.shelf.length - wrong.length)} في مكانها الصحيح. أعد الباقي.`,
      });
      return;
    }
    const gained = round.shelf.length - wrong.length;
    setRight(right + gained);
    if (wrong.length) setMistakes(mistakes + wrong.length);
    sound(wrong.length ? 'tap' : 'correct');
    setFeedback(
      wrong.length
        ? { tone: 'info', text: 'تم تسجيل الترتيب.' }
        : { tone: 'good', text: 'ذاكرة رائعة! كل شيء في مكانه.' },
    );
    nextRound(gained, wrong.length);
  };

  const shelf = (
    <ol className={styles.shelf} aria-label="الرف">
      {round.shelf.map((item, i) => {
        const placedWord = slots[i];
        const placed = round.tray.find((entry) => entry.word === placedWord);
        if (phase === 'look') {
          return (
            <li key={item.word} className={styles.spot}>
              <Art id={item.art} label={item.word} className={styles.spotArt} />
              <span className={styles.spotNumber}>{i + 1}</span>
            </li>
          );
        }
        return (
          <li key={item.word} className={styles.spot}>
            <button
              type="button"
              className={cx(
                kit.zone,
                styles.slot,
                placed && kit.zoneFilled,
                wrongSlots.includes(i) && kit.shake,
              )}
              aria-label={`المكان ${String(i + 1)}${placed ? `: ${placed.word}` : ': فارغ'}`}
              {...zoneProps(String(i))}
            >
              {placed ? <Art id={placed.art} className={styles.spotArt} /> : null}
            </button>
            <span className={styles.spotNumber}>{i + 1}</span>
          </li>
        );
      })}
    </ol>
  );

  return (
    <GameFrame
      scene="library"
      place="رفّ الذاكرة"
      instruction={
        phase === 'look'
          ? 'انظر إلى الرف جيدًا وتذكّر مكان كل شيء.'
          : 'أعد كل شيء إلى مكانه على الرف.'
      }
      step={{ current: index + 1, total: rounds.length }}
      mode={mode}
      hints={['قل أسماء الأشياء بالترتيب بصوت منخفض.', 'ابدأ بالشيء الأول من جهة اليمين.']}
      feedback={feedback}
      tools={
        phase === 'build' && mode === 'training' ? (
          <button
            type="button"
            className={kit.tool}
            disabled={locked}
            onClick={() => {
              setPeeks(peeks + 1);
              setSlots(round.shelf.map(() => null));
              setPhase('look');
            }}
          >
            <Eye aria-hidden="true" />
            <span className={kit.toolText}>انظر مرة أخرى</span>
          </button>
        ) : null
      }
    >
      {shelf}
      {phase === 'look' ? (
        <div className={kit.row}>
          <button
            type="button"
            className={kit.primary}
            onClick={() => {
              sound('tap');
              setPhase('build');
            }}
          >
            <EyeOff aria-hidden="true" />
            تذكّرت، أخفِ الرف
          </button>
        </div>
      ) : (
        <>
          <ul className={styles.tray} aria-label="الأشياء">
            {inTray.map((item) => (
              <li key={item.word}>
                <button
                  type="button"
                  className={kit.tile}
                  aria-label={item.word}
                  {...itemProps(item.word, locked)}
                >
                  <Art id={item.art} className={kit.tileArt} />
                  <span className={kit.tileLabel}>{item.word}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className={kit.row}>
            <button
              type="button"
              className={kit.primary}
              onClick={check}
              disabled={locked || slots.some((slot) => slot === null)}
            >
              <CheckCircle2 aria-hidden="true" />
              تحقّق
            </button>
          </div>
        </>
      )}
    </GameFrame>
  );
}
