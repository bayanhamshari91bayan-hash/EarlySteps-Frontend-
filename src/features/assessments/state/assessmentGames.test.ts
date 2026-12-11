import { readyTestFor } from '@/components/games';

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

describe('ready tests in the assessment', () => {
  const test = readyTestFor('letters-test-1');
  if (!test) throw new Error('ready test missing');
  const item = { categoryId: 'cat-1', categoryName: 'الحروف', slug: test.slug };
  const [single, multi, sequence] = readyTestQuestions(test, item);
  if (!single || !multi || !sequence) throw new Error('questions missing');
  const ids = (question: typeof single, ...indexes: number[]) =>
    indexes.map((index) => question.options[index]?.id ?? '');

  it('resolves slugs to a ready test, a learning game, or nothing', () => {
    expect(resolveAssessmentGame('letters-test-1')?.kind).toBe('test');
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
    // Shown as «م ق ل»; «قلم» is ق (1) → ل (2) → م (0).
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
