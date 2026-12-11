import { Check } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

import styles from './LoginSuccessDialog.module.css';

const MESSAGE = 'تم تسجيل الدخول بنجاح!';

export interface LoginSuccessDialogProps {
  isOpen: boolean;
}

/**
 * Short success confirmation shown after a successful login, before the redirect.
 * It has no actions: the page closes it by navigating away.
 */
export function LoginSuccessDialog({ isOpen }: LoginSuccessDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // The redirect follows on its own; Escape must not leave a half-closed state.
        event.preventDefault();
      }}
    >
      {isOpen ? (
        <div className={styles.content} role="status">
          <span className={styles.badge} aria-hidden="true">
            <Check className={styles.icon} strokeWidth={3} />
          </span>
          <h2 id={titleId} className={styles.title}>
            {MESSAGE}
          </h2>
        </div>
      ) : null}
    </dialog>
  );
}
