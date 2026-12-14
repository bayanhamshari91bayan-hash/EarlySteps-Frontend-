import type { ReadyTest } from '@/components/games';

import {
  isReadyAnswerCorrect,
  readyAnswerRow,
  readyTestQuestions,
  resolveAssessmentGame,
  scoreFromSummary,
  summaryRows,
} from './assessmentGames';

describe('scoreFromSummary (a learning game’s end figures → 0–100)', () => {
  it('uses «a من b» as correct out of total', () => {
    expect(
      scoreFromSummary([
        { label: 'مسائل محلولة', value: '3 من 4' },
        { label: 'إجابات غير صحيحة', value: '2' },
      ]),
    ).toEqual({ score: 75, correctCount: 3, totalCount: 4 });
  });

  it('lowers a fully done round by its wrong attempts', () => {
    expect(
      scoreFromSummary([
        { label: 'أنماط صحيحة', value: '4 من 4' },
        { label: 'محاولات غير صحيحة', value: '1' },
      ]).score,
    ).toBe(80);
  });

  it('averages percentages when there is no count', () => {
    expect(
      scoreFromSummary([
        { label: 'تغطية التلوين', value: '90٪' },
        { label: 'دقة تتبّع المسار', value: '70٪' },
      ]),
    ).toEqual({ score: 80, correctCount: null, totalCount: null });
  });

  it('weighs done items against mistakes, or gives 100 for a finished round', () => {
    expect(
      scoreFromSummary([
        { label: 'موازين متّزنة', value: '3' },
        { label: 'أخطاء', value: '1' },
      ]).score,
    ).toBe(75);
    expect(scoreFromSummary([]).score).toBe(100);
  });
});

/**
 * The app ships no ready tests since 2026-12-12 (tests come from the server); the runner's grading
 * is still checked on a neutral fixture so a ready test added later is graded like the backend.
 */
const test: ReadyTest = {
  slug: 'fixture-test',
  domain: 'letters',
  title: 'اختبار تجريبي',
  description: '',
  questions: [
    {
      text: 'سؤال 1',
      type: 'SingleChoice',
      options: [
        { text: 'خيار 1', isCorrect: false, correctOrder: null },
        { text: 'خيار 2', isCorrect: true, correctOrder: null },
        { text: 'خيار 3', isCorrect: false, correctOrder: null },
      ],
    },
    {
      text: 'سؤال 2',
      type: 'MultiSelect',
      options: [
        { text: 'خيار 1', isCorrect: true, correctOrder: null },
        { text: 'خيار 2', isCorrect: false, correctOrder: null },
        { text: 'خيار 3', isCorrect: true, correctOrder: null },
        { text: 'خيار 4', isCorrect: false, correctOrder: null },
      ],
    },
    {
      text: 'سؤال 3',
      type: 'Sequence',
      options: [
        { text: 'ثالث', isCorrect: false, correctOrder: 3 },
        { text: 'أول', isCorrect: false, correctOrder: 1 },
        { text: 'ثانٍ', isCorrect: false, correctOrder: 2 },
      ],
    },
  ],
};

describe('ready tests in the assessment', () => {
  const item = { categoryId: 'cat-1', categoryName: 'الحروف', slug: test.slug };
  const [single, multi, sequence] = readyTestQuestions(test, item);
  if (!single || !multi || !sequence) throw new Error('questions missing');
  const ids = (question: typeof single, ...indexes: number[]) =>
    indexes.map((index) => question.options[index]?.id ?? '');

  it('resolves slugs to a learning game, or nothing', () => {
    // The removed ready tests (2026-12-12) resolve to nothing and are skipped.
    expect(resolveAssessmentGame('letters-test-1')).toBeNull();
    expect(resolveAssessmentGame('math-balance')?.kind).toBe('game');
    expect(resolveAssessmentGame('no-such-game')).toBeNull();
  });

  it('grades every question type with the backend rules', () => {
    const [right] = ids(single, 1);
    const [wrong] = ids(single, 0);
    expect(
      isReadyAnswerCorrect(test, { questionId: single.id, selectedOptionId: right ?? '' }),
    ).toBe(true);
    expect(
      isReadyAnswerCorrect(test, { questionId: single.id, selectedOptionId: wrong ?? '' }),
    ).toBe(false);
    expect(
      isReadyAnswerCorrect(test, { questionId: multi.id, selectedOptionIds: ids(multi, 2, 0) }),
    ).toBe(true);
    expect(
      isReadyAnswerCorrect(test, { questionId: multi.id, selectedOptionIds: ids(multi, 0) }),
    ).toBe(false);
    // Shown as «ثالث أول ثانٍ»; the right order is أول (1) → ثانٍ (2) → ثالث (0).
    expect(
      isReadyAnswerCorrect(test, {
        questionId: sequence.id,
        orderedOptionIds: ids(sequence, 1, 2, 0),
      }),
    ).toBe(true);
    expect(
      isReadyAnswerCorrect(test, {
        questionId: sequence.id,
        orderedOptionIds: ids(sequence, 0, 1, 2),
      }),
    ).toBe(false);
  });

  it("saves the child's answer per question: choice, correct answer and verdict (2026-12-11)", () => {
    const wrong = readyAnswerRow(test, {
      questionId: single.id,
      selectedOptionId: ids(single, 0)[0] ?? '',
    });
    expect(wrong).toMatchObject({ prompt: single.text, isCorrect: false });
    expect(wrong?.childAnswer).toBe(single.options[0]?.text);
    expect(wrong?.correctAnswer).toBe(single.options[1]?.text);
    const order = readyAnswerRow(test, {
      questionId: sequence.id,
      orderedOptionIds: ids(sequence, 1, 2, 0),
    });
    expect(order).toMatchObject({ isCorrect: true, childAnswer: order?.correctAnswer });
    expect(readyAnswerRow(test, { questionId: 'other', selectedOptionId: 'x' })).toBeNull();
    expect(summaryRows([{ label: 'دقة التتبّع', value: '80٪' }])).toEqual([
      { prompt: 'دقة التتبّع', childAnswer: '80٪', correctAnswer: null, isCorrect: null },
    ]);
  });
});
