import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import { ADMIN_PATHS } from '@/constants/routes';
import { apiUrl } from '@/mocks/http';
import { server } from '@/mocks/server';
import { renderContent } from '@/test/contentTestUtils';

const MEMORY = 'cat00000-0000-4000-8000-000000000003';

describe('CategoryActivitiesPage (category card → its activities, client revision 2026-10)', () => {
  it('shows tests and games by default; «الاختبارات» / «الألعاب» show only that kind', async () => {
    server.use(
      http.get(apiUrl('Admin/activities/:type'), ({ params }) =>
        HttpResponse.json(
          params.type === 'game'
            ? [{ id: 'g1', title: 'لعبة الذاكرة', categoryId: MEMORY, questionCount: 3 }]
            : [{ id: 't1', title: 'اختبار التسلسل', categoryId: MEMORY, questionCount: 5 }],
        ),
      ),
    );
    renderContent(ADMIN_PATHS.categoryActivities(MEMORY));
    const testsList = 'اختبارات التصنيف: الذاكرة والتسلسل';
    const gamesList = 'ألعاب التصنيف: الذاكرة والتسلسل';

    expect(await screen.findByRole('list', { name: testsList })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: gamesList })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /الكل/ })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: /^الألعاب/ }));
    expect(screen.getByRole('list', { name: gamesList })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: testsList })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /^الاختبارات/ }));
    expect(screen.getByRole('list', { name: testsList })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: gamesList })).not.toBeInTheDocument();
  });

  it('lists only the activities of the category, tests and games, as cards', async () => {
    const requested: string[] = [];
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url);
      if (url.pathname.includes('Admin/activities/')) {
        requested.push(
          `${url.pathname.split('/').pop() ?? ''}:${url.searchParams.get('categoryId') ?? ''}`,
        );
      }
    });
    server.use(
      http.get(apiUrl('Admin/activities/:type'), ({ params }) =>
        HttpResponse.json(
          params.type === 'game'
            ? [
                {
                  id: 'g1',
                  title: 'لعبة الذاكرة',
                  iconUrl: '/uploads/memory.png',
                  categoryId: MEMORY,
                  questionCount: 3,
                },
              ]
            : [{ id: 't1', title: 'اختبار التسلسل', categoryId: MEMORY, questionCount: 5 }],
        ),
      ),
    );
    renderContent(ADMIN_PATHS.categoryActivities(MEMORY));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'التصنيف: الذاكرة والتسلسل' }),
    ).toBeInTheDocument();
    const games = await screen.findByRole('list', { name: 'ألعاب التصنيف: الذاكرة والتسلسل' });
    const game = within(games).getByRole('link', { name: /لعبة الذاكرة/ });
    expect(game).toHaveAttribute('href', ADMIN_PATHS.activityDetail('game', 'g1'));
    // A card like the ready ones (client revision 2026-12-09), with its question count.
    expect(game.closest('li')).toHaveTextContent('3 أسئلة');
    const tests = screen.getByRole('list', { name: 'اختبارات التصنيف: الذاكرة والتسلسل' });
    const test = within(tests).getByRole('link', { name: /اختبار التسلسل/ });
    expect(test).toHaveAttribute('href', ADMIN_PATHS.activityDetail('test', 't1'));
    expect(test.closest('li')).toHaveTextContent('5 أسئلة');
    expect(requested).toEqual(expect.arrayContaining([`test:${MEMORY}`, `game:${MEMORY}`]));
    server.events.removeAllListeners();
  });

  it('shows a clear empty state for a category without activities', async () => {
    server.use(http.get(apiUrl('Admin/activities/:type'), () => HttpResponse.json([])));
    renderContent(ADMIN_PATHS.categoryActivities(MEMORY));

    expect(await screen.findByText('لا توجد أنشطة ضمن هذا التصنيف.')).toBeInTheDocument();
  });

  it('shows not-found for an unknown category', async () => {
    renderContent(ADMIN_PATHS.categoryActivities('missing'));

    expect(await screen.findByText('لم يتم العثور على التصنيف')).toBeInTheDocument();
  });
});
