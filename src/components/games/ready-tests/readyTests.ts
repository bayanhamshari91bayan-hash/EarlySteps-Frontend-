import type { ChoiceQuestionType } from '@/components/players';

import type { LearningDomain } from '../learning';

/**
 * Ready tests written in the code (client revision 2026-12-09), like the ready games: two per
 * game group, each with one question of every type. They live in the code, not as server
 * activities; the initial assessment stores a chosen one by its slug (`initial-assessment/games`)
 * and the child's assessment plays it from here, graded with these answers.
 * The rules follow the backend validation: SingleChoice = exactly one correct of ≥ 2 options;
 * MultiSelect = ≥ 2 correct; Sequence = every option has a `correctOrder` 1…n without gaps.
 */
export interface ReadyOption {
  text: string;
  isCorrect: boolean;
  /** Sequence only: the option's place in the right order (1 = first). */
  correctOrder: number | null;
}

export interface ReadyQuestion {
  text: string;
  type: ChoiceQuestionType;
  options: readonly ReadyOption[];
}

export interface ReadyTest {
  slug: string;
  domain: LearningDomain;
  title: string;
  description: string;
  questions: readonly ReadyQuestion[];
}

const option = (text: string, isCorrect = false, correctOrder: number | null = null) => ({
  text,
  isCorrect,
  correctOrder,
});

function single(text: string, options: readonly string[], correct: number): ReadyQuestion {
  return {
    text,
    type: 'SingleChoice',
    options: options.map((item, index) => option(item, index === correct)),
  };
}

function multi(
  text: string,
  options: readonly string[],
  correct: readonly number[],
): ReadyQuestion {
  return {
    text,
    type: 'MultiSelect',
    options: options.map((item, index) => option(item, correct.includes(index))),
  };
}

/** `inOrder` is the right order; `shown` is the order the options appear in. */
function sequence(
  text: string,
  inOrder: readonly string[],
  shown: readonly string[],
): ReadyQuestion {
  return {
    text,
    type: 'Sequence',
    options: shown.map((item) => option(item, false, inOrder.indexOf(item) + 1)),
  };
}

export const READY_TESTS: readonly ReadyTest[] = [
  {
    slug: 'letters-test-1',
    domain: 'letters',
    title: 'اختبار الحروف 1',
    description: 'التعرف على الحروف وأصواتها',
    questions: [
      single('أي حرف تبدأ به كلمة «باب»؟', ['ت', 'ب', 'ن'], 1),
      multi('اختر الكلمات التي تبدأ بحرف الميم', ['موز', 'قلم', 'مفتاح', 'شمس'], [0, 2]),
      sequence('رتّب الحروف لتكوين كلمة «قلم»', ['ق', 'ل', 'م'], ['م', 'ق', 'ل']),
    ],
  },
  {
    slug: 'letters-test-2',
    domain: 'letters',
    title: 'اختبار الحروف 2',
    description: 'أشكال الحروف والترتيب الهجائي',
    questions: [
      single('أي حرف عليه نقطة واحدة من فوق؟', ['ن', 'ت', 'ث'], 0),
      multi('اختر الحروف التي فيها نقاط', ['ج', 'ح', 'خ', 'د'], [0, 2]),
      sequence('رتّب الحروف حسب الترتيب الهجائي', ['أ', 'ب', 'ت', 'ث'], ['ت', 'أ', 'ث', 'ب']),
    ],
  },
  {
    slug: 'reading-test-1',
    domain: 'reading',
    title: 'اختبار القراءة 1',
    description: 'فهم الكلمات ومعانيها',
    questions: [
      single('ما عكس كلمة «كبير»؟', ['طويل', 'صغير', 'سريع'], 1),
      multi('اختر أسماء الحيوانات', ['قطة', 'كرسي', 'أسد', 'تفاحة'], [0, 2]),
      sequence(
        'رتّب الكلمات لتكوين جملة صحيحة',
        ['أنا', 'أحب', 'المدرسة'],
        ['المدرسة', 'أنا', 'أحب'],
      ),
    ],
  },
  {
    slug: 'reading-test-2',
    domain: 'reading',
    title: 'اختبار القراءة 2',
    description: 'الجمل وترتيب الأحداث',
    questions: [
      single('أين نذهب لنقرأ الكتب ونستعيرها؟', ['المكتبة', 'الملعب', 'المطبخ'], 0),
      multi('اختر الكلمات التي تدل على ألوان', ['أحمر', 'سيارة', 'أزرق', 'باب'], [0, 2]),
      sequence(
        'رتّب أحداث الصباح',
        ['أستيقظ من النوم', 'أغسل وجهي', 'أتناول الفطور', 'أذهب إلى المدرسة'],
        ['أتناول الفطور', 'أذهب إلى المدرسة', 'أستيقظ من النوم', 'أغسل وجهي'],
      ),
    ],
  },
  {
    slug: 'math-test-1',
    domain: 'math',
    title: 'اختبار الرياضيات 1',
    description: 'العدّ والجمع',
    questions: [
      single('كم يساوي 2 + 3؟', ['4', '5', '6'], 1),
      multi('اختر الأعداد الأكبر من 5', ['3', '7', '9', '2'], [1, 2]),
      sequence('رتّب الأعداد من الأصغر إلى الأكبر', ['1', '4', '6', '9'], ['6', '1', '9', '4']),
    ],
  },
  {
    slug: 'math-test-2',
    domain: 'math',
    title: 'اختبار الرياضيات 2',
    description: 'الطرح والأعداد الزوجية',
    questions: [
      single('كم يساوي 7 − 2؟', ['5', '4', '9'], 0),
      multi('اختر الأعداد الزوجية', ['2', '3', '8', '5'], [0, 2]),
      sequence('رتّب الأعداد من الأكبر إلى الأصغر', ['10', '7', '5', '2'], ['5', '10', '2', '7']),
    ],
  },
  {
    slug: 'thinking-test-1',
    domain: 'thinking',
    title: 'اختبار التفكير 1',
    description: 'التصنيف والملاحظة',
    questions: [
      single(
        'أي واحد لا ينتمي للمجموعة: تفاحة، موز، سيارة، برتقال؟',
        ['تفاحة', 'سيارة', 'برتقال'],
        1,
      ),
      multi('اختر الأشياء التي نلبسها', ['قميص', 'ملعقة', 'حذاء', 'كتاب'], [0, 2]),
      sequence(
        'رتّب مراحل نمو النبتة',
        ['بذرة', 'برعم صغير', 'نبتة', 'شجرة'],
        ['نبتة', 'بذرة', 'شجرة', 'برعم صغير'],
      ),
    ],
  },
  {
    slug: 'thinking-test-2',
    domain: 'thinking',
    title: 'اختبار التفكير 2',
    description: 'الأنماط والتسلسل',
    questions: [
      single('ما الذي يأتي بعد: أحمر، أزرق، أحمر، أزرق، …؟', ['أحمر', 'أزرق', 'أخضر'], 0),
      multi('اختر الأشياء التي تطير', ['عصفور', 'سمكة', 'طائرة', 'قطة'], [0, 2]),
      sequence(
        'رتّب أوقات اليوم',
        ['الصباح', 'الظهر', 'المساء', 'الليل'],
        ['المساء', 'الصباح', 'الليل', 'الظهر'],
      ),
    ],
  },
];

/** The ready tests of one game group (none for a category that is not a game group). */
export function readyTestsFor(domain: LearningDomain | null): readonly ReadyTest[] {
  return domain ? READY_TESTS.filter((test) => test.domain === domain) : [];
}

/** The ready test with this slug, if any. */
export function readyTestFor(slug: string): ReadyTest | null {
  return READY_TESTS.find((test) => test.slug === slug) ?? null;
}
