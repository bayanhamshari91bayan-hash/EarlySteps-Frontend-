import { CalendarDays, ChevronLeft, UserPlus, UsersRound } from 'lucide-react';
import { Link } from 'react-router';

import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button, getButtonClassName } from '@/components/ui/Button';
import { ADMIN_PATHS } from '@/constants/routes';
import {
  useAdminRoleCounts,
  useDashboardStats,
  useRecentUsers,
} from '@/features/dashboards/api/dashboardsApi';
import { DashboardGreetingBanner } from '@/features/dashboards/components/DashboardGreetingBanner';
import { dashboardPageStyles } from '@/features/dashboards/components/dashboardPageStyles';
import { DashboardStatsSection } from '@/features/dashboards/components/DashboardStatsGrid';
import { RoleTiles } from '@/features/dashboards/components/RoleTiles';
import { ROLE_DISPLAY } from '@/features/dashboards/super-admin/roleDisplay';
import { formatDisplayDate } from '@/utils/dateFormat';

import styles from './AdminDashboardPage.module.css';

export interface AdminDashboardPageProps {
  userName: string;
}

/** Dashboard fields the client does not want on the Admin dashboard (revision 2026-12-10). */
const HIDDEN_STAT_KEYS: ReadonlySet<string> = new Set(['إجمالي الانشطة', 'عدد الأطفال']);

/**
 * Admin dashboard in the Super Admin panel's look (client revision 2026-12-10): banner, stat cards
 * from `GET Admin/dashboard` (without activities and children), users by role and the newest
 * accounts from `GET Admin/users` (no shortcuts: the sidebar already links every Admin page). Only server values are shown.
 */
export function AdminDashboardPage({ userName }: AdminDashboardPageProps) {
  const stats = useDashboardStats('admin');
  return (
    <div className={dashboardPageStyles.page}>
      <DashboardGreetingBanner
        name={userName}
        subtitle="تابع المستخدمين والأطفال، وأدِر المحتوى والتقييم المبدئي من مكان واحد."
        tone="violet"
        greetingEmoji="🛡️"
        showDate
      />
      <div className={styles.tab}>
        <DashboardStatsSection
          stats={stats.data?.filter((stat) => !HIDDEN_STAT_KEYS.has(stat.key))}
          isPending={stats.isPending}
          error={stats.error}
          onRetry={() => void stats.refetch()}
        />
        <UsersByRole />
        <RecentUsers />
      </div>
    </div>
  );
}

/** Parents, teachers and specialists as the server counts them. */
function UsersByRole() {
  const query = useAdminRoleCounts();
  let content;
  if (query.isPending) {
    content = <LoadingState label="جارٍ تحميل الأعداد…" />;
  } else if (query.isError) {
    content = (
      <ErrorState
        title="تعذّر تحميل أعداد المستخدمين"
        description={query.error.message}
        action={
          <Button variant="outline" onClick={() => void query.refetch()}>
            إعادة المحاولة
          </Button>
        }
      />
    );
  } else if (!query.data) {
    content = <p className={styles.muted}>لم يُرسل الخادم أعداد المستخدمين حسب الدور.</p>;
  } else {
    content = <RoleTiles counts={query.data} />;
  }
  return (
    <section className={styles.section} aria-labelledby="admin-roles-title">
      <SectionHeader id="admin-roles-title" title="المستخدمون حسب الدور" icon={UsersRound} />
      {content}
    </section>
  );
}

/** The newest accounts (name, role, registration date), each opening the user's page. */
function RecentUsers() {
  const query = useRecentUsers();
  let content;
  if (query.isPending) {
    content = <LoadingState label="جارٍ تحميل المستخدمين…" />;
  } else if (query.isError) {
    content = (
      <ErrorState
        title="تعذّر تحميل المستخدمين"
        description={query.error.message}
        action={
          <Button variant="outline" onClick={() => void query.refetch()}>
            إعادة المحاولة
          </Button>
        }
      />
    );
  } else if (!query.data) {
    content = (
      <p className={styles.muted}>
        تاريخ التسجيل غير متاح بعد من الخادم. يظهر هنا بعد نشر آخر تحديث للباك.
      </p>
    );
  } else if (query.data.length === 0) {
    content = <p className={styles.muted}>لا يوجد مستخدمون مسجّلون بعد.</p>;
  } else {
    content = (
      <ul className={styles.users} aria-label="آخر المستخدمين المسجّلين">
        {query.data.map((user) => {
          const name = user.name || 'مستخدم بلا اسم';
          return (
            <li key={user.id}>
              <Link to={ADMIN_PATHS.userDetail(user.id)} className={styles.user}>
                <Avatar name={name} shape="circle" />
                <span className={styles.identity}>
                  <span className={styles.userName}>{name}</span>
                  {user.email ? (
                    <span className={styles.email} dir="ltr">
                      {user.email}
                    </span>
                  ) : null}
                </span>
                <span className={styles.userMeta}>
                  <Badge tone={user.role ? ROLE_DISPLAY[user.role].badgeTone : 'neutral'}>
                    {user.role ? ROLE_DISPLAY[user.role].label : user.roleValue || 'دور غير معروف'}
                  </Badge>
                  <time className={styles.date} dateTime={user.createdAt}>
                    <CalendarDays aria-hidden="true" />
                    {formatDisplayDate(user.createdAt)}
                  </time>
                </span>
                <ChevronLeft className={styles.chevron} aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <section className={styles.section} aria-labelledby="admin-recent-title">
      <SectionHeader
        id="admin-recent-title"
        title="آخر المستخدمين المسجّلين"
        icon={UserPlus}
        action={
          <Link
            to={ADMIN_PATHS.users}
            className={getButtonClassName({ variant: 'soft', size: 'sm' })}
          >
            عرض الكل
          </Link>
        }
      />
      {content}
    </section>
  );
}
