import { http, HttpResponse } from 'msw';

import { apiUrl } from '@/mocks/http';
import { server } from '@/mocks/server';
import { signInAs } from '@/test/session';

import {
  assessmentResultSchema,
  fetchAssessmentResult,
  mapAssessmentResult,
} from './assessmentResult';

const CHILD = 'c0000000-0000-4000-8000-000000000001';

describe('fetchAssessmentResult (not completed vs. real errors)', () => {
  beforeEach(() => {
    signInAs('Specialist');
  });

  it('maps the live "not completed" 404 to null', async () => {
    server.use(
      http.get(
        apiUrl(`initial-assessment/${CHILD}/result`),
        () => new HttpResponse('No completed assessment found for this child.', { status: 404 }),
      ),
    );
    expect(await fetchAssessmentResult(CHILD)).toBeNull();
  });

  it('keeps any other 404 as an error (never shown as "not completed")', async () => {
    server.use(
      http.get(apiUrl(`initial-assessment/${CHILD}/result`), () =>
        HttpResponse.json({ message: 'Not Found' }, { status: 404 }),
      ),
    );
    await expect(fetchAssessmentResult(CHILD)).rejects.toMatchObject({ status: 404 });
  });
});

describe('mapAssessmentResult (ready games and tests, backend change 2026-12-09)', () => {
  it('reads each category’s games, and an older result without them as none', () => {
    const result = mapAssessmentResult(
      assessmentResultSchema.parse({
        overallScore: 70,
        categories: [
          {
            categoryName: 'الحروف',
            percentage: 70,
            totalQuestions: 0,
            correctAnswers: 0,
            questions: [],
            games: [{ gameSlug: 'letters-test-1', score: 66.67, correctCount: 2, totalCount: 3 }],
          },
          { categoryName: 'الحساب', percentage: 50 },
        ],
      }),
    );
    expect(result.categories[0]?.games).toEqual([
      {
        slug: 'letters-test-1',
        score: 66.67,
        correctCount: 2,
        totalCount: 3,
        durationSeconds: null,
        answers: [],
      },
    ]);
    expect(result.categories[1]?.games).toEqual([]);
  });

  it("reads the child's answers of a game (backend change 2026-12-11)", () => {
    const result = mapAssessmentResult(
      assessmentResultSchema.parse({
        overallScore: 50,
        categories: [
          {
            categoryName: 'الحروف',
            percentage: 50,
            games: [
              {
                gameSlug: 'letters-test-1',
                score: 50,
                answers: [
                  { prompt: 'اختر «ب»', childAnswer: 'ت', correctAnswer: 'ب', isCorrect: false },
                  { prompt: '  ', childAnswer: 'x' },
                ],
              },
            ],
          },
        ],
      }),
    );
    expect(result.categories[0]?.games[0]?.answers).toEqual([
      { prompt: 'اختر «ب»', childAnswer: 'ت', correctAnswer: 'ب', isCorrect: false },
    ]);
  });
});
