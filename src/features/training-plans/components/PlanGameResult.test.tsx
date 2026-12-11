import { render, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { PlanStatusBadge } from '@/components/shared/ChildDashboard';
import { apiUrl } from '@/mocks/http';
import { server } from '@/mocks/server';
import { renderWithRouter } from '@/test/renderWithRouter';
import { signInAs } from '@/test/session';

import { PlanActivityResultDetails } from './PlanActivityResultDetails';

const CHILD = 'c0000000-0000-4000-8000-000000000001';
const ROW = 'p0000000-0000-4000-8000-000000000099';

describe('plan game result and plan status (client revision 2026-12-11)', () => {
  it('shows a saved game as its overall result instead of «no question details»', async () => {
    signInAs('Specialist');
    server.use(
      http.get(apiUrl(`TrainingPlan/children/${CHILD}/activities/${ROW}/result`), () =>
        HttpResponse.json({
          id: ROW,
          activityId: 'a1',
          title: 'الحرف الضائع',
          type: 'ألعاب',
          isCompleted: true,
          completedAt: '2026-12-11T10:00:00Z',
          score: 80,
          correctAnswers: 4,
          wrongAnswers: 1,
          questions: [],
        }),
      ),
    );
    renderWithRouter([
      {
        path: '/',
        element: (
          <PlanActivityResultDetails
            childId={CHILD}
            planActivityId={ROW}
            title="الحرف الضائع"
            activityType="game"
            initiallyOpen
          />
        ),
      },
    ]);

    expect(screen.getByText('عرض نتيجة اللعبة')).toBeInTheDocument();
    const figures = await screen.findByRole('list', { name: 'نتيجة النشاط' });
    expect(within(figures).getByText('80%')).toBeInTheDocument();
    expect(within(figures).getByText('4')).toBeInTheDocument();
    expect(within(figures).getByText('1')).toBeInTheDocument();
    expect(screen.queryByText(/لم يُرسل الخادم/)).not.toBeInTheDocument();
  });

  it('shows each saved round, its attempts and the play time (no explanatory note)', async () => {
    signInAs('Specialist');
    server.use(
      http.get(apiUrl(`TrainingPlan/children/${CHILD}/activities/${ROW}/result`), () =>
        HttpResponse.json({
          id: ROW,
          activityId: 'a1',
          title: 'الحرف الضائع',
          type: 'ألعاب',
          isCompleted: true,
          completedAt: '2026-12-11T10:00:00Z',
          score: 50,
          correctAnswers: 1,
          wrongAnswers: 1,
          durationSeconds: 65,
          gameAnswers: [
            {
              prompt: 'الحرف الناقص في كلمة «بطة»',
              childAnswer: 'ب',
              correctAnswer: 'ب',
              isCorrect: true,
              attempts: 1,
            },
            {
              prompt: 'الحرف الناقص في كلمة «قلم»',
              childAnswer: 'ك، ق',
              correctAnswer: 'ق',
              isCorrect: false,
              attempts: 2,
            },
          ],
          questions: [],
        }),
      ),
    );
    renderWithRouter([
      {
        path: '/',
        element: (
          <PlanActivityResultDetails
            childId={CHILD}
            planActivityId={ROW}
            title="الحرف الضائع"
            activityType="game"
            bare
          />
        ),
      },
    ]);

    const figures = await screen.findByRole('list', { name: 'نتيجة النشاط' });
    expect(within(figures).getByText('مدة اللعب').nextElementSibling).toHaveTextContent('1 د 05 ث');
    const rounds = screen.getByRole('list', { name: 'جولات اللعبة' });
    const [first, second] = within(rounds).getAllByRole('listitem');
    if (!first || !second) throw new Error('rounds missing');
    expect(within(first).getByText('إجابة صحيحة')).toBeInTheDocument();
    expect(within(second).getByText('المحاولات: 2')).toBeInTheDocument();
    expect(within(second).getByText('ك، ق')).toBeInTheDocument();
    expect(within(second).getByText('إجابة غير صحيحة')).toBeInTheDocument();
    expect(screen.queryByText(/تُحفظ نتيجتها مرة واحدة/)).not.toBeInTheDocument();
  });

  it('labels the plan active until every activity is completed', () => {
    const base = {
      progress: 50,
      correctAnswers: null,
      wrongAnswers: null,
      averageScore: null,
    };
    const { rerender, container } = render(
      <PlanStatusBadge summary={{ ...base, total: 4, completed: 2, remaining: 2 }} />,
    );
    expect(screen.getByText('الخطة نشطة')).toBeInTheDocument();
    rerender(<PlanStatusBadge summary={{ ...base, total: 4, completed: 4, remaining: 0 }} />);
    expect(screen.getByText('الخطة مكتملة')).toBeInTheDocument();
    rerender(<PlanStatusBadge summary={{ ...base, total: 0, completed: 0, remaining: 0 }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
