import { ChildAvatarCard } from '@/components/shared/ChildAvatarCard';
import type { ChildSummary } from '@/services/api/childrenLists';

export interface StaffChildCardProps {
  child: ChildSummary;
  /** Role-scoped profile path. */
  profilePath: string;
}

/**
 * Child card for staff dashboards (client revision 2026-12-10): the same avatar card as the
 * Parent's, plus the parent's name. Only what the children endpoints return (age, gender, parent).
 */
export function StaffChildCard({ child, profilePath }: StaffChildCardProps) {
  return <ChildAvatarCard child={child} to={profilePath} showParent />;
}
