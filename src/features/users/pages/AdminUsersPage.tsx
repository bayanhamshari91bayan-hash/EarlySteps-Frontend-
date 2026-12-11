import {
  Baby,
  BriefcaseMedical,
  CalendarDays,
  ChevronLeft,
  GraduationCap,
  Info,
  UserRound,
  Users,
  UsersRound,
  UserX,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { PageBanner } from '@/components/shared/PageBanner';
import { SearchField } from '@/components/shared/SearchField';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ADMIN_PATHS } from '@/constants/routes';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDisplayDate } from '@/utils/dateFormat';

import {
  ROLE_WIRE_VALUES,
  type AdminUser,
  type AdminUsersTotals,
  type FilterableRole,
} from '../api/usersApi';
import { useAdminUsers } from '../api/usersQueries';
import { RoleBadge } from '../components/RoleBadge';

import styles from './users.module.css';

type RoleFilter = FilterableRole | 'all';

interface FilterTile {
  value: RoleFilter;
  label: string;
  icon: LucideIcon;
  /** The server total shown on the tile. */
  count: (totals: AdminUsersTotals) => number | null;
}

/** «الكل» counts the three listed roles (the server's `totalUsers` follows the active filter). */
function allUsersCount(totals: AdminUsersTotals): number | null {
  const parts = [totals.totalParents, totals.totalTeachers, totals.totalSpecialists];
  if (parts.some((part) => part === null)) return totals.totalUsers;
  return parts.reduce<number>((sum, part) => sum + (part ?? 0), 0);
}

const FILTER_TILES: readonly FilterTile[] = [
  { value: 'all', label: 'الكل', icon: Users, count: allUsersCount },
  { value: 'Parent', label: 'أولياء الأمور', icon: UserRound, count: (t) => t.totalParents },
  { value: 'Teacher', label: 'المعلمون', icon: GraduationCap, count: (t) => t.totalTeachers },
  {
    value: 'Specialist',
    label: 'الأخصائيون',
    icon: BriefcaseMedical,
    count: (t) => t.totalSpecialists,
  },
];

/** Role tiles with the server totals; each one filters the list (client revision 2026-12-10). */
function RoleFilterTiles({
  totals,
  value,
  onChange,
}: {
  totals: AdminUsersTotals | undefined;
  value: RoleFilter;
  onChange: (value: RoleFilter) => void;
}) {
  return (
    <div className={styles.tiles} role="group" aria-label="تصفية حسب الدور">
      {FILTER_TILES.map((tile) => {
        const count = totals ? tile.count(totals) : null;
        return (
          <button
            key={tile.value}
            type="button"
            className={styles.tile}
            data-role={tile.value}
            aria-pressed={value === tile.value}
            onClick={() => {
              onChange(tile.value);
            }}
          >
            <span className={styles.tileIcon} aria-hidden="true">
              <tile.icon />
            </span>
            <span className={styles.tileText}>
              <span className={styles.tileCount}>{count ?? '—'}</span>
              <span className={styles.tileLabel}>{tile.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** One user: a table row on wide screens, a card on phones; the whole row opens the user. */
function UserRow({ user }: { user: AdminUser }) {
  const name = user.name || 'مستخدم بلا اسم';
  return (
    <tr className={styles.userRow} data-role={user.role ?? undefined}>
      <td className={styles.userCell}>
        <Avatar name={name} shape="circle" className={styles.userAvatar} />
        <Link to={ADMIN_PATHS.userDetail(user.id)} className={styles.rowLink}>
          {name}
        </Link>
      </td>
      <td className={styles.emailCell}>
        {user.email ? (
          <bdi dir="ltr" className={styles.email}>
            {user.email}
          </bdi>
        ) : (
          '—'
        )}
      </td>
      <td className={styles.tagCell}>
        <RoleBadge role={user.role} roleValue={user.roleValue} />
      </td>
      <td className={styles.tagCell} data-label="الأطفال">
        {user.childrenCount !== null && user.role === 'Parent' ? (
          <span className={styles.children}>
            <Baby aria-hidden="true" />
            {user.childrenCount}
          </span>
        ) : (
          <span className={styles.none}>—</span>
        )}
      </td>
      <td className={styles.tagCell}>
        {user.createdAt ? (
          <time className={styles.joined} dateTime={user.createdAt}>
            <CalendarDays aria-hidden="true" />
            {formatDisplayDate(user.createdAt)}
          </time>
        ) : (
          <span className={styles.none}>—</span>
        )}
      </td>
      <td className={styles.tagCell}>
        {user.emailConfirmed === null ? (
          <span className={styles.none}>—</span>
        ) : (
          <Badge tone={user.emailConfirmed ? 'success' : 'warning'}>
            {user.emailConfirmed ? 'البريد مؤكَّد' : 'البريد غير مؤكَّد'}
          </Badge>
        )}
      </td>
      <td className={styles.chevronCell} aria-hidden="true">
        <ChevronLeft className={styles.rowChevron} />
      </td>
    </tr>
  );
}

/**
 * Admin users list (`GET Admin/users?Role=&Search=`): server-side search and role filter,
 * totals from the server. Read-only — no user management endpoints exist (BLOCKED BY BACKEND).
 */
export function AdminUsersPage() {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const search = useDebouncedValue(query.trim());
  const users = useAdminUsers(roleFilter === 'all' ? '' : ROLE_WIRE_VALUES[roleFilter], search);

  let content;
  if (users.isPending) {
    content = <LoadingState label="جارٍ تحميل المستخدمين…" />;
  } else if (users.error) {
    content = (
      <ErrorState
        title="تعذّر تحميل المستخدمين"
        description={users.error.message}
        action={
          <Button variant="outline" onClick={() => void users.refetch()}>
            إعادة المحاولة
          </Button>
        }
      />
    );
  } else if (users.data.users.length === 0) {
    content = (
      <EmptyState
        icon={<UserX />}
        title="لا يوجد مستخدمون مطابقون"
        description="جرّب اسماً آخر أو دوراً آخر."
      />
    );
  } else {
    content = (
      <div className={styles.tableCard} data-stale={users.isPlaceholderData || undefined}>
        <table
          className={styles.table}
          aria-label="المستخدمون"
          aria-busy={users.isPlaceholderData || undefined}
        >
          <thead>
            <tr>
              <th scope="col">المستخدم</th>
              <th scope="col">البريد الإلكتروني</th>
              <th scope="col">الدور</th>
              <th scope="col">الأطفال</th>
              <th scope="col">تاريخ التسجيل</th>
              <th scope="col">حالة البريد</th>
              <th scope="col">
                <span className="visually-hidden">فتح</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.data.users.map((user) => (
              <UserRow key={user.id} user={user} />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PageBanner
        tone="violet"
        eyebrow={
          <span className={styles.bannerEyebrow}>
            <UsersRound aria-hidden="true" />
            إدارة المستخدمين
          </span>
        }
        title="المستخدمون"
        subtitle="أولياء الأمور والمعلمون والأخصائيون المسجّلون في المنصة. اضغط على أي مستخدم لعرض ملفه."
      />
      <RoleFilterTiles totals={users.data?.totals} value={roleFilter} onChange={setRoleFilter} />
      <div className={styles.toolbar}>
        <SearchField
          label="ابحث بالاسم أو البريد..."
          placeholder="ابحث بالاسم أو البريد..."
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
        {users.data ? (
          <p className={styles.resultCount} aria-live="polite">
            {`النتائج: ${users.data.users.length.toString()}`}
          </p>
        ) : null}
      </div>
      {content}
      <p className={styles.note}>
        <Info aria-hidden="true" />
        إنشاء حسابات المعلمين والأخصائيين وإيقافها متاح للمدير العام فقط.
      </p>
    </div>
  );
}
