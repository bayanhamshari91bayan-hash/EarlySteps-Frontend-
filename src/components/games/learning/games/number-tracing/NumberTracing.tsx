import { ArrowLeft } from 'lucide-react';
import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import type { Difficulty } from '@/components/games/real/types';
import { DIGIT_GLYPHS, DIGIT_NAMES } from '@/components/games/learning/content/digits';
import { Art, type ArtId } from '@/components/games/learning/kit/art';
import { ColoringBoard } from '@/components/games/learning/kit/ColoringBoard';
import { percent } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { Meter } from '@/components/games/learning/kit/Meter';
import { pick, shuffle } from '@/components/games/learning/kit/random';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { summarizeTrace, type TraceSummary } from '@/components/games/learning/kit/traceSummary';
import { TracingBoard } from '@/components/games/learning/kit/TracingBoard';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './NumberTracing.module.css';

type Stage = 'color' | 'trace' | 'match';
const STAGES: readonly Stage[] = ['color', 'trace', 'match'];
const STAGE_NAMES: Record<Stage, string> = {
  color: 'لوّن الرقم',
  trace: 'اكتب الرقم',
  match: 'طابق الكمية',
};
const DIGITS: Record<Difficulty, readonly number[]> = {
  easy: [1, 2, 3, 4, 5],
  medium: [0, 2, 3, 5, 6, 7, 8, 9],
  hard: [0, 2, 3, 4, 5, 6, 7, 8, 9],
};
const ROUNDS: Record<Difficulty, number> = { easy: 2, medium: 3, hard: 3 };
const OBJECTS: readonly ArtId[] = ['pencil', 'block', 'car', 'book', 'ball', 'apple', 'star'];

/** Number workshop: colour the hollow digit, trace its path, then drop it on the matching group. */
export function NumberTracing({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const digits = useMemo(() => pick(DIGITS[level], ROUNDS[level], random), [level, random]);
  const [round, setRound] = useState(0);
  const [stage, setStage] = useState<Stage>('color');
  const [coverage, setCoverage] = useState(0);
  const [coverages, setCoverages] = useState<number[]>([]);
  const [traces, setTraces] = useState<TraceSummary[]>([]);
  const [traced, setTraced] = useState<TraceSummary | null>(null);
  const [matchMistakes, setMatchMistakes] = useState(0);
  const [demo, setDemo] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const digit = digits[round] ?? 0;
  const groups = useMemo(() => {
    const counts = shuffle(
      [
        digit,
        ...pick(
          [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => n !== digit),
          2,
          random,
        ),
      ],
      random,
    );
    return counts.map((n, i) => ({ n, art: OBJECTS[(round * 3 + i) % OBJECTS.length] ?? 'block' }));
  }, [digit, round, random]);

  const finishDigit = () => {
    sound('win');
    setFeedback(null);
    setStage('color');
    setTraced(null);
    if (round + 1 < digits.length) {
      setRound(round + 1);
      return;
    }
    const coverageMean = coverages.reduce((s, v) => s + v, 0) / Math.max(1, coverages.length);
    const traceMean = traces.reduce((s, v) => s + v.accuracy, 0) / Math.max(1, traces.length);
    onComplete([
      { label: 'أرقام تعلّمتها', value: digits.join('، ') },
      { label: 'تغطية التلوين', value: percent(coverageMean) },
      { label: 'دقة تتبّع المسار', value: percent(traceMean) },
      { label: 'أخطاء مطابقة الكمية', value: String(matchMistakes) },
    ]);
  };

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (_item, zone) => {
      const ok = Number(zone) === digit;
      if (!ok) {
        setMatchMistakes(matchMistakes + 1);
        if (mode === 'training') {
          sound('wrong');
          setFeedback({ tone: 'try', text: 'عدّ الأشياء في المجموعة مرة أخرى.' });
          return;
        }
      }
      setFeedback(ok ? { tone: 'good', text: `صحيح! ${DIGIT_NAMES[digit] ?? ''}` } : null);
      window.setTimeout(finishDigit, 700);
    },
  });

  return (
    <GameFrame
      scene="workshop"
      place="ورشة الأرقام"
      instruction={`الرقم ${String(digit)} (${DIGIT_NAMES[digit] ?? ''}): ${STAGE_NAMES[stage]}.`}
      speech={`${DIGIT_NAMES[digit] ?? ''}. ${STAGE_NAMES[stage]}`}
      step={{
        current: round * STAGES.length + STAGES.indexOf(stage) + 1,
        total: digits.length * STAGES.length,
      }}
      mode={mode}
      hints={
        stage === 'trace'
          ? ['شاهد القلم البرتقالي يكتب الرقم.']
          : ['عدّ الأشياء واحدًا واحدًا بإصبعك.']
      }
      onHint={() => {
        setDemo(demo + 1);
      }}
      feedback={feedback}
    >
      {stage === 'color' ? (
        <div className={kit.split}>
          <ColoringBoard
            key={`c-${String(round)}`}
            glyph={String(digit)}
            label={`الرقم ${String(digit)} مفرّغ للتلوين`}
            onCoverage={setCoverage}
          />
          <div className={kit.boardColumn}>
            <span className={styles.digitBadge} aria-hidden="true">
              {digit}
            </span>
            <Meter label="نسبة التلوين" value={coverage} />
            <button
              type="button"
              className={kit.primary}
              onClick={() => {
                if (coverage < 0.5 && mode === 'training') {
                  setFeedback({ tone: 'try', text: 'لوّن أكثر قليلًا.' });
                  return;
                }
                sound('correct');
                setCoverages([...coverages, coverage]);
                setCoverage(0);
                setFeedback(null);
                setStage('trace');
              }}
            >
              التالي: اكتب الرقم
              <ArrowLeft aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
      {stage === 'trace' ? (
        <div className={kit.split}>
          <TracingBoard
            key={`t-${String(round)}`}
            glyph={DIGIT_GLYPHS[digit] ?? { strokes: [] }}
            label={`مسار كتابة الرقم ${String(digit)}`}
            level={level}
            mode={mode}
            demoRequest={demo}
            onMessage={(tone, text) => {
              setFeedback({ tone, text });
            }}
            onDone={(outcomes) => {
              const summary = summarizeTrace(outcomes);
              setTraced(summary);
              sound('correct');
              setFeedback({
                tone: 'good',
                text: `أحسنت! دقة التتبّع ${percent(summary.accuracy)}.`,
              });
            }}
          />
          <div className={kit.boardColumn}>
            <span className={styles.digitBadge} aria-hidden="true">
              {digit}
            </span>
            {traced ? (
              <button
                type="button"
                className={kit.primary}
                onClick={() => {
                  setTraces([...traces, traced]);
                  setFeedback(null);
                  setStage('match');
                }}
              >
                التالي: طابق الكمية
                <ArrowLeft aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      {stage === 'match' ? (
        <div className={styles.match}>
          <button
            type="button"
            className={cx(kit.tile, styles.digitCard)}
            aria-label={`بطاقة الرقم ${String(digit)}`}
            {...itemProps('digit')}
          >
            {digit}
          </button>
          <ul className={styles.groups} aria-label="مجموعات الأشياء">
            {groups.map((group) => (
              <li key={`${String(group.n)}-${group.art}`}>
                <button
                  type="button"
                  className={cx(kit.zone, styles.group)}
                  aria-label={`مجموعة فيها ${String(group.n)}`}
                  {...zoneProps(String(group.n))}
                >
                  <span className={styles.groupItems} aria-hidden="true">
                    {Array.from({ length: group.n }, (_, i) => (
                      <Art key={i} id={group.art} size="2.4rem" />
                    ))}
                    {group.n === 0 ? <span className={kit.note}>لا شيء</span> : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </GameFrame>
  );
}
