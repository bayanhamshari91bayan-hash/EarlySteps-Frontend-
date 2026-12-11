import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import { Art } from '@/components/games/learning/kit/art';
import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';
import { itemName, sortRounds, type Form, type SortItem, type Size, type Tint } from './sorting';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './LogicSorting.module.css';

const TINT_FILL: Record<Tint, string> = { red: '#ef4444', blue: '#3b82f6', yellow: '#facc15' };
/** A texture per colour, so colour is never the only cue. */
const TINT_PATTERN: Record<Tint, string> = {
  red: 'url(#ls-red)',
  blue: 'url(#ls-blue)',
  yellow: 'url(#ls-yellow)',
};

function ShapeGlyph({ form, tint, size }: { form: Form; tint?: Tint; size?: Size }) {
  const scale = size === 'small' ? 0.55 : 1;
  const fill = tint ? TINT_FILL[tint] : '#cbd5e1';
  const offset = 30 * (1 - scale);
  const body = {
    circle: <circle cx="30" cy="30" r="25" />,
    square: <rect x="6" y="6" width="48" height="48" rx="4" />,
    triangle: <path d="M30 4 L56 54 H4 Z" />,
  }[form];
  return (
    <svg viewBox="0 0 60 60" className={styles.glyph} aria-hidden="true">
      <g
        transform={`translate(${String(offset)} ${String(offset)}) scale(${String(scale)})`}
        strokeLinejoin="round"
      >
        <g fill={fill} stroke="#1e293b" strokeWidth={3 / scale}>
          {body}
        </g>
        {tint ? <g fill={TINT_PATTERN[tint]}>{body}</g> : null}
      </g>
    </svg>
  );
}

function ItemFace({ item }: { item: SortItem }) {
  if (item.kind === 'picture') {
    return (
      <>
        <Art id={item.art} className={kit.tileArt} />
        <span className={kit.tileLabel}>{item.word}</span>
      </>
    );
  }
  return <ShapeGlyph form={item.form} tint={item.tint} size={item.size} />;
}

/** Sorting boxes: drag each thing into the box that matches the rule (one rule, then two together). */
export function LogicSorting({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const rounds = useMemo(() => sortRounds(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [right, setRight] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [bounce, setBounce] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const round = rounds[index];

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (itemId, boxId) => {
      if (!round || placed[itemId]) return;
      const item = round.items.find((entry) => entry.id === itemId);
      const box = round.boxes.find((entry) => entry.id === boxId);
      if (!item || !box) return;
      const ok = box.accepts(item);
      if (!ok) setMistakes(mistakes + 1);
      if (!ok && mode === 'training') {
        sound('wrong');
        setBounce(itemId);
        window.setTimeout(() => {
          setBounce(null);
        }, 400);
        setFeedback({
          tone: 'try',
          text: `«${itemName(item)}» لا يناسب صندوق «${box.label}». تذكّر القاعدة.`,
        });
        return;
      }
      sound('tap');
      const nextRight = right + (ok ? 1 : 0);
      setRight(nextRight);
      const next = { ...placed, [itemId]: boxId };
      setPlaced(next);
      setFeedback(mode === 'training' ? { tone: 'good', text: 'صحيح!' } : null);
      if (Object.keys(next).length < round.items.length) return;
      window.setTimeout(() => {
        setPlaced({});
        setFeedback(null);
        if (index + 1 < rounds.length) {
          setIndex(index + 1);
          return;
        }
        sound('win');
        const total = rounds.reduce((sum, entry) => sum + entry.items.length, 0);
        onComplete([
          { label: 'أشياء في صندوقها الصحيح', value: outOf(nextRight, total) },
          { label: 'محاولات غير صحيحة', value: String(mistakes + (ok ? 0 : 1)) },
        ]);
      }, 1200);
    },
  });

  if (!round) return null;
  const waiting = round.items.filter((item) => !placed[item.id]);

  return (
    <GameFrame
      scene="factory"
      place="مخزن التصنيف"
      instruction={`${round.rule}: ضع كل شيء في الصندوق المناسب.`}
      step={{ current: index + 1, total: rounds.length }}
      mode={mode}
      hints={['اقرأ اسم كل صندوق قبل أن تبدأ.', 'اسأل نفسك: ما الذي يجمع ما في هذا الصندوق؟']}
      feedback={feedback}
    >
      <svg width="0" height="0" className={styles.defs} aria-hidden="true">
        <defs>
          <pattern id="ls-red" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="transparent" />
          </pattern>
          <pattern
            id="ls-blue"
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="3" height="8" fill="rgb(255 255 255 / 0.55)" />
          </pattern>
          <pattern id="ls-yellow" width="9" height="9" patternUnits="userSpaceOnUse">
            <circle cx="4.5" cy="4.5" r="1.8" fill="rgb(30 41 59 / 0.5)" />
          </pattern>
        </defs>
      </svg>
      <ul className={styles.items} aria-label="أشياء للتصنيف">
        {waiting.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className={cx(kit.tile, bounce === item.id && kit.shake)}
              aria-label={itemName(item)}
              {...itemProps(item.id)}
            >
              <ItemFace item={item} />
            </button>
          </li>
        ))}
      </ul>
      <div className={cx(styles.boxes, round.boxes.length === 4 && styles.boxesFour)}>
        {round.boxes.map((box) => {
          const inside = round.items.filter((item) => placed[item.id] === box.id);
          return (
            <button
              key={box.id}
              type="button"
              className={cx(kit.zone, styles.box)}
              aria-label={`صندوق ${box.label}: ${String(inside.length)}`}
              {...zoneProps(box.id)}
            >
              <span className={styles.boxLabel}>
                {box.sample?.form ? (
                  <ShapeGlyph
                    form={box.sample.form}
                    {...(box.sample.tint ? { tint: box.sample.tint } : {})}
                    {...(box.sample.size ? { size: box.sample.size } : {})}
                  />
                ) : null}
                {box.label}
              </span>
              <span className={styles.boxItems} aria-hidden="true">
                {inside.map((item) => (
                  <span key={item.id} className={styles.mini}>
                    <ItemFace item={item} />
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </GameFrame>
  );
}
