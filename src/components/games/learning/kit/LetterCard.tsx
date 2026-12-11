import { Volume2 } from 'lucide-react';
import { useState } from 'react';

import type { ArabicLetter } from '../content/letters';
import { Art } from './art';
import { useLearningSettings } from './settings';
import { speakArabic } from './speech';

import styles from './kit.module.css';

/** Letter name, sound, a familiar word with its picture, and optional pronunciation. */
export function LetterCard({
  letter,
  compact = false,
}: {
  letter: ArabicLetter;
  compact?: boolean;
}) {
  const { volume } = useLearningSettings();
  const [missing, setMissing] = useState(false);
  return (
    <aside className={styles.letterCard} aria-label={`حرف ${letter.name}`}>
      <span className={styles.letterCardChar} aria-hidden="true">
        {letter.char}
      </span>
      <strong className={styles.letterCardName}>{`حرف ${letter.name}`}</strong>
      {compact ? null : (
        <span className={styles.letterCardWord}>
          <Art id={letter.art} size="3.5rem" />
          <span>{letter.word}</span>
        </span>
      )}
      <button
        type="button"
        className={styles.tool}
        onClick={() => {
          setMissing(!speakArabic(`${letter.name}. ${letter.sound}. ${letter.word}`, { volume }));
        }}
      >
        <Volume2 aria-hidden="true" />
        <span className={styles.toolText}>اسمع الحرف</span>
      </button>
      {missing ? (
        <span className={styles.note} role="status">
          لا يتوفر صوت عربي على هذا الجهاز.
        </span>
      ) : null}
    </aside>
  );
}
