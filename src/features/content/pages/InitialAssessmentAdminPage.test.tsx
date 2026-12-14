import { clearAssessmentActions } from '../api/assessmentSelectionCache';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import { ADMIN_PATHS } from '@/constants/routes';
import { DOMAIN_LABELS } from '@/components/games';
import {
  MOCK_CATEGORY_IDS,
  mockAssessmentGames,
  mockAssessmentQuestionIds,
  mockCategories,
} from '@/mocks/fixtures/content';
import { apiUrl } from '@/mocks/http';
import { server } from '@/mocks/server';
import { renderContent } from '@/test/contentTestUtils';

beforeEach(() => {
  clearAssessmentActions();
});

const chosenList = () => screen.findByRole('list', { name: 'تصنيفات التقييم المبدئي' });
const allCategories = () => screen.findByRole('list', { name: 'كل التصنيفات' });

describe('InitialAssessmentAdminPage (1. categories → 2. activities, client revision 2026-12-09)', () => {
  it('step 1 lists every category as a choice, with its state in text and an icon', async () => {
    renderContent(ADMIN_PATHS.initialAssessment);
    const all = await allCategories();

    expect(within(all).getByText('الذاكرة والتسلسل')).toBeInTheDocument();
    expect(
      within(all).getByRole('checkbox', { name: 'تضمين الحروف والقراءة في التقييم' }),
    ).toBeChecked();
    expect(
      within(all).getByRole('checkbox', { name: 'تضمين الأرقام والحساب في التقييم' }),
    ).not.toBeChecked();
    const member = within(all).getByText('ضمن التقييم');
    expect(member.querySelector('svg')).not.toBeNull();
    expect(within(all).getAllByText('غير مضاف')).toHaveLength(2);
  });

  it('step 2 shows the tests and games of the chosen categories only', async () => {
    renderContent(ADMIN_PATHS.initialAssessment);
    const chosen = await chosenList();

    expect(
      within(chosen).getByRole('heading', { name: 'التصنيف: الحروف والقراءة' }),
    ).toBeInTheDocument();
    expect(within(chosen).queryByText('التصنيف: الأرقام والحساب')).not.toBeInTheDocument();
    const activity = await within(chosen).findByRole('region', { name: 'اختبار الحروف' });
    expect(within(activity).getByText('أي كلمة تبدأ بحرف الباء؟')).toBeInTheDocument();
    expect(
      within(activity).getByRole('link', { name: 'تعديل أسئلة «اختبار الحروف»' }),
    ).toBeInTheDocument();
    // Client revision 2026-12-09: no «إضافة نشاط» here.
    expect(within(chosen).queryByRole('link', { name: /إضافة نشاط/ })).not.toBeInTheDocument();
  });

  it('choosing a category adds it to step 2 at once, and un-choosing removes it', async () => {
    renderContent(ADMIN_PATHS.initialAssessment);
    const all = await allCategories();
    const math = within(all).getByRole('checkbox', { name: 'تضمين الأرقام والحساب في التقييم' });

    await userEvent.click(math);
    expect(
      await within(await chosenList()).findByRole('heading', { name: 'التصنيف: الأرقام والحساب' }),
    ).toBeInTheDocument();
    expect(within(all).getAllByText('ضمن التقييم')).toHaveLength(2);

    await userEvent.click(math);
    await waitFor(() => {
      expect(screen.queryByText('التصنيف: الأرقام والحساب')).not.toBeInTheDocument();
    });
  });

  it('with several chosen categories, step 2 shows one at a time with a tab for each', async () => {
    renderContent(ADMIN_PATHS.initialAssessment);
    const all = await allCategories();
    await userEvent.click(
      within(all).getByRole('checkbox', { name: 'تضمين الأرقام والحساب في التقييم' }),
    );
    const tabs = await screen.findByRole('group', { name: 'التصنيف المعروض' });
    // The category just chosen is shown; the other one is behind its tab.
    const chosen = await chosenList();
    expect(
      await within(chosen).findByRole('heading', { name: 'التصنيف: الأرقام والحساب' }),
    ).toBeInTheDocument();
    expect(within(chosen).queryByText('التصنيف: الحروف والقراءة')).not.toBeInTheDocument();

    await userEvent.click(within(tabs).getByRole('button', { name: 'الحروف والقراءة' }));
    expect(
      within(await chosenList()).getByRole('heading', { name: 'التصنيف: الحروف والقراءة' }),
    ).toBeInTheDocument();
  });

  it('ticking an activity adds all its questions and is remembered after a remount', async () => {
    const first = renderContent(ADMIN_PATHS.initialAssessment);
    const pick = await screen.findByRole('checkbox', { name: 'تضمين جميع أسئلة اختبار الحروف' });
    expect(pick).toBePartiallyChecked();

    await userEvent.click(pick);
    await waitFor(() => {
      expect(pick).toBeChecked();
    });
    expect(mockAssessmentQuestionIds.size).toBeGreaterThanOrEqual(2);
    const summary = screen.getByRole('list', { name: 'ملخص التقييم المبدئي' });
    expect(within(summary).getByText('الأنشطة المختارة').previousSibling).toHaveTextContent('1');

    first.unmount();
    renderContent(ADMIN_PATHS.initialAssessment);
    expect(
      await screen.findByRole('checkbox', { name: 'تضمين جميع أسئلة اختبار الحروف' }),
    ).toBeChecked();
  });

  it('a ready game is saved on the server for its category and stays chosen after a remount', async () => {
    // A category named like a game group offers that group's ready games and tests.
    const reading = mockCategories.find((category) => category.id === MOCK_CATEGORY_IDS.reading);
    if (reading) reading.name = DOMAIN_LABELS.letters;
    const first = renderContent(ADMIN_PATHS.initialAssessment);
    const [pick] = await screen.findAllByRole('checkbox', { name: /^اختيار .+ للتقييم$/ });
    if (!pick) throw new Error('no ready item');
    const name = pick.getAttribute('aria-label') ?? '';
    expect(pick).not.toBeChecked();
    expect(mockAssessmentGames).toHaveLength(0);
    expect(screen.queryByText(/على هذا المتصفح فقط/)).not.toBeInTheDocument();

    await userEvent.click(pick);
    await waitFor(() => {
      expect(mockAssessmentGames).toEqual([
        expect.objectContaining({ categoryId: MOCK_CATEGORY_IDS.reading }),
      ]);
    });
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name })).toBeChecked();
    });

    first.unmount();
    renderContent(ADMIN_PATHS.initialAssessment);
    expect(await screen.findByRole('checkbox', { name })).toBeChecked();
  });

  it('lists an old chosen test the app no longer has, and removes it from the assessment', async () => {
    mockAssessmentGames.push({ categoryId: MOCK_CATEGORY_IDS.reading, slug: 'old-letters-test' });
    renderContent(ADMIN_PATHS.initialAssessment);
    const stale = await screen.findByRole('list', { name: /^عناصر قديمة/ });
    expect(within(stale).getByText('old-letters-test')).toBeInTheDocument();
    expect(screen.getByText(/وتمنع إنهاء التقييم، في:/)).toBeInTheDocument();
    await userEvent.click(within(stale).getByRole('button', { name: 'إزالة من التقييم' }));
    await waitFor(() => {
      expect(mockAssessmentGames).toHaveLength(0);
    });
    await waitFor(() => {
      expect(screen.queryByRole('list', { name: /^عناصر قديمة/ })).not.toBeInTheDocument();
    });
  });

  it('keeps the ready choice on this browser, and says so, on a server without the games endpoint', async () => {
    server.use(
      http.get(apiUrl('initial-assessment/games'), () =>
        HttpResponse.json({ message: 'Not Found' }, { status: 404 }),
      ),
    );
    renderContent(ADMIN_PATHS.initialAssessment);
    expect(await screen.findByText(/على هذا المتصفح فقط/)).toBeInTheDocument();
  });

  it('a single question can be picked from «اختيار أسئلة محددة»', async () => {
    renderContent(ADMIN_PATHS.initialAssessment);
    const activity = await within(await chosenList()).findByRole('region', {
      name: 'اختبار الحروف',
    });
    await userEvent.click(within(activity).getByText(/^اختيار أسئلة محددة/));
    await userEvent.click(
      within(activity).getByRole('checkbox', { name: 'تضمين السؤال: أي كلمة تبدأ بحرف الباء؟' }),
    );
    await waitFor(() => {
      expect(mockAssessmentQuestionIds.has('q0000000-0000-4000-8000-000000000001')).toBe(true);
    });
  });

  it('«الاختبارات» / «الألعاب» filter step 2', async () => {
    renderContent(ADMIN_PATHS.initialAssessment);
    const chosen = await chosenList();
    await within(chosen).findByRole('region', { name: 'اختبار الحروف' });
    expect(screen.getByRole('button', { name: 'الكل' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'الألعاب' }));
    expect(within(chosen).queryByRole('region', { name: 'اختبار الحروف' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'الاختبارات' }));
    expect(within(chosen).getByRole('region', { name: 'اختبار الحروف' })).toBeInTheDocument();
  });

  it('asks to choose a category first when none is in the assessment', async () => {
    server.use(
      http.get(apiUrl('initial-assessment/categories'), () =>
        HttpResponse.json({ categories: [] }),
      ),
    );
    renderContent(ADMIN_PATHS.initialAssessment);
    expect(await screen.findByText(/لا توجد تصنيفات في التقييم المبدئي بعد/)).toBeInTheDocument();
  });

  it('shows an error with retry instead of guessing when membership cannot be read', async () => {
    server.use(
      http.get(
        apiUrl('initial-assessment/categories'),
        () => new HttpResponse(null, { status: 403 }),
      ),
    );
    renderContent(ADMIN_PATHS.initialAssessment);

    expect(
      (await screen.findAllByRole('button', { name: 'إعادة المحاولة' })).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('list', { name: 'تصنيفات التقييم المبدئي' })).not.toBeInTheDocument();
  });
});
