import { Cog, Power } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import type { Difficulty } from '@/components/games/real/types';
import { ARABIC_LETTERS, SIMILAR_GROUPS } from '@/components/games/learning/content/letters';
import { wordsOfLength, type PictureWord } from '@/components/games/learning/content/words';
import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './WordFactory.module.css';

interface Piece {
  id: string;
  char: string;
}

interface Order {
  word: PictureWord;
  pieces: Piece[];
}

const STAGES = 4;
const LENGTH: Record<Difficulty, [number, number]> = { easy: [3, 3], medium: [3, 4], hard: [4, 6] };
const EXTRA: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 3 };

function orders(level: Difficulty, random: () => number): Order[] {
  const [min, max] = LENGTH[level];
  const words = pick(
    wordsOfLength(min, max).filter((item) => !item.letters.includes('ء')),
    STAGES,
    random,
  ).sort((a, b) => a.letters.length - b.letters.length);
  return words.map((word, w) => {
    const similar = word.letters.flatMap(
      (char) =>
        SIMILAR_GROUPS.find((group) => group.includes(char))?.filter(
          (c) => !word.letters.includes(c),
        ) ?? [],
    );
    const others = ARABIC_LETTERS.map((l) => l.char).filter((c) => !word.letters.includes(c));
    const pool =
      level === 'hard'
        ? [...shuffle(similar, random), ...shuffle(others, random)]
        : shuffle(others, random);
    const extra = [...new Set(pool)].slice(0, EXTRA[level]);
    const pieces = [...word.letters, ...extra].map((char, i) => ({
      id: `${String(w)}-${String(i)}`,
      char,
    }));
    return { word, pieces: shuffle(pieces, random) };
  });
}

/** Word factory: pick letters off the conveyor belt into the mould in order, then run the machine. */
export function WordFactory({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const list = useMemo(() => orders(level, random), [level, random]);
  const [stage, setStage] = useState(0);
  const [slots, setSlots] = useState<(Piece | null)[]>(() =>
    Array.from({ length: list[0]?.word.letters.length ?? 0 }, () => null),
  );
  const [running, setRunning] = useState(false);
  const [built, setBuilt] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [tries, setTries] = useState(0);
  const [stageTries, setStageTries] = useState(0);
  const [wrongSlots, setWrongSlots] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const order = list[stage];

  const used = new Set(slots.flatMap((piece) => (piece ? [piece.id] : [])));
  const place = (pieceId: string, slotIndex?: number) => {
    if (!order || running) return;
    const piece = order.pieces.find((p) => p.id === pieceId);
    if (!piece || used.has(piece.id)) return;
    const target = slotIndex ?? slots.findIndex((slot) => slot === null);
    if (target < 0 || slots[target]) return;
    sound('tap');
    setWrongSlots([]);
    setSlots(slots.map((slot, i) => (i === target ? piece : slot)));
  };

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (item, zone) => {
      place(item, Number(zone.replace('slot-', '')));
    },
    onTap: (item) => {
      place(item);
    },
  });

  if (!order) return null;
  const full = slots.every((slot) => slot !== null);
  const preview = slots.map((slot) => slot?.char ?? '').join('');

  const run = () => {
    if (!full) return;
    setTries(tries + 1);
    const wrong = slots.flatMap((slot, i) => (slot.char === order.word.letters[i] ? [] : [i]));
    if (wrong.length === 0) {
      sound('win');
      setRunning(true);
      setBuilt(built + 1);
      if (stageTries === 0) setFirstTry(firstTry + 1);
      setFeedback({ tone: 'good', text: `اشتغلت الآلة! صنعت كلمة «${order.word.word}».` });
      window.setTimeout(() => {
        setRunning(false);
        setFeedback(null);
        setStageTries(0);
        const next = list[stage + 1];
        if (!next) {
          onComplete([
            { label: 'كلمات صُنعت', value: String(list.length) },
            {
              label: 'صحيحة من أول تشغيل',
              value: outOf(firstTry + (stageTries === 0 ? 1 : 0), list.length),
            },
            { label: 'مرات تشغيل الآلة', value: String(tries + 1) },
          ]);
          return;
        }
        setStage(stage + 1);
        setSlots(Array.from({ length: next.word.letters.length }, () => null));
      }, 1600);
      return;
    }
    setStageTries(stageTries + 1);
    sound('wrong');
    if (mode === 'training') {
      setWrongSlots(wrong);
      setFeedback({ tone: 'try', text: 'الآلة لم تعمل. الحروف المظلّلة في غير مكانها.' });
    } else {
      setFeedback({ tone: 'info', text: 'الآلة لم تعمل. حاول مرة أخرى.' });
    }
  };

  return (
    <GameFrame
      scene="factory"
      place="مصنع الكلمات"
      instruction="اصنع كلمة الصورة: اختر الحروف بالترتيب ثم شغّل الآلة."
      speech={level === 'hard' ? 'اصنع كلمة الصورة' : `اصنع كلمة ${order.word.word}`}
      step={{ current: stage + 1, total: list.length }}
      mode={mode}
      hints={[
        `الكلمة تبدأ بحرف ${order.word.letters[0] ?? ''}.`,
        `عدد حروف الكلمة ${String(order.word.letters.length)}.`,
      ]}
      feedback={feedback}
    >
      <div className={styles.factory}>
        <div className={cx(styles.machine, running && styles.machineOn)}>
          <div className={styles.orderCard} aria-label={`الطلب: ${order.word.word}`}>
            <Art id={order.word.art} size="5rem" />
            <span className={styles.orderLabel}>الطلب</span>
          </div>
          <div className={styles.mould}>
            <ol className={styles.slots} aria-label="قالب الكلمة">
              {slots.map((slot, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className={cx(
                      kit.zone,
                      styles.slot,
                      slot && kit.zoneFilled,
                      wrongSlots.includes(i) && styles.slotWrong,
                    )}
                    aria-label={`الخانة ${String(i + 1)}: ${slot ? slot.char : 'فارغة'}`}
                    {...zoneProps(`slot-${String(i)}`)}
                    onClick={() => {
                      if (slot && !running) {
                        setSlots(slots.map((value, j) => (j === i ? null : value)));
                        setWrongSlots([]);
                      } else zoneProps(`slot-${String(i)}`).onClick();
                    }}
                  >
                    <span className={kit.bigLetter}>{slot?.char ?? ''}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p className={styles.preview} aria-live="polite">
              <span className="visually-hidden">الكلمة الآن: </span>
              {preview || '…'}
            </p>
          </div>
          <div className={styles.gears} aria-hidden="true">
            <Cog className={styles.gear} />
            <Cog className={cx(styles.gear, styles.gearSmall)} />
          </div>
          <button
            type="button"
            className={cx(kit.primary, styles.lever)}
            disabled={!full || running}
            onClick={run}
          >
            <Power aria-hidden="true" />
            شغّل الآلة
          </button>
          {running ? (
            <div className={cx(styles.product, kit.pop)} aria-hidden="true">
              <Art id={order.word.art} size="4rem" />
              <strong>{order.word.word}</strong>
            </div>
          ) : null}
        </div>
        <div className={styles.belt} role="group" aria-label="سير الحروف">
          <div className={styles.beltTrack}>
            {order.pieces.map((piece) =>
              used.has(piece.id) ? (
                <span key={piece.id} className={styles.beltEmpty} aria-hidden="true" />
              ) : (
                <button
                  key={piece.id}
                  type="button"
                  className={cx(kit.tile, styles.crate)}
                  aria-label={`الحرف ${piece.char}`}
                  {...itemProps(piece.id, running)}
                >
                  <span className={kit.bigLetter}>{piece.char}</span>
                </button>
              ),
            )}
          </div>
        </div>
      </div>
    </GameFrame>
  );
}
