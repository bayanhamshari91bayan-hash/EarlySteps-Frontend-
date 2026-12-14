import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { routes } from '@/app/router/routes';
import { getAreaPaths } from '@/constants/routes';
import { renderWithRouter } from '@/test/renderWithRouter';
import { signInAs } from '@/test/session';

const YOUSEF = 'c0000000-0000-4000-8000-000000000001';
const REEM = 'c0000000-0000-4000-8000-000000000003';

describe('ChildAssessmentPage — Admin (client revision 2026-11)', () => {
  it('shows the full initial-assessment result to the Admin, named from the result', async () => {
    signInAs('Admin');
    renderWithRouter(routes, getAreaPaths('Admin').childAssessment(YOUSEF));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'التقييم الأولي' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('يوسف · ولي الأمر: محمد أحمد')).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', { name: 'النتيجة العامة للتقييم المبدئي' }),
    ).toHaveAttribute('aria-valuenow', '50');
    // A table of the categories; the eye opens a category's answers (client revision 2026-12-11).
    const categories = screen.getByRole('table', { name: 'النتيجة حسب التصنيف' });
    expect(within(categories).getAllByRole('progressbar').length).toBeGreaterThan(0);
    expect(screen.queryByText(/إجابة صحيحة|إجابة غير صحيحة/)).not.toBeInTheDocument();
    const eye = within(categories).getByRole('button', { name: 'عرض إجابات الحروف والقراءة' });
    await userEvent.click(eye);
    expect(eye).toHaveAttribute('aria-expanded', 'true');
    // Every question with the child's answer and the verdict.
    expect(screen.getAllByText(/إجابة صحيحة|إجابة غير صحيحة/).length).toBeGreaterThan(0);
    // A removed ready test's saved answers stay readable (2026-12-11; tests removed 2026-12-12).
    const testAnswers = screen.getByRole('list', { name: 'إجابات «اختبار جاهز محذوف»' });
    expect(within(testAnswers).getByText('اختر الحرف «س»')).toBeInTheDocument();
    expect(within(testAnswers).getByText('ش')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'رجوع' })).toHaveAttribute('href', '/admin/users');
  });

  it('says when the child has not completed the assessment yet', async () => {
    signInAs('Admin');
    renderWithRouter(routes, getAreaPaths('Admin').childAssessment(REEM));

    expect(await screen.findByText('لم يكتمل التقييم الأولي بعد.')).toBeInTheDocument();
  });
});

describe('ChildAssessmentPage — Specialist → report (client revision 2026-12-11)', () => {
  it('links from the result to writing the report, which opens the reports section', async () => {
    signInAs('Specialist');
    const paths = getAreaPaths('Specialist');
    renderWithRouter(routes, paths.childAssessment(YOUSEF));

    const cta = await screen.findByRole('link', { name: 'اذهب إلى التقرير' });
    expect(cta).toHaveAttribute('href', `${paths.childProfile(YOUSEF)}?tab=reports`);
    expect(screen.getByRole('link', { name: 'كتابة التقرير' })).toBeInTheDocument();

    await userEvent.click(cta);
    expect(await screen.findByRole('tab', { name: 'التقارير' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });
});
