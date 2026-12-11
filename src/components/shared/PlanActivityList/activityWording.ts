import type { PlanActivity } from '@/services/api/childPlan';

/**
 * Status and call-to-action wording for a plan activity. Client revision 2026-12-11: nothing in
 * the plan is played twice — a completed game or test is done (no retry, no practice run).
 */
export function statusLabel(activity: PlanActivity): string {
  if (!activity.isCompleted) return 'لم يكتمل بعد';
  return activity.type === 'game' ? 'مكتملة' : 'مكتمل';
}

/** An activity opens only until it is completed (client revision 2026-12-11). */
export function canPlay(activity: PlanActivity): boolean {
  return !activity.isCompleted;
}

export function playLabel(activity: PlanActivity): string {
  if (activity.type === 'game') return 'ابدأ اللعب';
  return 'ابدأ';
}

/** Staff views (no play link): what the child can still do with a completed activity. */
export function availabilityHint(_activity: PlanActivity): string | null {
  // Client revision 2026-12-11: completed games no longer replay.
  return null;
}
