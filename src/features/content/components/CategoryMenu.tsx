import { EllipsisVertical, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

import { IconButton } from '@/components/ui/IconButton';

import styles from './CategoryMenu.module.css';

interface CategoryMenuProps {
  name: string;
  onEdit: () => void;
  onDelete: () => void;
}

/** «⋮» on a category card: opens a small menu with «تعديل» and «حذف». */
export function CategoryMenu({ name, onEdit, onDelete }: CategoryMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    rootRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const choose = (action: () => void) => {
    setIsOpen(false);
    action();
  };

  return (
    <div className={styles.root} ref={rootRef}>
      <IconButton
        icon={EllipsisVertical}
        label={`خيارات التصنيف ${name}`}
        variant="muted"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => {
          setIsOpen((open) => !open);
        }}
      />
      {isOpen ? (
        <div id={menuId} role="menu" className={styles.menu} aria-label={`خيارات التصنيف ${name}`}>
          <button
            type="button"
            role="menuitem"
            className={styles.item}
            aria-label={`تعديل التصنيف ${name}`}
            onClick={() => {
              choose(onEdit);
            }}
          >
            <Pencil aria-hidden="true" />
            تعديل
          </button>
          <button
            type="button"
            role="menuitem"
            className={`${styles.item} ${styles.danger}`}
            aria-label={`حذف التصنيف ${name}`}
            onClick={() => {
              choose(onDelete);
            }}
          >
            <Trash2 aria-hidden="true" />
            حذف
          </button>
        </div>
      ) : null}
    </div>
  );
}
