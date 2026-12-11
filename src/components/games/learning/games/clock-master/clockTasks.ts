import type { Difficulty } from '@/components/games/real/types';
import { pick } from '@/components/games/learning/kit/random';

export interface ClockTask {
  hour: number;
  minute: number;
  activity: string;
  words: string;
}

const MEDIUM: readonly ClockTask[] = [
  { hour: 7, minute: 0, activity: 'أستيقظ من النوم', words: 'السابعة تمامًا' },
  { hour: 8, minute: 0, activity: 'يبدأ اليوم الدراسي', words: 'الثامنة تمامًا' },
  { hour: 1, minute: 30, activity: 'نتناول الغداء', words: 'الواحدة والنصف' },
  { hour: 4, minute: 30, activity: 'أحلّ واجبي', words: 'الرابعة والنصف' },
  { hour: 6, minute: 0, activity: 'ألعب في الحديقة', words: 'السادسة تمامًا' },
  { hour: 9, minute: 0, activity: 'أنام', words: 'التاسعة تمامًا' },
  { hour: 10, minute: 30, activity: 'استراحة الفطور في المدرسة', words: 'العاشرة والنصف' },
];

const HARD: readonly ClockTask[] = [
  { hour: 6, minute: 45, activity: 'أغسل وجهي وأرتّب سريري', words: 'السابعة إلا ربعًا' },
  { hour: 12, minute: 15, activity: 'حصة الرسم', words: 'الثانية عشرة والربع' },
  { hour: 3, minute: 20, activity: 'أزور جدتي', words: 'الثالثة والثلث' },
  { hour: 9, minute: 5, activity: 'تبدأ الحصة الثانية', words: 'التاسعة وخمس دقائق' },
  { hour: 5, minute: 50, activity: 'أقرأ قصة', words: 'السادسة إلا عشر دقائق' },
  { hour: 2, minute: 40, activity: 'أذهب إلى النادي', words: 'الثالثة إلا ثلثًا' },
  { hour: 8, minute: 25, activity: 'أتناول العشاء', words: 'الثامنة وخمس وعشرون دقيقة' },
];

export const MINUTE_STEP: Record<Difficulty, number> = { easy: 30, medium: 30, hard: 5 };

export function clockTasks(level: Difficulty, random: () => number): ClockTask[] {
  return pick(level === 'hard' ? HARD : MEDIUM, 4, random);
}

/** Clock-wise angle in degrees (0 = 12 o'clock) of a point around a centre. */
export function angleFrom(dx: number, dy: number): number {
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return (deg + 360) % 360;
}

export function snapMinute(angle: number, step: number): number {
  const minute = Math.round(angle / 6 / step) * step;
  return minute % 60;
}

/** The hour hand moves with the minutes: remove that offset before snapping to the hour. */
export function snapHour(angle: number, minute: number): number {
  const base = (angle - minute * 0.5 + 360) % 360;
  const hour = Math.round(base / 30) % 12;
  return hour === 0 ? 12 : hour;
}

export function digital(hour: number, minute: number): string {
  return `${String(hour)}:${String(minute).padStart(2, '0')}`;
}
