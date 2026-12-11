import { CalendarDays, ChevronLeft, UserRound } from 'lucide-react';
import { Link } from 'react-router';

import { KidAvatar } from '@/components/shared/KidAvatar';
import { Avatar } from '@/components/ui/Avatar';
import type { ChildSummary } from '@/services/api/childrenLists';
import { formatAge } from '@/utils/age';

import styles from './ChildAvatarCard.module.css';

const GENDER_SYMBOL = { ولد: '♂', بنت: '♀' } as const;

/**
 * Child card with a cartoon avatar (Parent children page and dashboards, staff dashboards) (client revision 2026-12-10): a cartoon avatar picked from the
 * child's id and gender (nothing stored), name, age and gender chips, and «عرض الملف». Only the
 * fields `GET Parent/GetMyChildren` returns — nothing invented.
 */
export interface ChildAvatarCardProps {
  child: ChildSummary;
  /** The child's profile page. */
  to: string;
  /** Staff dashboards: show the parent's name the children list sends. */
  showParent?: boolean;
}

export function ChildAvatarCard({ child, to, showParent = false }: ChildAvatarCardProps) {
  return (
    <article className={styles.card} data-gender={child.gender === 'بنت' ? 'girl' : 'boy'}>
      <span className={styles.blob} aria-hidden="true" />
      <span className={styles.dot} aria-hidden="true" />
      {child.gender ? (
        <KidAvatar id={child.id} gender={child.gender === 'بنت' ? 'girl' : 'boy'} />
      ) : (
        <Avatar name={child.fullName} size="xl" shape="circle" className={styles.avatar} />
      )}
      <h3 className={styles.name}>{child.fullName}</h3>
      <ul className={styles.chips} aria-label={`بيانات ${child.fullName}`}>
        {child.age === null ? null : (
          <li className={styles.chip}>
            <CalendarDays aria-hidden="true" />
            {formatAge(child.age)}
          </li>
        )}
        {child.gender ? (
          <li className={styles.chip} data-tone="gender">
            <span aria-hidden="true" className={styles.symbol}>
              {GENDER_SYMBOL[child.gender]}
            </span>
            {child.gender}
          </li>
        ) : null}
        {showParent && child.parentName ? (
          <li className={styles.chip}>
            <UserRound aria-hidden="true" />
            {`ولي الأمر: ${child.parentName}`}
          </li>
        ) : null}
      </ul>
      <Link to={to} className={styles.open} aria-label={`عرض ملف ${child.fullName}`}>
        عرض الملف
        <ChevronLeft aria-hidden="true" />
      </Link>
    </article>
  );
}
