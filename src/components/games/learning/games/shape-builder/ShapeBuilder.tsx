import { RotateCw } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';
import { fits, pickDesigns, piecesFor, SHAPES, type Piece, type ShapeKind } from './shapes';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './ShapeBuilder.module.css';

function ShapeSvg({
  kind,
  rotation,
  outline = false,
}: {
  kind: ShapeKind;
  rotation: number;
  outline?: boolean;
}) {
  const shape = SHAPES[kind];
  return (
    <svg viewBox="0 0 100 100" className={styles.shapeSvg} aria-hidden="true">
      <path
        d={shape.path}
        transform={`rotate(${String(rotation)} 50 50)`}
        fill={outline ? 'none' : shape.fill}
        stroke={outline ? '#475569' : '#1e293b'}
        strokeWidth={outline ? 3 : 2.5}
        strokeDasharray={outline ? '6 5' : undefined}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

const ROTATION_WORDS: Record<number, string> = {
  0: '',
  90: '، مدوّر ربع دورة',
  180: '، مدوّر نصف دورة',
  270: '، مدوّر ثلاثة أرباع دورة',
};

/** Shape workshop: drag each geometric shape (rotating it when needed) into its place on the blueprint. */
export function ShapeBuilder({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const designs = useMemo(() => pickDesigns(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const design = designs[index];
  const [pieces, setPieces] = useState<Piece[]>(() =>
    designs[0] ? piecesFor(designs[0], level, random) : [],
  );
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [mistakes, setMistakes] = useState(0);
  const [rotations, setRotations] = useState(0);
  const [bounce, setBounce] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();

  const reject = (pieceId: string, text: string) => {
    sound('wrong');
    setMistakes(mistakes + 1);
    setBounce(pieceId);
    window.setTimeout(() => {
      setBounce(null);
    }, 400);
    setFeedback(mode === 'training' ? { tone: 'try', text } : null);
  };

  const { itemProps, zoneProps, selected } = useDragDrop({
    onDrop: (pieceId, slotId) => {
      if (!design) return;
      const piece = pieces.find((entry) => entry.id === pieceId);
      const slot = design.slots.find((entry) => entry.id === slotId);
      if (!piece || !slot || Object.values(placed).includes(slotId)) return;
      if (piece.kind !== slot.kind) {
        reject(
          piece.id,
          `هذا ${SHAPES[piece.kind].name}، والمكان يحتاج شكلًا آخر. انظر إلى حدود المكان.`,
        );
        return;
      }
      if (!fits(piece, slot)) {
        reject(piece.id, 'الشكل صحيح لكن اتجاهه مختلف. دوّره ثم ضعه.');
        return;
      }
      sound('correct');
      const next = { ...placed, [piece.id]: slotId };
      setPlaced(next);
      setFeedback(
        mode === 'training'
          ? { tone: 'good', text: `أحسنت! ${SHAPES[piece.kind].name} في مكانه.` }
          : null,
      );
      if (Object.keys(next).length < design.slots.length) return;
      window.setTimeout(() => {
        setFeedback(null);
        setPlaced({});
        const nextDesign = designs[index + 1];
        if (nextDesign) {
          setPieces(piecesFor(nextDesign, level, random));
          setIndex(index + 1);
          return;
        }
        sound('win');
        onComplete([
          { label: 'مجسّمات مكتملة', value: outOf(designs.length, designs.length) },
          { label: 'محاولات غير صحيحة', value: String(mistakes) },
          ...(level === 'hard' ? [{ label: 'مرات التدوير', value: String(rotations) }] : []),
        ]);
      }, 1400);
    },
  });

  if (!design) return null;
  const done = Object.keys(placed).length === design.slots.length;

  const rotate = (pieceId: string) => {
    sound('tap');
    setRotations(rotations + 1);
    setPieces(
      pieces.map((piece) =>
        piece.id === pieceId ? { ...piece, rotation: (piece.rotation + 90) % 360 } : piece,
      ),
    );
  };

  return (
    <GameFrame
      scene="geometry"
      place="ورشة الأشكال"
      instruction={`ابنِ ${design.name}: ضع كل شكل في مكانه${level === 'hard' ? '، ودوّره إن احتاج' : ''}.`}
      step={{ current: index + 1, total: designs.length }}
      mode={mode}
      hints={['ابدأ بالشكل الأكبر.', 'قارن عدد الأضلاع وطولها بحدود المكان.']}
      feedback={feedback}
    >
      <div className={kit.split}>
        <div
          className={cx(styles.blueprint, done && styles.blueprintDone)}
          dir="ltr"
          role="group"
          aria-label={`مخطط ${design.name}`}
        >
          {design.slots.map((slot) => {
            const filled = Object.entries(placed).find(([, slotId]) => slotId === slot.id);
            return (
              <button
                key={slot.id}
                type="button"
                className={cx(styles.slot, filled && styles.slotFilled)}
                style={{
                  insetInlineStart: `${String(slot.x)}%`,
                  insetBlockStart: `${String(slot.y)}%`,
                  inlineSize: `${String(slot.size)}%`,
                  blockSize: `${String(slot.size)}%`,
                }}
                aria-label={filled ? `${SHAPES[slot.kind].name} مركّب` : 'مكان فارغ في المخطط'}
                disabled={Boolean(filled)}
                {...zoneProps(slot.id)}
              >
                <ShapeSvg kind={slot.kind} rotation={slot.rotation} outline={!filled} />
              </button>
            );
          })}
        </div>
        <ul className={styles.tray} aria-label="صندوق الأشكال">
          {pieces
            .filter((piece) => !placed[piece.id])
            .map((piece) => (
              <li key={piece.id} className={styles.trayItem}>
                <button
                  type="button"
                  className={cx(
                    kit.tile,
                    styles.piece,
                    bounce === piece.id && kit.shake,
                    selected === piece.id && styles.pieceSelected,
                  )}
                  aria-label={`${SHAPES[piece.kind].name}${ROTATION_WORDS[piece.rotation] ?? ''}`}
                  {...itemProps(piece.id)}
                >
                  <ShapeSvg kind={piece.kind} rotation={piece.rotation} />
                  <span className={kit.tileLabel}>{SHAPES[piece.kind].name}</span>
                </button>
                {level === 'hard' ? (
                  <button
                    type="button"
                    className={cx(kit.tool, styles.rotate)}
                    aria-label={`دوّر ${SHAPES[piece.kind].name}`}
                    onClick={() => {
                      rotate(piece.id);
                    }}
                  >
                    <RotateCw aria-hidden="true" />
                  </button>
                ) : null}
              </li>
            ))}
        </ul>
      </div>
    </GameFrame>
  );
}
