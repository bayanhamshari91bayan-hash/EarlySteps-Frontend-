import { Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { speakArabic, speechAvailable, stopSpeech } from '@/components/games/learning/kit/speech';
import { Button } from '@/components/ui/Button';
import { cx } from '@/utils/classNames';

import styles from './ReadAloudButton.module.css';

export interface ReadAloudButtonProps {
  /** What is read: the question and its choices (see `questionSpeech`). */
  text: string;
  label?: string;
  className?: string | undefined;
}

/**
 * «اقرأ السؤال» (client request 2026-12-12): reads the question aloud with the device's own Arabic
 * voice (Web Speech API, through the shared `speakArabic`). Nothing is downloaded; without an
 * Arabic voice it says so and the text stays on screen. Hidden where speech is unsupported.
 */
export function ReadAloudButton({ text, label = 'اقرأ السؤال', className }: ReadAloudButtonProps) {
  const [isMissing, setIsMissing] = useState(false);

  // Stop reading when the question changes or the player closes.
  useEffect(
    () => () => {
      stopSpeech();
    },
    [text],
  );

  if (!speechAvailable() || !text.trim()) return null;
  return (
    <div className={cx(styles.readAloud, className)}>
      <Button
        type="button"
        variant="soft"
        size="sm"
        iconStart={<Volume2 aria-hidden="true" />}
        onClick={() => {
          setIsMissing(!speakArabic(text));
        }}
      >
        {label}
      </Button>
      {isMissing ? (
        <small className={styles.note} role="status">
          لا يتوفر صوت عربي على هذا الجهاز. يمكنك قراءة السؤال على الشاشة.
        </small>
      ) : null}
    </div>
  );
}
