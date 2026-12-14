import { Play } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { getCategoryGradientClass } from '@/components/shared/CategoryTile';
import { ServerImage } from '@/components/shared/ServerImage';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cx } from '@/utils/classNames';

import type { AssessmentCategory } from '../types';

import styles from './AssessmentQuestionRunner.module.css';
import { categoryDecor } from './categoryDecor';

export interface CategoryIntroProps {
  category: AssessmentCategory;
  /** The category's position in the assessment (same colour and icon as its start card). */
  index: number;
  onStart: () => void;
}

/**
 * Client revision 2026-12-12: before a category's questions or games the child sees the category
 * name and icon (its own icon from the server when it has one), then «يلا نبدأ».
 */
export function CategoryIntro({ category, index, onStart }: CategoryIntroProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [category.id]);
  const { Icon, tone } = categoryDecor(index);
  return (
    <section className={styles.runner} aria-labelledby="assessment-category-intro">
      <Card className={cx(styles.card, styles.intro)}>
        <span className={cx(styles.introIcon, getCategoryGradientClass(tone))} aria-hidden="true">
          <ServerImage
            path={category.iconUrl}
            alt=""
            className={styles.introImage}
            fallback={<Icon />}
          />
        </span>
        <h2
          id="assessment-category-intro"
          ref={headingRef}
          tabIndex={-1}
          className={styles.introTitle}
        >
          {category.name}
        </h2>
        {category.description ? <p className={styles.hint}>{category.description}</p> : null}
        <Button
          size="lg"
          variant="accent"
          iconStart={<Play aria-hidden="true" />}
          onClick={onStart}
        >
          يلا نبدأ
        </Button>
      </Card>
    </section>
  );
}
