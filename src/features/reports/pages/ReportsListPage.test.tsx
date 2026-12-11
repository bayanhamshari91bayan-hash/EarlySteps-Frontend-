import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import { apiUrl } from '@/mocks/http';
import { server } from '@/mocks/server';

import { ReportsListPage } from './ReportsListPage';
import { renderReportsPage, REPORT_YOUSEF } from '@/test/reportsTestUtils';

const list = () => screen.findByRole('table', { name: 'قائمة التقارير' });
/** Body rows of the reports table (the first row is the header). */
const rowsOf = (table: HTMLElement) => within(table).getAllByRole('row').slice(1);

describe('ReportsListPage', () => {
  it('lists the specialist reports (GET specialist/Reports) with a create link', async () => {
    renderReportsPage('Specialist', <ReportsListPage />);

    const cards = rowsOf(await list());
    expect(cards).toHaveLength(2);
    expect(screen.getByRole('link', { name: /تقرير جديد/ })).toHaveAttribute(
      'href',
      '/specialist/reports/new',
    );
    expect(screen.getByRole('link', { name: 'عرض التقرير: تقرير متابعة' })).toHaveAttribute(
      'href',
      `/specialist/reports/${REPORT_YOUSEF}`,
    );
  });

  it('lets the specialist edit or delete a report from its card (client revision 2026-12-10)', async () => {
    renderReportsPage('Specialist', <ReportsListPage />);

    const cards = rowsOf(await list());
    expect(cards).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'تعديل التقرير: تقرير متابعة' })).toHaveAttribute(
      'href',
      `/specialist/reports/${REPORT_YOUSEF}/edit`,
    );

    await userEvent.click(screen.getByRole('button', { name: 'حذف التقرير: تقرير متابعة' }));
    const dialog = screen.getByRole('dialog', { name: 'حذف التقرير' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'حذف' }));

    expect(await screen.findByText('تم حذف التقرير')).toBeInTheDocument();
    await waitFor(() => {
      expect(rowsOf(screen.getByRole('table', { name: 'قائمة التقارير' }))).toHaveLength(1);
    });
  });

  it('downloads a report PDF from its row', async () => {
    const createObjectURL = vi.fn(() => 'blob:report');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    renderReportsPage('Specialist', <ReportsListPage />);
    await list();

    await userEvent.click(screen.getByRole('button', { name: 'تنزيل التقرير: تقرير متابعة' }));

    await waitFor(() => {
      expect(click).toHaveBeenCalledOnce();
    });
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    click.mockRestore();
  });

  it('shows no edit or delete actions to the parent', async () => {
    renderReportsPage('Parent', <ReportsListPage />);
    await list();

    expect(screen.queryByRole('link', { name: /^تعديل التقرير/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^حذف التقرير/ })).not.toBeInTheDocument();
  });

  it("merges the parent's children reports (GET Reports/child/{id} per child)", async () => {
    const requested: string[] = [];
    server.events.on('request:start', ({ request }) => {
      requested.push(new URL(request.url).pathname);
    });
    renderReportsPage('Parent', <ReportsListPage />);

    const cards = rowsOf(await list());
    expect(cards).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'تقرير متابعة' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'تقرير التقييم المبدئي' })).toBeInTheDocument();
    expect(requested.filter((path) => path.startsWith('/api/Reports/child/'))).toHaveLength(3);
    expect(screen.queryByRole('link', { name: /تقرير جديد/ })).not.toBeInTheDocument();
    server.events.removeAllListeners();
  });

  it('shows a table of file name, date and download — no invented fields (2026-12-10)', async () => {
    renderReportsPage('Parent', <ReportsListPage />);

    const table = await list();
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent);
    expect(headers).toEqual(['اسم الملف', 'التاريخ', 'تنزيل', 'إجراءات']);
    expect(screen.getAllByRole('button', { name: /^تنزيل التقرير/ })).toHaveLength(2);
    expect(screen.queryByText('نقاط القوة')).not.toBeInTheDocument();
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });

  it('filters by search text and by child', async () => {
    renderReportsPage('Parent', <ReportsListPage />);
    await list();

    await userEvent.selectOptions(screen.getByLabelText('الطفل'), 'نور');
    expect(rowsOf(await list())).toHaveLength(1);

    await userEvent.selectOptions(screen.getByLabelText('الطفل'), 'كل الأطفال');
    await userEvent.type(screen.getByRole('searchbox', { name: 'البحث في التقارير' }), 'غير موجود');
    expect(screen.getByText('لا توجد نتائج')).toBeInTheDocument();
  });

  it('shows the empty state when there are no reports', async () => {
    server.use(http.get(apiUrl('specialist/Reports'), () => HttpResponse.json([])));
    renderReportsPage('Specialist', <ReportsListPage />);

    expect(await screen.findByText('لا توجد تقارير بعد')).toBeInTheDocument();
  });

  it('shows an error with retry when loading fails', async () => {
    server.use(
      http.get(apiUrl('specialist/Reports'), () => new HttpResponse(null, { status: 500 })),
    );
    renderReportsPage('Specialist', <ReportsListPage />);

    expect(await screen.findByText('تعذّر تحميل التقارير')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeInTheDocument();
  });

  it('shows the admin every report read-only, with its specialist (GET Reports/all, 2026-12-10)', async () => {
    renderReportsPage('Admin', <ReportsListPage />);

    const table = await list();
    expect(rowsOf(table)).toHaveLength(2);
    expect(within(table).getByRole('columnheader', { name: 'الأخصائي' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'عرض التقرير: تقرير متابعة' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'تنزيل التقرير: تقرير متابعة' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^تعديل التقرير/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^حذف التقرير/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /تقرير جديد/ })).not.toBeInTheDocument();
  });
});
