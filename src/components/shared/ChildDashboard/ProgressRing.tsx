import type { CSSProperties } from 'react';

import styles from './ProgressRing.module.css';

/**
 * The large percentage ring shared by the plan progress and the initial assessment
 * (client revision 2026-12-11).
 */
export function ProgressRing({ value, label }: { value: number; label: string }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className={styles.ring}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${percent.toString()}%`}
      style={{ '--progress': `${percent.toString()}%` } as CSSProperties}
    >
      <span className={styles.value}>
        <bdi>{`${percent.toString()}%`}</bdi>
      </span>
    </div>
  );
}
