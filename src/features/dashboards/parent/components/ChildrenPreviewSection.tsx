import { ArrowLeft, Users } from 'lucide-react';
import { Link } from 'react-router';

import { ChildAvatarCard } from '@/components/shared/ChildAvatarCard';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { getButtonClassName } from '@/components/ui/Button';
import { buildParentChildProfilePath, ROUTE_PATHS } from '@/constants/routes';
import type { ChildSummary } from '@/services/api/childrenLists';

import styles from './ChildrenPreviewSection.module.css';

const HEADING_ID = 'parent-children-title';

export interface ChildrenPreviewSectionProps {
  children: readonly ChildSummary[];
}

export function ChildrenPreviewSection({ children }: ChildrenPreviewSectionProps) {
  return (
    <section className={styles.section} aria-labelledby={HEADING_ID}>
      <SectionHeader
        id={HEADING_ID}
        title="أطفالي"
        icon={Users}
        action={
          <Link
            to={ROUTE_PATHS.parentChildren}
            className={getButtonClassName({ variant: 'ghost', size: 'sm' })}
          >
            عرض الكل
            <ArrowLeft aria-hidden="true" />
          </Link>
        }
      />
      <ul className={styles.grid}>
        {children.map((child) => (
          <li key={child.id}>
            <ChildAvatarCard child={child} to={buildParentChildProfilePath(child.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
