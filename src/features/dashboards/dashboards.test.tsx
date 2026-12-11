import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { apiUrl } from '@/mocks/http';
import { server } from '@/mocks/server';
import { renderInRouter } from '@/test/renderWithRouter';
import { signInAs } from '@/test/session';

import { AdminDashboardPage } from './admin/pages/AdminDashboardPage';
import { SpecialistDashboardPage } from './specialist/pages/SpecialistDashboardPage';
import { TeacherDashboardPage } from './teacher/pages/TeacherDashboardPage';

describe('TeacherDashboardPage', () => {
  it('shows server stats and the assigned children with profile links', async () => {
    signInAs('Teacher');
    renderInRouter(<TeacherDashboardPage userName="أ. سارة خالد" />);

    const summary = await screen.findByRole('region', { name: 'ملخص' });
    expect(within(summary).getByText('أطفالي')).toBeInTheDocument();
    expect(within(summary).getByText('الملاحظات')).toBeInTheDocument();
    // Client revision 2026-12-10: plan status, follow-up and average progress.
    for (const label of ['الخطة قيد التنفيذ', 'أنهوا الخطة', 'متوسط إنجاز الخطط']) {
      expect(within(summary).getByText(label)).toBeInTheDocument();
    }
    for (const label of ['بلا خطة تدريبية']) {
      expect(within(summary).queryByText(label)).not.toBeInTheDocument();
    }
    expect(within(summary).getByText(/^\d+%$/)).toBeInTheDocument();

    const list = await screen.findByRole('list', { name: 'طلاب الفصل' });
    expect(within(list).getByRole('heading', { name: 'يوسف' })).toBeInTheDocument();
    expect(within(list).getByRole('link', { name: 'عرض ملف يوسف' })).toHaveAttribute(
      'href',
      '/teacher/children/c0000000-0000-4000-8000-000000000001',
    );
  });

  it('shows an error with retry when the dashboard request fails', async () => {
    server.use(
      http.get(apiUrl('Teacher/dashboard'), () => new HttpResponse(null, { status: 500 })),
    );
    signInAs('Teacher');
    renderInRouter(<TeacherDashboardPage userName="أ. سارة خالد" />);

    expect(await screen.findByText('تعذّر تحميل الإحصائيات')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'إعادة المحاولة' }).length).toBeGreaterThan(0);
  });

  it('shows the empty state when the teacher has no children', async () => {
    server.use(http.get(apiUrl('Teacher/children'), () => HttpResponse.json([])));
    signInAs('Teacher');
    renderInRouter(<TeacherDashboardPage userName="أ. سارة خالد" />);

    expect(await screen.findByText('لا يوجد طلاب مُسنَدون لك بعد')).toBeInTheDocument();
  });
});

describe('SpecialistDashboardPage', () => {
  it('renders server stats (report count included again) and the children', async () => {
    signInAs('Specialist');
    renderInRouter(<SpecialistDashboardPage userName="أ. ليلى حسن" />);

    const summary = await screen.findByRole('region', { name: 'ملخص' });
    expect(within(summary).getByText('المُسنَدون من الإدارة')).toBeInTheDocument();
    // Plan status (backend 2026-12-10): each assigned child is counted in exactly one card.
    const value = (label: string) =>
      Number(within(summary).getByText(label).nextElementSibling?.textContent);
    expect(value('بلا خطة تدريبية') + value('الخطة قيد التنفيذ') + value('أنهوا الخطة')).toBe(
      value('المُسنَدون من الإدارة'),
    );
    // Latest client request (2026-10): the specialist writes reports again.
    expect(within(summary).getByText('التقارير')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /يوسف/ })).toBeInTheDocument();
  });

  it('only shows numbers the server sent', async () => {
    server.use(
      http.get(apiUrl('specialist/dashboard'), () => HttpResponse.json({ totalChildren: 9 })),
    );
    signInAs('Specialist');
    renderInRouter(<SpecialistDashboardPage userName="أ. ليلى حسن" />);

    const summary = await screen.findByRole('region', { name: 'ملخص' });
    expect(within(summary).getAllByRole('listitem')).toHaveLength(1);
    expect(within(summary).getByText('9')).toBeInTheDocument();
  });
});

describe('AdminDashboardPage', () => {
  it('shows the Admin dashboard fields with their Arabic labels and shortcuts', async () => {
    signInAs('Admin');
    renderInRouter(<AdminDashboardPage userName="خالد سعيد" />);

    const summary = await screen.findByRole('region', { name: 'ملخص' });
    for (const label of ['إجمالي المستخدمين', 'إجمالي التقارير', 'إجمالي الفئات']) {
      expect(within(summary).getByText(label)).toBeInTheDocument();
    }
    // Hidden at the client's request (revision 2026-12-10); no tabs either.
    expect(within(summary).queryByText('إجمالي الأنشطة')).not.toBeInTheDocument();
    expect(within(summary).queryByText('عدد الأطفال')).not.toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    // Newest accounts instead of shortcuts (the sidebar links every page): newest first, max 5.
    const recent = await screen.findByRole('list', { name: 'آخر المستخدمين المسجّلين' });
    const rows = within(recent).getAllByRole('link');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(5);
    expect(rows[0]?.getAttribute('href')).toContain('/admin/users/');
    expect(screen.getByRole('link', { name: 'عرض الكل' })).toHaveAttribute('href', '/admin/users');
    expect(screen.queryByText('إجراءات سريعة')).not.toBeInTheDocument();
    // Users by role from the Admin/users totals (client revision 2026-12-10).
    const roles = await screen.findByRole('region', { name: 'المستخدمون حسب الدور' });
    for (const label of ['ولي الأمر', 'المعلم', 'الأخصائي']) {
      expect(within(roles).getByText(label)).toBeInTheDocument();
    }
  });

  it('says the registration date is not available yet when the server sends no createdAt', async () => {
    server.use(
      http.get(apiUrl('Admin/users'), () =>
        HttpResponse.json({
          totalUsers: 1,
          totalParents: 1,
          totalSpecialists: 0,
          totalTeachers: 0,
          users: [{ id: 'u1', fullName: 'ولي', email: 'a@b.c', role: 'ولي أمر' }],
        }),
      ),
    );
    signInAs('Admin');
    renderInRouter(<AdminDashboardPage userName="خالد سعيد" />);

    expect(await screen.findByText(/تاريخ التسجيل غير متاح بعد من الخادم/)).toBeInTheDocument();
  });
});
