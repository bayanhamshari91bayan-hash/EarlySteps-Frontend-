import { http, HttpResponse, type HttpHandler } from 'msw';

import { mockId, registerMockTable } from '../db';
import {
  gameKey,
  isMockAnswerCorrect,
  MOCK_ACTIVITY_QUESTIONS,
  MOCK_ASSESSMENT_QUESTIONS,
  mockAssessmentSessions,
  type MockAssessmentSession,
  type MockGameAnswer,
  type MockQuestion,
} from '../fixtures/assessmentQuestions';
import { findMockChild } from '../fixtures/children';
import { mockAssessmentGames, mockCategories } from '../fixtures/content';
import { mockPlanActivities } from '../fixtures/planActivities';
import {
  apiUrl,
  badRequest,
  currentUser,
  forbidden,
  notFound,
  requireRole,
  unauthorized,
} from '../http';

/*
 * Initial assessment, live shapes (verified 2026-10-14). Apidog documents some failures as HTTP 200
 * with `{ message }`; those are kept for start/answer/complete.
 */
const NOT_AVAILABLE = 'الطفل غير موجود أو لا يوجد تقييم أولي متاح.';
const ALREADY_COMPLETED = 'لا يوجد تقييم أولي متاح حالياً.';
const CANNOT_ANSWER = 'لا يمكن إرسال الإجابة.';
const CANNOT_COMPLETE = 'لا يمكن إنهاء التقييم. تأكد من الإجابة على جميع الأسئلة.';

interface MockAnswerBody {
  questionId?: string;
  selectedOptionId?: string | null;
  selectedOptionIds?: string[] | null;
  orderedOptionIds?: string[] | null;
}

/** The option ids of an answer, in the child's order (one field per question type). */
function chosenIds(answer: MockAnswerBody): string[] {
  return (
    answer.orderedOptionIds ??
    answer.selectedOptionIds ??
    (answer.selectedOptionId ? [answer.selectedOptionId] : [])
  );
}

function hideAnswers(question: MockQuestion) {
  return {
    ...question,
    options: question.options.map(({ id, optionText, optionImageUrl }) => ({
      id,
      optionText,
      optionImageUrl,
    })),
  };
}

export const assessmentsHandlers: HttpHandler[] = [
  http.post(apiUrl('initial-assessment/:childId/start'), ({ request, params }) => {
    const user = requireRole(request, ['Parent']);
    if (user instanceof Response) return user;
    const child = findMockChild(String(params.childId));
    if (child?.parentId !== user.id) return HttpResponse.json({ message: NOT_AVAILABLE });
    // Live: the assessment is one-time — after completion `start` answers 404 with this text.
    const isCompleted = [...mockAssessmentSessions.values()].some(
      (item) => item.childId === child.id && item.completed,
    );
    if (isCompleted) return notFound(ALREADY_COMPLETED);
    const assessmentId = mockId();
    // The categories in the assessment (admin membership), with their questions.
    const sections = mockCategories
      .filter((category) => category.isInInitialAssessment && !category.isDeleted)
      .map((category) => ({
        id: category.id,
        name: category.name,
        questions: MOCK_ASSESSMENT_QUESTIONS[category.id] ?? [],
        games: mockAssessmentGames
          .filter((game) => game.categoryId === category.id)
          .map((game) => game.slug),
      }));
    mockAssessmentSessions.set(assessmentId, {
      id: assessmentId,
      childId: child.id,
      sections,
      questions: sections.flatMap((section) => section.questions),
      answers: new Map(),
      gameResults: new Map(),
      completed: false,
    });
    // Live shape (verified 2026-10-14): `categories: [{ id, name, order, questions }]`.
    return HttpResponse.json({
      assessmentId,
      categories: sections.map((section, index) => ({
        id: section.id,
        name: section.name,
        order: index + 1,
        questions: section.questions.map(hideAnswers),
        games: section.games.map((slug, order) => ({
          categoryId: section.id,
          gameSlug: slug,
          order: order + 1,
        })),
      })),
    });
  }),

  http.post(apiUrl('initial-assessment/:assessmentId/answer'), async ({ request, params }) => {
    const user = requireRole(request, ['Parent']);
    if (user instanceof Response) return user;
    const session = mockAssessmentSessions.get(String(params.assessmentId));
    const body = (await request.json()) as MockAnswerBody;
    const question = session?.questions.find((item) => item.id === body.questionId);
    const ids = chosenIds(body);
    const optionsExist =
      ids.length > 0 && ids.every((id) => question?.options.some((option) => option.id === id));
    if (!session || session.completed || !question || !optionsExist) {
      return HttpResponse.json({ message: CANNOT_ANSWER });
    }
    if (session.answers.has(question.id)) {
      return badRequest('This question has already been answered.');
    }
    const isCorrect = isMockAnswerCorrect(question, ids);
    session.answers.set(question.id, { optionIds: ids, isCorrect });
    // Live shape (verified 2026-10-14).
    return HttpResponse.json({ questionId: question.id, isCorrect });
  }),

  // Backend change 2026-12-09: the result of one ready game / test of the assessment.
  http.post(
    apiUrl('initial-assessment/:assessmentId/games/:slug/result'),
    async ({ request, params }) => {
      const user = requireRole(request, ['Parent']);
      if (user instanceof Response) return user;
      const session = mockAssessmentSessions.get(String(params.assessmentId));
      if (!session) return notFound(`Assessment not found: ${String(params.assessmentId)}`);
      const body = (await request.json()) as {
        categoryId?: string;
        score?: number;
        correctCount?: number | null;
        totalCount?: number | null;
        durationSeconds?: number | null;
        answers?: MockGameAnswer[] | null;
      };
      const slug = String(params.slug);
      const section = session.sections.find((item) => item.id === body.categoryId);
      if (!section?.games.includes(slug)) {
        return badRequest('Game does not belong to this assessment.');
      }
      const score = body.score ?? -1;
      if (score < 0 || score > 100) return badRequest('Score must be between 0 and 100.');
      const key = gameKey(section.id, slug);
      if (session.gameResults.has(key)) return badRequest('This game has already been played.');
      session.gameResults.set(key, {
        score,
        correctCount: body.correctCount ?? null,
        totalCount: body.totalCount ?? null,
        durationSeconds: body.durationSeconds ?? null,
        answers: body.answers ?? [],
      });
      return HttpResponse.json({ categoryId: section.id, gameSlug: slug, score });
    },
  ),

  http.post(apiUrl('initial-assessment/:assessmentId/complete'), ({ request, params }) => {
    const user = requireRole(request, ['Parent']);
    if (user instanceof Response) return user;
    const session = mockAssessmentSessions.get(String(params.assessmentId));
    const gameCount = session?.sections.reduce((sum, item) => sum + item.games.length, 0) ?? 0;
    if (
      !session ||
      session.answers.size < session.questions.length ||
      session.gameResults.size < gameCount
    ) {
      return HttpResponse.json({ message: CANNOT_COMPLETE });
    }
    session.completed = true;
    // Live (2026-10-14): complete returns the result without counts or question details.
    return HttpResponse.json(mockResult(session, false));
  }),

  // Live (2026-10-14): staff only — Specialist and Admin (the parent does not reopen the result,
  // product decision); counts and per-question details filled; 404 plain text until completed.
  http.get(apiUrl('initial-assessment/:childId/result'), ({ request, params }) => {
    const user = requireRole(request, ['Specialist', 'Admin']);
    if (user instanceof Response) return user;
    const session = [...mockAssessmentSessions.values()].find(
      (item) => item.childId === params.childId && item.completed,
    );
    if (!session) {
      return new HttpResponse('No completed assessment found for this child.', { status: 404 });
    }
    return HttpResponse.json(mockResult(session, true));
  }),
];

const percent = (part: number, total: number) => (total === 0 ? 0 : (part * 100) / total);

function option(item: MockQuestion['options'][number]) {
  return { optionId: item.id, optionText: item.optionText, optionImageUrl: item.optionImageUrl };
}

function correctOptions(question: MockQuestion) {
  if (question.type === 'Sequence') {
    return [...question.options]
      .sort((a, b) => (a.correctOrder ?? 0) - (b.correctOrder ?? 0))
      .map(option);
  }
  return question.options.filter((item) => item.isCorrect).map(option);
}

/** Backend rule (2026-12-09): the mean of every item — a question 100 or 0, a game its score. */
function itemsScore(
  session: MockAssessmentSession,
  questions: readonly MockQuestion[],
  games: readonly { categoryId: string; slug: string }[],
): number {
  const scores = [
    ...questions.map((question) => (session.answers.get(question.id)?.isCorrect ? 100 : 0)),
    ...games.map(
      (game) => session.gameResults.get(gameKey(game.categoryId, game.slug))?.score ?? 0,
    ),
  ];
  return scores.length === 0 ? 0 : scores.reduce((sum, value) => sum + value, 0) / scores.length;
}

const sectionGames = (section: MockAssessmentSession['sections'][number]) =>
  section.games.map((slug) => ({ categoryId: section.id, slug }));

function mockResult(session: MockAssessmentSession, withDetails: boolean) {
  const verdict = (id: string) => session.answers.get(id)?.isCorrect ?? false;
  return {
    childId: session.childId,
    childName: findMockChild(session.childId)?.fullName ?? 'طفل تجريبي',
    parentId: 'u-parent',
    parentName: 'محمد أحمد',
    overallScore: itemsScore(session, session.questions, session.sections.flatMap(sectionGames)),
    categories: session.sections.map((category) => {
      const correct = category.questions.filter((question) => verdict(question.id)).length;
      return {
        categoryId: category.id,
        categoryName: category.name,
        percentage: Math.round(itemsScore(session, category.questions, sectionGames(category))),
        totalQuestions: withDetails ? category.questions.length : 0,
        correctAnswers: withDetails ? correct : 0,
        questions: withDetails
          ? category.questions.map((question) => ({
              questionId: question.id,
              questionText: question.questionText,
              questionType: question.type,
              isCorrect: verdict(question.id),
              childAnswers: (session.answers.get(question.id)?.optionIds ?? []).map((id) => {
                const chosen = question.options.find((item) => item.id === id);
                return chosen
                  ? option(chosen)
                  : { optionId: id, optionText: '', optionImageUrl: null };
              }),
              correctAnswers: correctOptions(question),
            }))
          : [],
        games: category.games.map((slug) => {
          const result = session.gameResults.get(gameKey(category.id, slug));
          return {
            gameSlug: slug,
            score: result?.score ?? 0,
            correctCount: result?.correctCount ?? null,
            totalCount: result?.totalCount ?? null,
            durationSeconds: result?.durationSeconds ?? null,
            answers: result?.answers ?? [],
          };
        }),
      };
    }),
    assessmentId: session.id,
  };
}

/**
 * `GET TrainingPlan/children/{childId}/activities/{activityId}` — registered here (owned by the
 * assessments/activities integration) because `trainingPlans.ts` does not cover it. Addressed by
 * the catalogue `activityId`; live shape (verified) with answers hidden.
 */
const notInPlan = () =>
  HttpResponse.json({ message: 'النشاط غير موجود في الخطة التدريبية.' }, { status: 404 });

export const planActivityDetailHandler = http.get(
  apiUrl('TrainingPlan/children/:childId/activities/:activityId'),
  ({ request, params }) => {
    const user = currentUser(request);
    if (!user) return unauthorized();
    const child = findMockChild(String(params.childId));
    if (!child) return notInPlan();
    if (user.role === 'Parent' && child.parentId !== user.id) return forbidden();
    const id = String(params.activityId);
    // Live: addressed by the catalogue `activityId`; shape verified 2026-10-06; missing → 404 (10-15).
    const row = mockPlanActivities.find(
      (item) => item.childId === child.id && item.activityId === id,
    );
    if (!row) return notInPlan();
    return HttpResponse.json({
      planActivityId: row.id,
      activityId: row.activityId,
      title: row.title,
      description: row.description,
      iconUrl: row.iconUrl,
      type: row.type,
      isCompleted: row.isCompleted,
      // Requested backend field (not returned live yet): the game template slug.
      ...(row.slug ? { slug: row.slug } : {}),
      questions: (MOCK_ACTIVITY_QUESTIONS[row.activityId] ?? []).map(toChildQuestion),
    });
  },
);

assessmentsHandlers.push(planActivityDetailHandler);

/** Saved plan answers (for the result endpoint), keyed by plan activity id. */
const planAnswers = new Map<string, Map<string, { optionIds: string[]; isCorrect: boolean }>>();
registerMockTable(() => {
  planAnswers.clear();
});

/**
 * `POST TrainingPlan/children/{childId}/activities/{planActivityId}/submit` — live (2026-10-14):
 * 200 `{ message }`; score/counts saved on the plan row; every question must be answered (400),
 * empty answers → 400, a second submit → 409.
 */
/** Backend 2026-12-11: a plan game's play time and rounds (`GameAnswersJson`). */
const planGameDetails = new Map<
  string,
  { durationSeconds: number | null; gameAnswers: unknown[] }
>();

assessmentsHandlers.push(
  // Backend 2026-12-11: a finished plan game is saved once (no replay).
  http.post(
    apiUrl('TrainingPlan/children/:childId/activities/:planActivityId/complete-game'),
    async ({ request, params }) => {
      const user = currentUser(request);
      if (!user) return unauthorized();
      if (user.role !== 'Parent') return forbidden();
      const child = findMockChild(String(params.childId));
      if (child?.parentId !== user.id) return forbidden();
      const row = mockPlanActivities.find(
        (item) =>
          item.childId === params.childId &&
          item.id === params.planActivityId &&
          item.type === 'ألعاب',
      );
      if (!row) return notFound('اللعبة غير موجودة في الخطة التدريبية.');
      if (row.isCompleted) {
        return HttpResponse.json({ message: 'تم إرسال نتيجة هذا النشاط مسبقًا.' }, { status: 409 });
      }
      const body = (await request.json()) as {
        score?: number | null;
        correctCount?: number | null;
        totalCount?: number | null;
        durationSeconds?: number | null;
        answers?: unknown[] | null;
      };
      planGameDetails.set(row.id, {
        durationSeconds: body.durationSeconds ?? null,
        gameAnswers: body.answers ?? [],
      });
      const total = body.totalCount ?? null;
      const correct = body.correctCount ?? null;
      if (correct !== null && total !== null && total > 0) {
        row.correctAnswers = correct;
        row.wrongAnswers = total - correct;
      }
      row.score = body.score ?? 100;
      row.isCompleted = true;
      row.completedAt = new Date().toISOString();
      return HttpResponse.json({ message: 'تم حفظ نتيجة اللعبة.' });
    },
  ),

  http.post(
    apiUrl('TrainingPlan/children/:childId/activities/:planActivityId/submit'),
    async ({ request, params }) => {
      const user = currentUser(request);
      if (!user) return unauthorized();
      if (user.role !== 'Parent') return forbidden();
      const child = findMockChild(String(params.childId));
      if (child?.parentId !== user.id) return forbidden();
      const row = mockPlanActivities.find(
        (item) => item.childId === params.childId && item.id === params.planActivityId,
      );
      if (!row) return notFound('النشاط غير موجود في الخطة التدريبية.');
      const body = (await request.json()) as { answers?: MockAnswerBody[] };
      const answers = body.answers ?? [];
      if (row.isCompleted) {
        return HttpResponse.json({ message: 'تم إرسال نتيجة هذا النشاط مسبقًا.' }, { status: 409 });
      }
      if (answers.length === 0) return badRequest('يجب إرسال إجابة واحدة على الأقل.');
      const questions = MOCK_ACTIVITY_QUESTIONS[row.activityId] ?? [];
      if (questions.some((question) => !answers.some((a) => a.questionId === question.id))) {
        return badRequest('All activity questions must be answered.');
      }
      const saved = new Map<string, { optionIds: string[]; isCorrect: boolean }>();
      for (const question of questions) {
        const answer = answers.find((item) => item.questionId === question.id) ?? {};
        const optionIds = chosenIds(answer);
        saved.set(question.id, { optionIds, isCorrect: isMockAnswerCorrect(question, optionIds) });
      }
      planAnswers.set(row.id, saved);
      const correct = [...saved.values()].filter((item) => item.isCorrect).length;
      row.correctAnswers = correct;
      row.wrongAnswers = questions.length - correct;
      row.score = Math.round(percent(correct, questions.length));
      row.isCompleted = true;
      row.completedAt = new Date().toISOString();
      return HttpResponse.json({ message: 'تم إرسال إجابات النشاط بنجاح.' });
    },
  ),
);

/**
 * `GET TrainingPlan/children/{childId}/activities/{planActivityId}/result` — live (2026-10-14):
 * Specialist only (Parent, Admin, Super Admin 403); 404 `{ message }` before the submission.
 */
assessmentsHandlers.push(
  http.get(
    apiUrl('TrainingPlan/children/:childId/activities/:planActivityId/result'),
    ({ request, params }) => {
      const user = requireRole(request, ['Specialist']);
      if (user instanceof Response) return user;
      const row = mockPlanActivities.find(
        (item) => item.childId === params.childId && item.id === params.planActivityId,
      );
      if (!row) return notFound('النشاط غير موجود في الخطة التدريبية.');
      if (!row.isCompleted) return notFound('لم يتم إرسال نتيجة هذا النشاط بعد.');
      const saved = planAnswers.get(row.id);
      const { id, childId: _childId, ...rest } = row;
      const game = planGameDetails.get(row.id);
      return HttpResponse.json({
        trainingPlanActivityId: id,
        ...rest,
        durationSeconds: game?.durationSeconds ?? null,
        gameAnswers: game?.gameAnswers ?? [],
        // Seeded completed rows have no saved answers: counts only.
        questions: (saved ? (MOCK_ACTIVITY_QUESTIONS[row.activityId] ?? []) : []).map(
          (question) => {
            const answer = saved?.get(question.id);
            return {
              questionId: question.id,
              questionText: question.questionText,
              questionImageUrl: question.questionImageUrl,
              type: question.type,
              selectedOptions: (answer?.optionIds ?? []).map((optionId) => {
                const chosen = question.options.find((item) => item.id === optionId);
                return {
                  id: optionId,
                  optionText: chosen?.optionText ?? '',
                  optionImageUrl: chosen?.optionImageUrl ?? null,
                };
              }),
              isCorrect: answer?.isCorrect ?? false,
            };
          },
        ),
      });
    },
  ),
);

/** Live child-facing question shape (verified 2026-10-07): no `id`, answers hidden. */
function toChildQuestion(question: MockQuestion, index: number) {
  return {
    planQuestionId: `plan-${question.id}`,
    questionId: question.id,
    questionText: question.questionText,
    questionImageUrl: question.questionImageUrl,
    type: question.type,
    order: index + 1,
    options: question.options.map((option, optionIndex) => ({
      id: option.id,
      optionText: option.optionText,
      optionImageUrl: option.optionImageUrl,
      order: optionIndex + 1,
      correctOrder: null,
      pairKey: null,
    })),
  };
}
