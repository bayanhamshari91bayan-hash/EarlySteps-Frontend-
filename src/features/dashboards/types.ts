import type { LucideIcon } from 'lucide-react';

import type { StatCardTone } from '@/components/shared/StatCard';

export interface DashboardStat {
  /** Server field name (stable React key). */
  key: string;
  label: string;
  value: number;
  /** Shown after the number, e.g. «%» for a percentage. */
  unit?: string | undefined;
  icon: LucideIcon;
  tone: StatCardTone;
}
