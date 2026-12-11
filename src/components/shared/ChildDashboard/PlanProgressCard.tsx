import { useId } from 'react';

import type { PlanSummaryFigures } from '@/services/api/planSummary';

import styles from './PlanProgressCard.module.css';
import { PlanStatusBadge } from './PlanStatusBadge';
import { ProgressRing } from './ProgressRing';

export interface PlanProgressCardProps {
  summary: PlanSummaryFigures;
}

/**
 * Staff plan progress: a large ring with the completion %, the plan status and «X من Y نشاطاً
 * مكتمل». Client revision 2026-12-11: the figure chips (completed, remaining, answers, mean
 * score, assessment score) were removed — the initial assessment has its own ring.
 */
export function PlanProgressCard({ summary }: PlanProgressCardProps) {
  const titleId = useId();
  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <ProgressRing value={summary.progress ?? 0} label="تقدّم الخطة التدريبية" />
      <div className={styles.body}>
        <div className={styles.titleRow}>
          <h2 id={titleId} className={styles.title}>
            تقدّم الخطة التدريبية
          </h2>
          <PlanStatusBadge summary={summary} />
        </div>
        <p className={styles.count}>
          {`${summary.completed.toString()} من ${summary.total.toString()} نشاطاً مكتمل`}
        </p>
      </div>
    </section>
  );
}
