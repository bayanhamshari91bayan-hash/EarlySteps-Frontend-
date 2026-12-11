import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import type { Difficulty } from '@/components/games/real/types';
import {
  letterByChar,
  letterForm,
  POSITION_LABELS,
  type LetterPosition,
} from '@/components/games/learning/content/letters';
import { POSITION_WORDS, type PositionWords } from '@/components/games/learning/content/positions';
import { splitAroundGap } from '@/components/games/learning/content/shaping';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './LetterPositions.module.css';

const POSITIONS: readonly LetterPosition[] = ['isolated', 'initial', 'medial', 'final'];
const COUNT: Record<Difficulty, number> = { easy: 3, medium: 3, hard: 4 };

function rounds(level: Difficulty, random: () => number): PositionWords[] {
  const joining = POSITION_WORDS.filter((entry) => letterByChar(entry.char)?.joinsNext);
  const nonJoining = POSITION_WORDS.filter((entry) => !letterByChar(entry.char)?.joinsNext);
  if (level === 'hard')
    return shuffle([...pick(joining, 2, random), ...pick(nonJoining, 2, random)], random);
  return pick(joining, COUNT[level], random);
}

/** Where the letter sits in the example word. */
function gapIndex(word: string, char: string, position: LetterPosition): number {
  const letters = Array.from(word);
  if (position === 'initial') return 0;
  if (position === 'final') return letters.length - 1;
  const index = letters.findIndex((c, i) => c === char && i > 0 && i < letters.length - 1);
  return index;
}

/** Letter positions: drag each shape of the letter to where it is written in a word. */
export function LetterPositions({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const list = useMemo(() => rounds(level, random), [level, random]);
  const [round, setRound] = useState(0);
  const [placed, setPlaced] = useState<Partial<Record<LetterPosition, LetterPosition>>>({});
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const entry = list[round];
  const letter = entry ? letterByChar(entry.char) : undefined;
  const tileOrders = useMemo(() => list.map(() => shuffle(POSITIONS, random)), [list, random]);
  const tiles = tileOrders[round] ?? POSITIONS;

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item, zone) => {
      if (!letter) return;
      const tile = item as LetterPosition;
      const slot = zone as LetterPosition;
      if (placed[slot] || Object.values(placed).includes(tile)) return;
      const same = letterForm(letter, tile) === letterForm(letter, slot);
      if (!same) {
        setMistakes(mistakes + 1);
        if (mode === 'training') {
          sound('wrong');
          setFeedback({ tone: 'try', text: `هذا شكل الحرف ${POSITION_LABELS[tile]}. أين يُكتب؟` });
          return;
        }
      }
      sound('tap');
      const next = { ...placed, [slot]: tile };
      setPlaced(next);
      const nonJoin = !letter.joinsNext && (slot === 'initial' || slot === 'medial');
      setFeedback(
        mode === 'training'
          ? {
              tone: 'good',
              text: nonJoin
                ? `صحيح! حرف ${letter.name} لا يتصل بما بعده، لذلك يشبه شكله ${slot === 'initial' ? 'المنفصل' : 'في آخر الكلمة'}.`
                : 'صحيح!',
            }
          : null,
      );
      if (Object.keys(next).length < POSITIONS.length) return;
      window.setTimeout(() => {
        sound('win');
        setPlaced({});
        setFeedback(null);
        if (round + 1 < list.length) {
          setRound(round + 1);
          return;
        }
        onComplete([
          { label: 'حروف درستها', value: String(list.length) },
          { label: 'أشكال وُضعت', value: String(list.length * POSITIONS.length) },
          { label: 'محاولات غير صحيحة', value: String(mistakes + (same ? 0 : 1)) },
        ]);
      }, 900);
    },
  });

  if (!entry || !letter) return null;

  const example = (position: LetterPosition) => {
    if (position === 'isolated') return null;
    const word = entry[position];
    const index = gapIndex(word, entry.char, position);
    return { word, ...splitAroundGap(Array.from(word), index) };
  };

  return (
    <GameFrame
      scene="library"
      place="المكتبة"
      instruction={`حرف ${letter.name}: ضع كل شكل في مكانه.`}
      step={{ current: round + 1, total: list.length }}
      mode={mode}
      hints={[
        'في أول الكلمة يتصل الحرف بما بعده فقط، وفي آخرها بما قبله فقط.',
        'الحروف ا د ذ ر ز و لا تتصل بما بعدها.',
      ]}
      feedback={feedback}
    >
      <div className={styles.board}>
        <div className={styles.slots}>
          {POSITIONS.map((position) => {
            const filled = placed[position];
            const parts = example(position);
            return (
              <button
                key={position}
                type="button"
                className={cx(kit.zone, styles.slot, filled && kit.zoneFilled)}
                aria-label={`${POSITION_LABELS[position]}${parts ? `: كلمة ${parts.word}` : ''}${filled ? ' (مكتمل)' : ''}`}
                {...zoneProps(position)}
              >
                <span className={styles.slotLabel}>{POSITION_LABELS[position]}</span>
                <span className={styles.slotWord} aria-hidden="true">
                  {parts ? <span>{parts.before}</span> : null}
                  <span className={cx(styles.slotGap, filled && styles.slotGapFilled)}>
                    {filled ? letterForm(letter, filled) : '؟'}
                  </span>
                  {parts ? <span>{parts.after}</span> : null}
                </span>
              </button>
            );
          })}
        </div>
        <div className={styles.tiles} role="group" aria-label="أشكال الحرف">
          {tiles.map((position) =>
            Object.values(placed).includes(position) ? null : (
              <button
                key={position}
                type="button"
                className={cx(kit.tile, styles.tile)}
                aria-label={`شكل ${letter.name} ${POSITION_LABELS[position]}`}
                {...itemProps(position)}
              >
                <span className={kit.bigLetter}>{letterForm(letter, position)}</span>
              </button>
            ),
          )}
        </div>
      </div>
    </GameFrame>
  );
}
