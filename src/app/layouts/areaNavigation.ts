import {
  BrainCircuit,
  BriefcaseMedical,
  FileText,
  FolderCog,
  Crown,
  Gamepad2,
  House,
  LayoutDashboard,
  MessageCircle,
  UserCog,
  Users,
} from 'lucide-react';

import type { NavLinkItem } from '@/components/layout/navigation';
import { showPracticeCatalogs } from '@/config/env';
import { ADMIN_PATHS, getAreaPaths, ROUTE_PATHS, type AreaRole } from '@/constants/routes';
import type { UserRole } from '@/types/roles';

/** Children nav label: the parent sees their own children, staff see the children they follow. */
const CHILDREN_LABEL: Record<Exclude<AreaRole, 'Admin'>, string> = {
  Parent: 'أطفالي',
  Teacher: 'الأطفال',
  Specialist: 'الأطفال',
};

/**
 * Sidebar order: dashboard, children, (Admin management pages), (Specialist reports), messages.
 * Reports for the Specialist and the Parent (client revision 2026-11), no children entry
 * for the Admin (the Admin reaches children
 * through «إسناد الأخصائيين» and the users pages). The static practice tests/games are listed only
 * in development mock mode (they are not backend data).
 */
function buildAreaNav(role: AreaRole, unreadMessages: number): NavLinkItem[] {
  const paths = getAreaPaths(role);
  return [
    {
      to: paths.dashboard,
      label: role === 'Parent' ? 'الرئيسية' : 'لوحة القيادة',
      icon: role === 'Parent' ? House : LayoutDashboard,
    },
    ...(role === 'Admin' ? [] : [{ to: paths.children, label: CHILDREN_LABEL[role], icon: Users }]),
    ...(role === 'Admin'
      ? [
          { to: ADMIN_PATHS.users, label: 'المستخدمون', icon: UserCog },
          { to: ADMIN_PATHS.specialists, label: 'إسناد الأخصائيين', icon: BriefcaseMedical },
          { to: ADMIN_PATHS.content, label: 'إدارة المحتوى', icon: FolderCog },
        ]
      : []),
    // Parent, Teacher and Specialist never get standalone Tests / Games tabs: children reach games
    // and tests only through the assigned training plan and the initial assessment (redesign
    // 2026-12). The static practice catalogs stay listed for the Admin in development mock mode.
    ...(showPracticeCatalogs && role === 'Admin'
      ? [
          { to: paths.tests, label: 'الاختبارات', icon: BrainCircuit },
          { to: paths.games, label: 'الألعاب', icon: Gamepad2 },
        ]
      : []),
    // The Specialist writes reports (2026-10). The Parent has no reports tab (client revision
    // 2026-12-10).
    // The Admin reads every specialist's reports (client revision 2026-12-10).
    ...(role === 'Specialist' || role === 'Admin'
      ? [{ to: paths.reports, label: 'التقارير', icon: FileText }]
      : []),
    // No messages entry for the Admin (client revision 2026-12-10).
    ...(role === 'Admin'
      ? []
      : [
          { to: paths.messages, label: 'الرسائل', icon: MessageCircle, badgeCount: unreadMessages },
        ]),
  ];
}

/** Sidebar navigation per role. Every item is a real route — no dead links. */
export function getNavigation(role: UserRole, unreadMessages = 0): NavLinkItem[] {
  if (role === 'SuperAdmin') {
    return [{ to: ROUTE_PATHS.superAdmin, label: 'لوحة التحكم', icon: Crown, end: true }];
  }
  return buildAreaNav(role, unreadMessages);
}
