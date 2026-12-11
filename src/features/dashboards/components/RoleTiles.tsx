import type { UserRole } from '@/types/roles';
import { cx } from '@/utils/classNames';

import type { RoleCount } from '../api/dashboardsApi';
import { ROLE_DISPLAY, ROLE_ORDER } from '../super-admin/roleDisplay';

import styles from './RoleTiles.module.css';

/** One coloured tile per role with the server's count (Super Admin and Admin dashboards). */
export function RoleTiles({ counts }: { counts: readonly RoleCount[] }) {
  return (
    <ul className={styles.tiles}>
      {ROLE_ORDER.flatMap((role: UserRole) => {
        const entry = counts.find((item) => item.role === role);
        if (!entry) return [];
        const display = ROLE_DISPLAY[role];
        return [
          <li key={role} className={cx(styles.tile, styles[role])}>
            <display.icon aria-hidden="true" />
            <p className={styles.count}>{entry.count}</p>
            <p className={styles.label}>{display.label}</p>
          </li>,
        ];
      })}
    </ul>
  );
}
