import type { CSSProperties } from 'react';

import { cx } from '@/utils/classNames';

import styles from './KidAvatar.module.css';
import { kidLook, type KidGender } from './kidAvatarLook';

export interface KidAvatarProps {
  /** Child id: picks a stable picture (see `kidLook`). */
  id: string;
  gender: KidGender;
  className?: string | undefined;
}

/** Decorative cartoon picture for a child (the name is always shown next to it). */
export function KidAvatar({ id, gender, className }: KidAvatarProps) {
  const look = kidLook(id, gender);
  return (
    <span
      className={cx(styles.avatar, className)}
      style={{ '--kid-ring': look.ring } as CSSProperties}
      aria-hidden="true"
    >
      <img src={look.image} alt="" className={styles.image} draggable={false} />
    </span>
  );
}
