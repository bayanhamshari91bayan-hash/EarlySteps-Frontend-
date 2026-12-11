import { ArrowLeft, ChevronDown, CircleCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router';

import { getButtonClassName } from '@/components/ui/Button';
import { ROUTE_PATHS } from '@/constants/routes';
import { cx } from '@/utils/classNames';
import { jumpToElement } from '@/utils/inPageLink';

import { LANDING_COPY } from '../content';

import { HeroVisual } from './HeroVisual';
import styles from './HeroSection.module.css';

const { hero } = LANDING_COPY;

export interface HeroSectionProps {
  /** Id of the section the "discover more" hint scrolls to. */
  nextSectionId: string;
}

export function HeroSection({ nextSectionId }: HeroSectionProps) {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <span className={styles.glowA} aria-hidden="true" />
      <span className={styles.glowB} aria-hidden="true" />
      <div className={styles.grid}>
        <div className={styles.text}>
          <p className={styles.badge}>
            <Sparkles aria-hidden="true" />
            {hero.badge}
          </p>
          <h1 id="hero-title" className={styles.title}>
            {hero.titleStart}{' '}
            <span className={styles.noWrap}>
              <span className={styles.highlight}>
                <span className={styles.titleText}>{hero.titleHighlight}</span>
              </span>
            </span>
          </h1>
          <p className={styles.description}>{hero.description}</p>
          <ul className={styles.features}>
            {hero.features.map((feature) => (
              <li key={feature} className={styles.feature}>
                <CircleCheck aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>
          <div className={styles.ctas}>
            <Link
              to={ROUTE_PATHS.register}
              className={cx(getButtonClassName({ size: 'lg' }), styles.primaryCta)}
            >
              {hero.primaryCta}
              <ArrowLeft aria-hidden="true" />
            </Link>
          </div>
        </div>
        <HeroVisual />
      </div>
      <a
        href={`#${nextSectionId}`}
        className={styles.scrollHint}
        onClick={(event) => {
          jumpToElement(event, nextSectionId);
        }}
      >
        {hero.scrollHint}
        <ChevronDown aria-hidden="true" />
      </a>
    </section>
  );
}
