import { ChevronDown, KeyRound, LogOut } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import { ChangePasswordDialog } from '@/features/auth';

import styles from './UserMenu.module.css';
import { useLogout } from './useLogout';

export interface UserMenuProps {
  name: string;
  roleLabel: string;
  /** Compact: avatar only (mobile header). */
  compact?: boolean;
}

/**
 * Account menu in the top bar of every role area (client revision 2026-12-10): clicking the
 * avatar, name or arrow opens «تغيير كلمة المرور» and «تسجيل الخروج».
 */
export function UserMenu({ name, roleLabel, compact = false }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);
  const logout = useLogout();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = [
      ...(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []),
    ];
    const index = items.findIndex((item) => item === document.activeElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else if (event.key === 'Tab') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        data-compact={compact || undefined}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        aria-label={`قائمة الحساب: ${name}`}
        onClick={() => {
          setIsOpen((open) => !open);
        }}
      >
        <Avatar name={name} size={compact ? 'sm' : 'lg'} shape="circle" className={styles.avatar} />
        {compact ? null : (
          <span className={styles.text}>
            <span className={styles.name}>{name}</span>
            <span className={styles.role}>{roleLabel}</span>
          </span>
        )}
        <ChevronDown aria-hidden="true" className={styles.chevron} />
      </button>

      {isOpen ? (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="قائمة الحساب"
          className={styles.menu}
          onKeyDown={onMenuKeyDown}
        >
          <div className={styles.menuHeader} aria-hidden="true">
            <span className={styles.name}>{name}</span>
            <span className={styles.role}>{roleLabel}</span>
          </div>
          <button
            type="button"
            role="menuitem"
            className={styles.item}
            onClick={() => {
              setIsOpen(false);
              setIsPasswordOpen(true);
            }}
          >
            <KeyRound aria-hidden="true" />
            تغيير كلمة المرور
          </button>
          <button
            type="button"
            role="menuitem"
            className={styles.item}
            data-tone="danger"
            onClick={logout}
          >
            <LogOut aria-hidden="true" />
            تسجيل الخروج
          </button>
        </div>
      ) : null}

      <ChangePasswordDialog
        isOpen={isPasswordOpen}
        onClose={() => {
          setIsPasswordOpen(false);
        }}
      />
    </div>
  );
}
