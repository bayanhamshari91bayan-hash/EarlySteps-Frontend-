import { CircleCheck, Circle, Hash, Palette, Star, Type, Volume2 } from 'lucide-react';

import girlBow from '@/assets/images/avatars/girl-hair-bow.webp';
import { cx } from '@/utils/classNames';

import { HIGHLIGHT_CARDS, LANDING_COPY, type HighlightCard } from '../content';

import styles from './HeroVisual.module.css';

const CARD_POSITION: Record<HighlightCard['id'], string | undefined> = {
  play: styles.play,
  'follow-up': styles.followUp,
  children: styles.children,
};

const LETTERS = ['أ', 'ب', 'ت', 'ث'] as const;
const RIGHT_LETTER = 'ب';
const STARS = 3;
const PLAN_ICONS = [Type, Hash, Palette] as const;
const DONE_ITEMS = 2;
const BUBBLES = [
  { text: 'أ', className: styles.bubbleA },
  { text: '٣', className: styles.bubbleB },
  { text: 'ج', className: styles.bubbleC },
] as const;

/**
 * Hero illustration built in code (client revision 2026-12-11, replaces the photo): the child's
 * plan card behind, a letters game in front, a cheering child and floating letters around.
 */
export function HeroVisual() {
  const { hero } = LANDING_COPY;
  return (
    <div className={styles.visual}>
      <div className={styles.scene} role="img" aria-label={hero.imageAlt}>
        <span className={styles.blob} aria-hidden="true" />
        <span className={styles.confetti} aria-hidden="true" />

        <div className={styles.plan} aria-hidden="true">
          <p className={styles.planTitle}>{hero.planTitle}</p>
          <ul className={styles.planList}>
            {hero.planItems.map((item, index) => {
              const Icon = PLAN_ICONS[index] ?? Type;
              const done = index < DONE_ITEMS;
              return (
                <li key={item} className={styles.planItem}>
                  <span className={styles.planIcon} data-index={index}>
                    <Icon />
                  </span>
                  <span className={styles.planName}>{item}</span>
                  {done ? (
                    <CircleCheck className={styles.planDone} />
                  ) : (
                    <Circle className={styles.planTodo} />
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div className={styles.tablet} aria-hidden="true">
          <div className={styles.screenHead}>
            <span className={styles.gameTitle}>{hero.gameTitle}</span>
            <span className={styles.stars}>
              {Array.from({ length: STARS }, (_, i) => (
                <Star key={i} />
              ))}
            </span>
          </div>
          <p className={styles.question}>
            <Volume2 />
            {hero.gameQuestion}
          </p>
          <div className={styles.letters}>
            {LETTERS.map((letter) => (
              <span
                key={letter}
                className={cx(styles.letter, letter === RIGHT_LETTER && styles.rightLetter)}
              >
                {letter}
              </span>
            ))}
          </div>
        </div>

        <div className={styles.kidWrap} aria-hidden="true">
          <span className={styles.cheer}>{hero.cheer}</span>
          <img src={girlBow} alt="" className={styles.kid} width={120} height={120} />
        </div>

        {BUBBLES.map((bubble) => (
          <span
            key={bubble.text}
            className={cx(styles.bubble, bubble.className)}
            aria-hidden="true"
          >
            {bubble.text}
          </span>
        ))}
      </div>
      <ul className={styles.cards}>
        {HIGHLIGHT_CARDS.map((card) => (
          <li key={card.id} className={cx(styles.card, CARD_POSITION[card.id])}>
            <span className={cx(styles.cardIcon, styles[card.tone])} aria-hidden="true">
              <card.icon />
            </span>
            <span>
              <span className={styles.cardTitle}>{card.title}</span>
              <br />
              <span className={styles.cardSubtitle}>{card.subtitle}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
