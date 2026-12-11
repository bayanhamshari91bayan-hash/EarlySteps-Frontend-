import { useMemo, useState } from 'react';

import { cx } from '@/utils/classNames';

import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import { useDragDrop } from '@/components/games/learning/kit/useDragDrop';
import type { LearningGameProps } from '@/components/games/learning/types';
import { patternRounds, tokenKey, tokenName, type BeadColor, type Token } from './patterns';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './PatternComplete.module.css';

const FILL: Record<BeadColor, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  yellow: '#facc15',
  green: '#22c55e',
};

const BEAD_PATHS = {
  circle: <circle cx="30" cy="30" r="24" />,
  square: <rect x="8" y="8" width="44" height="44" rx="6" />,
  triangle: <path d="M30 5 L55 53 H5 Z" />,
  star: <path d="M30 4 L37 22 L56 22 L41 34 L47 54 L30 42 L13 54 L19 34 L4 22 L23 22 Z" />,
};

function TokenView({ token }: { token: Token }) {
  if (token.kind === 'text') return <span className={styles.text}>{token.text}</span>;
  if (token.kind === 'arrow') {
    return (
      <svg viewBox="0 0 60 60" className={styles.svg} aria-hidden="true">
        <g transform={`rotate(${String(token.rotation)} 30 30)`}>
          <path
            d="M30 6 L50 30 H38 V54 H22 V30 H10 Z"
            fill="#6366f1"
            stroke="#1e293b"
            strokeWidth="2.5"
          />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 60 60" className={styles.svg} aria-hidden="true">
      <g fill={FILL[token.color]} stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round">
        {BEAD_PATHS[token.shape]}
      </g>
    </svg>
  );
}

/** Pattern necklace: discover the rule, then drag the right piece into the empty place. */
export function PatternComplete({
  level,
  mode,
  onComplete,
  random = Math.random,
}: LearningGameProps) {
  const rounds = useMemo(() => patternRounds(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [filled, setFilled] = useState<Token | null>(null);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [bounce, setBounce] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const sound = useGameSound();
  const round = rounds[index];

  const { itemProps, zoneProps } = useDragDrop({
    onDrop: (key) => {
      if (!round || filled) return;
      const token = round.options.find((option) => tokenKey(option) === key);
      const answer = round.tokens[round.gap];
      if (!token || !answer) return;
      const ok = tokenKey(token) === tokenKey(answer);
      if (!ok && mode === 'training') {
        sound('wrong');
        setMistakes(mistakes + 1);
        setBounce(key);
        window.setTimeout(() => {
          setBounce(null);
        }, 400);
        setFeedback({
          tone: 'try',
          text: 'هذه القطعة لا تتبع القاعدة. انظر إلى ما قبل الفراغ وما بعده.',
        });
        return;
      }
      sound(ok ? 'correct' : 'tap');
      if (!ok) setMistakes(mistakes + 1);
      const nextCorrect = correct + (ok ? 1 : 0);
      setCorrect(nextCorrect);
      setFilled(token);
      setFeedback(
        ok
          ? { tone: 'good', text: 'أحسنت! اكتشفت القاعدة.' }
          : { tone: 'info', text: 'تم تسجيل الإجابة.' },
      );
      window.setTimeout(() => {
        setFilled(null);
        setFeedback(null);
        if (index + 1 < rounds.length) {
          setIndex(index + 1);
          return;
        }
        sound('win');
        onComplete([
          { label: 'أنماط صحيحة', value: outOf(nextCorrect, rounds.length) },
          { label: 'محاولات غير صحيحة', value: String(mistakes + (ok ? 0 : 1)) },
        ]);
      }, 1200);
    },
  });

  if (!round) return null;
  const before = round.tokens[round.gap - 1];
  const hints = [
    'قل أسماء القطع بصوت عالٍ لتسمع التكرار.',
    before
      ? `القطعة قبل الفراغ: ${tokenName(before)}. ماذا يأتي بعدها عادةً؟`
      : 'انظر إلى أول القطع.',
  ];

  return (
    <GameFrame
      scene="studio"
      place="عِقد الأنماط"
      instruction="اكتشف القاعدة وضع القطعة المناسبة في الفراغ."
      step={{ current: index + 1, total: rounds.length }}
      mode={mode}
      hints={hints}
      feedback={feedback}
    >
      <ol
        className={styles.necklace}
        dir={round.tokens[0]?.kind === 'text' && round.rule !== 'alphabet' ? 'ltr' : 'rtl'}
        aria-label="النمط"
      >
        {round.tokens.map((token, i) => {
          if (i !== round.gap) {
            return (
              <li key={i} className={styles.bead} aria-label={tokenName(token)}>
                <TokenView token={token} />
              </li>
            );
          }
          return (
            <li key={i} className={styles.bead}>
              <button
                type="button"
                className={cx(kit.zone, styles.gap, filled && kit.zoneFilled)}
                aria-label={filled ? `الفراغ: ${tokenName(filled)}` : 'الفراغ'}
                {...zoneProps('gap')}
              >
                {filled ? <TokenView token={filled} /> : <span aria-hidden="true">؟</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <ul className={styles.options} aria-label="القطع">
        {round.options.map((option) => {
          const key = tokenKey(option);
          return (
            <li key={key}>
              <button
                type="button"
                className={cx(kit.tile, styles.option, bounce === key && kit.shake)}
                aria-label={tokenName(option)}
                {...itemProps(key, filled !== null)}
              >
                <TokenView token={option} />
              </button>
            </li>
          );
        })}
      </ul>
    </GameFrame>
  );
}
