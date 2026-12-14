import { getNavigation } from '@/app/layouts/areaNavigation';
import { UserMenu } from '@/app/layouts/UserMenu';
import { DashboardLayout, type DashboardTone } from '@/components/layout/DashboardLayout';
import { ROLE_LABELS } from '@/constants/roleLabels';
import { useUnreadMessagesCount } from '@/hooks/api/useUnreadMessagesCount';
import { useSession } from '@/services/session';
import type { UserRole } from '@/types/roles';

/** Each role area keeps its own accent; the Super Admin shares the Admin tone. */
const ROLE_TONES: Record<UserRole, DashboardTone> = {
  SuperAdmin: 'admin',
  Admin: 'admin',
  Specialist: 'specialist',
  Teacher: 'teacher',
  Parent: 'parent',
};

export interface RoleAreaLayoutProps {
  role: UserRole;
}

/**
 * Shell for every role area (rendered inside `RequireRole`). Shows the signed-in user from the
 * session and the unread-messages badge from `GET Chats/unread-count` (polled).
 */
export function RoleAreaLayout({ role }: RoleAreaLayoutProps) {
  const session = useSession();
  // The Super Admin and Admin areas have no messages entry (Admin: client revision 2026-12-10).
  const unreadMessages = useUnreadMessagesCount(role !== 'SuperAdmin' && role !== 'Admin');
  // Client revisions 2026-10: no notifications icon in any area (the backend has no
  // notifications API). The logo and name show in every area, the Parent too (client request
  // 2026-12-12, replacing the 2026-10 "no logo for the Parent").
  const name = session?.user.name ?? '';
  const roleLabel = ROLE_LABELS[role];
  return (
    <DashboardLayout
      navItems={getNavigation(role, unreadMessages)}
      // No sidebar user card for any role: the name is in the top-bar account menu
      // (client revision 2026-12-10).
      tone={ROLE_TONES[role]}
      // Client revision 2026-12-10: «تغيير كلمة المرور» and logout live in the account menu
      // (click the name or avatar in the top bar), for every role.
      accountMenu={<UserMenu name={name} roleLabel={roleLabel} />}
      accountMenuCompact={<UserMenu name={name} roleLabel={roleLabel} compact />}
    />
  );
}
