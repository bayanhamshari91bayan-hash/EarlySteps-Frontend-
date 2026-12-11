import { percent } from './format';

import styles from './kit.module.css';

/** A labelled progress bar with its value in words (never colour only). */
export function Meter({ label, value }: { label: string; value: number }) {
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <div className={styles.meter}>
      <span>{`${label}: ${percent(clamped)}`}</span>
      <span
        className={styles.meterBar}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped * 100)}
      >
        <span className={styles.meterFill} style={{ inlineSize: `${String(clamped * 100)}%` }} />
      </span>
    </div>
  );
}
