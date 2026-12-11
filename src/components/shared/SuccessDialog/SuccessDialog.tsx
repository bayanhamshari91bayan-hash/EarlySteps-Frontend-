import { useEffect, useId, useRef } from 'react';

import { Button } from '@/components/ui/Button';

import styles from './SuccessDialog.module.css';

export interface SuccessDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message?: string | undefined;
  confirmLabel?: string;
}

/**
 * Centred success pop-up with an animated check mark (client revision 2026-12-10, «SweetAlert»
 * style). Native `<dialog>`: focus moves to the button, Escape and a backdrop click close it.
 */
export function SuccessDialog({
  isOpen,
  onClose,
  title,
  message,
  confirmLabel = 'حسناً',
}: SuccessDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const messageId = useId();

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
      aria-describedby={message ? messageId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {isOpen ? (
        <div className={styles.body}>
          <svg className={styles.icon} viewBox="0 0 80 80" aria-hidden="true" focusable="false">
            <circle className={styles.ring} cx="40" cy="40" r="36" />
            <path className={styles.check} d="M24 41 L35 52 L57 29" />
          </svg>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {message ? (
            <p id={messageId} className={styles.message}>
              {message}
            </p>
          ) : null}
          <Button autoFocus onClick={onClose} className={styles.button}>
            {confirmLabel}
          </Button>
        </div>
      ) : null}
    </dialog>
  );
}
