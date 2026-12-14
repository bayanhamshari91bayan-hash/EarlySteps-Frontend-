import type { Difficulty, NumberStarsLevel, RobotChargeLevel, SticksAdditionLevel } from '../types';

/** Arabic number words 0–20, as a child hears them («ثلاثة عشر»). */
export const NUMBER_WORDS: readonly string[] = [
  'صفر',
  'واحد',
  'اثنان',
  'ثلاثة',
  'أربعة',
  'خمسة',
  'ستة',
  'سبعة',
  'ثمانية',
  'تسعة',
  'عشرة',
  'أحد عشر',
  'اثنا عشر',
  'ثلاثة عشر',
  'أربعة عشر',
  'خمسة عشر',
  'ستة عشر',
  'سبعة عشر',
  'ثمانية عشر',
  'تسعة عشر',
  'عشرون',
];

export function numberWord(value: number): string {
  return NUMBER_WORDS[value] ?? value.toString();
}

/** Early Step educational content for «نجوم الأرقام»: easy 1–5, medium 1–10, hard 11–20. */
export const NUMBER_STARS_LEVELS: Readonly<Record<Difficulty, NumberStarsLevel>> = {
  easy: {
    rounds: [
      { target: 3, others: [1, 5, 2] },
      { target: 5, others: [4, 2, 3] },
      { target: 1, others: [3, 4, 2] },
    ],
  },
  medium: {
    rounds: [
      { target: 7, others: [1, 4, 9, 6] },
      { target: 4, others: [8, 2, 5, 10] },
      { target: 9, others: [6, 3, 7, 1] },
      { target: 10, others: [5, 8, 2, 6] },
    ],
  },
  hard: {
    rounds: [
      { target: 13, others: [15, 14, 16, 12, 18, 20, 17] },
      { target: 18, others: [11, 19, 12, 16, 13, 17, 15] },
      { target: 11, others: [17, 12, 20, 14, 19, 16, 13] },
      { target: 16, others: [19, 13, 11, 15, 12, 18, 14] },
      { target: 20, others: [12, 17, 14, 18, 11, 19, 15] },
    ],
  },
};

/** «عيدان الجمع»: easy sums to 5, medium to 10, hard to 15. */
export const STICKS_ADDITION_LEVELS: Readonly<Record<Difficulty, SticksAdditionLevel>> = {
  easy: {
    problems: [
      { a: 1, b: 2 },
      { a: 2, b: 2 },
      { a: 3, b: 2 },
    ],
    sticks: 8,
  },
  medium: {
    problems: [
      { a: 3, b: 4 },
      { a: 5, b: 2 },
      { a: 6, b: 3 },
      { a: 4, b: 6 },
    ],
    sticks: 12,
  },
  hard: {
    problems: [
      { a: 7, b: 5 },
      { a: 8, b: 6 },
      { a: 9, b: 4 },
      { a: 6, b: 9 },
    ],
    sticks: 18,
  },
};

/** «شحن الروبوت»: easy within 5, medium within 10, hard within 20. */
export const ROBOT_CHARGE_LEVELS: Readonly<Record<Difficulty, RobotChargeLevel>> = {
  easy: {
    problems: [
      { a: 3, b: 1 },
      { a: 4, b: 2 },
      { a: 5, b: 1 },
      { a: 5, b: 3 },
    ],
    choices: 3,
  },
  medium: {
    problems: [
      { a: 7, b: 2 },
      { a: 9, b: 4 },
      { a: 8, b: 5 },
      { a: 10, b: 3 },
      { a: 6, b: 6 },
      { a: 10, b: 7 },
    ],
    choices: 3,
  },
  hard: {
    problems: [
      { a: 16, b: 8 },
      { a: 13, b: 5 },
      { a: 20, b: 9 },
      { a: 15, b: 7 },
      { a: 18, b: 11 },
      { a: 12, b: 4 },
      { a: 17, b: 9 },
      { a: 14, b: 6 },
    ],
    choices: 4,
  },
};
