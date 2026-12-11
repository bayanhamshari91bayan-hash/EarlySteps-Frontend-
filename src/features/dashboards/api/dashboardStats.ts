import {
  Activity,
  BarChart3,
  BriefcaseMedical,
  CircleCheckBig,
  CircleDashed,
  FileText,
  FolderTree,
  GraduationCap,
  Hourglass,
  NotebookPen,
  Target,
  TrendingUp,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';

import type { StatCardTone } from '@/components/shared/StatCard';

import type { DashboardStat } from '../types';

interface StatDisplay {
  label: string;
  icon: LucideIcon;
  tone: StatCardTone;
  unit?: string;
}

/**
 * Known dashboard fields → display. VERIFIED LIVE (2026-10-06):
 * - Admin: `إجمالي المستخدمين`, `إجمالي التقارير`, `إجمالي الانشطة`, `إجمالي الفئات`, `عدد الأطفال`
 * - Specialist: `عددالأطفال الكلي`, `عددالتقارير` (sic, no space); 2026-12-10 adds
 *   `childrenActivePlan`, `childrenCompletedPlan` (BACKEND_REQUESTS §19)
 * - SuperAdmin: `totalUsers`, `totalReports`, `totalActivities` (+ `usersByRole[]`, read by `useUsersByRole`)
 * - Teacher: `إجمالي الاطفال`, `إجمالي الملاحظات` (backend source); 2026-12-10 adds
 *   `childrenWithoutPlan`, `childrenActivePlan`, `childrenCompletedPlan` and `averagePlanProgress` (BACKEND_REQUESTS §21).
 * Other English keys stay as a fallback.
 */
const KNOWN_STATS: Readonly<Record<string, StatDisplay>> = {
  'إجمالي المستخدمين': { label: 'إجمالي المستخدمين', icon: UserRound, tone: 'primary' },
  'عدد الأطفال': { label: 'عدد الأطفال', icon: Users, tone: 'success' },
  'إجمالي التقارير': { label: 'إجمالي التقارير', icon: FileText, tone: 'violet' },
  'إجمالي الانشطة': { label: 'إجمالي الأنشطة', icon: Activity, tone: 'warning' },
  'إجمالي الفئات': { label: 'إجمالي الفئات', icon: FolderTree, tone: 'primary' },
  'عددالأطفال الكلي': { label: 'المُسنَدون من الإدارة', icon: Users, tone: 'success' },
  عددالتقارير: { label: 'التقارير', icon: FileText, tone: 'violet' },
  totalUsers: { label: 'إجمالي المستخدمين', icon: UserRound, tone: 'primary' },
  totalParents: { label: 'أولياء الأمور', icon: UserRound, tone: 'success' },
  totalTeachers: { label: 'المعلمون', icon: GraduationCap, tone: 'violet' },
  totalSpecialists: { label: 'الأخصائيون', icon: BriefcaseMedical, tone: 'warning' },
  totalChildren: { label: 'عدد الأطفال', icon: Users, tone: 'success' },
  childrenCount: { label: 'عدد الأطفال', icon: Users, tone: 'success' },
  assignedChildren: { label: 'الأطفال المُسنَدون', icon: Users, tone: 'success' },
  totalReports: { label: 'التقارير', icon: FileText, tone: 'violet' },
  reportsCount: { label: 'التقارير', icon: FileText, tone: 'violet' },
  totalActivities: { label: 'الأنشطة', icon: Activity, tone: 'warning' },
  totalNotes: { label: 'الملاحظات', icon: NotebookPen, tone: 'primary' },
  activeTrainingPlans: { label: 'خطط تدريبية نشطة', icon: Target, tone: 'violet' },
  // Specialist plan status (backend 2026-12-10): every assigned child is in exactly one.
  childrenWithoutPlan: { label: 'بلا خطة تدريبية', icon: CircleDashed, tone: 'danger' },
  childrenActivePlan: { label: 'الخطة قيد التنفيذ', icon: Hourglass, tone: 'warning' },
  childrenCompletedPlan: { label: 'أنهوا الخطة', icon: CircleCheckBig, tone: 'success' },
  // Teacher (backend 2026-12-10).
  'إجمالي الاطفال': { label: 'أطفالي', icon: Users, tone: 'success' },
  'إجمالي الملاحظات': { label: 'الملاحظات', icon: NotebookPen, tone: 'primary' },
  averagePlanProgress: {
    label: 'متوسط إنجاز الخطط',
    icon: TrendingUp,
    tone: 'primary',
    unit: '%',
  },
};

/** Report counts — hidden on the Teacher and Specialist dashboards (client revision 2026-10). */
const REPORT_STAT_KEYS: ReadonlySet<string> = new Set([
  'إجمالي التقارير',
  'عددالتقارير',
  'totalReports',
  'reportsCount',
]);

export function withoutReportStats(stats: readonly DashboardStat[] | undefined) {
  return stats?.filter((stat) => !REPORT_STAT_KEYS.has(stat.key));
}

const FALLBACK_TONES: readonly StatCardTone[] = ['primary', 'success', 'violet', 'warning'];

/**
 * Turns a dashboard response into stat cards — **only numeric fields the server sent**.
 * Known keys get Arabic labels and icons; any other numeric field is shown with the server's own
 * key as its label (never renamed or guessed). Non-numeric/nested fields are ignored.
 */
export function toDashboardStats(data: unknown): DashboardStat[] {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return [];
  const stats: DashboardStat[] = [];
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    const known = KNOWN_STATS[key];
    stats.push({
      key,
      label: known?.label ?? key,
      value,
      icon: known?.icon ?? BarChart3,
      tone: known?.tone ?? FALLBACK_TONES[stats.length % FALLBACK_TONES.length] ?? 'primary',
      unit: known?.unit,
    });
  }
  return stats;
}
