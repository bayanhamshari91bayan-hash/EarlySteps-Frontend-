import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import type { ChildSummary } from '@/services/api/childrenLists';

/** «+ تعيين أخصائي» for one child — used on the parent's page. */
export function AssignSpecialistButton({
  child,
  onClick,
}: {
  child: ChildSummary;
  onClick: () => void;
}) {
  return (
    <Button
      variant="soft"
      size="sm"
      iconStart={<Plus aria-hidden="true" />}
      aria-label={`تعيين أخصائي لـ ${child.fullName}`}
      onClick={onClick}
    >
      تعيين أخصائي
    </Button>
  );
}
