import { CircleCheck, PlayCircle } from 'lucide-react';

import type { PlanSummaryFigures } from '@/services/api/planSummary';

import styles from './PlanProgressCard.module.css';

/**
 * «الخطة نشطة» / «الخطة مكتملة» (client revision 2026-12-11). Same rule as the backend, which
 * marks a plan Completed once every activity in it is completed. Nothing for an empty plan.
 */
export function PlanStatusBadge({ summary }: { summary: PlanSummaryFigures }) {
  if (summary.total === 0) return null;
  const isCompleted = summary.remaining === 0;
  return (
    <span className={styles.status} data-status={isCompleted ? 'completed' : 'active'}>
      {isCompleted ? <CircleCheck aria-hidden="true" /> : <PlayCircle aria-hidden="true" />}
      {isCompleted ? 'الخطة مكتملة' : 'الخطة نشطة'}
    </span>
  );
}
