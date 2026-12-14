import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import { ADMIN_PATHS } from '@/constants/routes';
import { apiUrl } from '@/mocks/http';
import { server } from '@/mocks/server';

import { renderContent } from '@/test/contentTestUtils';

describe('ActivitiesPage', () => {
  it('lists tests and switches to games', async () => {
    renderContent(ADMIN_PATHS.activities);

    expect(await screen.findByRole('link', { name: 'اختبار الحروف' })).toHaveAttribute(
      'href',
      ADMIN_PATHS.activityDetail('test', 'a0000000-0000-4000-8000-000000000001'),
    );
    expect(screen.getByRole('button', { name: 'الاختبارات' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await userEvent.click(screen.getByRole('button', { name: 'الألعاب' }));

    expect(await screen.findByRole('link', { name: 'لعبة الذاكرة' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'اختبار الحروف' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'الألعاب' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('filters by category', async () => {
    renderContent(ADMIN_PATHS.activities);
    await screen.findByRole('link', { name: 'اختبار الحروف' });

    await userEvent.selectOptions(screen.getByLabelText('التصنيف'), 'الأرقام والحساب');

    expect(await screen.findByRole('link', { name: 'اختبار الأعداد' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'اختبار الحروف' })).not.toBeInTheDocument();
  });

  it('creates an activity with multipart fields including the icon file', async () => {
    let received: FormData | undefined;
    server.use(
      http.post(apiUrl('Admin/activities/:type'), async ({ request, params }) => {
        received = await request.formData();
        expect(params.type).toBe('test');
        return HttpResponse.json({ id: 'new' });
      }),
    );
    renderContent(ADMIN_PATHS.activities);
    await screen.findByRole('link', { name: 'اختبار الحروف' });

    await userEvent.click(screen.getByRole('button', { name: 'إضافة اختبار' }));
    const dialog = screen.getByRole('dialog', { name: 'إضافة اختبار' });
    await userEvent.type(within(dialog).getByLabelText(/عنوان النشاط/), 'اختبار الكلمات');
    await userEvent.type(within(dialog).getByLabelText(/المعرّف المختصر/), 'words-test');
    await userEvent.selectOptions(within(dialog).getByLabelText(/^التصنيف/), 'الحروف والقراءة');
    const icon = new File(['png'], 'icon.png', { type: 'image/png' });
    await userEvent.upload(within(dialog).getByLabelText('أيقونة النشاط'), icon);
    expect(within(dialog).getByRole('img', { name: 'معاينة الصورة المختارة' })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'حفظ' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'إضافة اختبار' })).not.toBeInTheDocument();
    });
    expect(received?.get('Title')).toBe('اختبار الكلمات');
    expect(received?.get('Slug')).toBe('words-test');
    expect(received?.get('CategoryId')).toBe('cat00000-0000-4000-8000-000000000001');
    // MSW parses the body in another realm, so check the file by its properties.
    expect(received?.get('Icon')).toMatchObject({ type: 'image/png', size: 3 });
  });

  it('rejects an invalid slug before sending', async () => {
    renderContent(ADMIN_PATHS.activities);
    await screen.findByRole('link', { name: 'اختبار الحروف' });

    await userEvent.click(screen.getByRole('button', { name: 'إضافة اختبار' }));
    const dialog = screen.getByRole('dialog', { name: 'إضافة اختبار' });
    await userEvent.type(within(dialog).getByLabelText(/المعرّف المختصر/), 'Bad Slug');
    await userEvent.click(within(dialog).getByRole('button', { name: 'حفظ' }));

    expect(
      within(dialog).getByText('استخدم أحرفاً إنجليزية صغيرة وأرقاماً وشرطات فقط'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('اختر التصنيف')).toBeInTheDocument();
  });

  it('deletes an activity after confirmation', async () => {
    renderContent(ADMIN_PATHS.activities);
    await screen.findByRole('link', { name: 'اختبار الأعداد' });

    await userEvent.click(screen.getByRole('button', { name: 'حذف النشاط اختبار الأعداد' }));
    await userEvent.click(
      within(screen.getByRole('dialog', { name: 'حذف النشاط' })).getByRole('button', {
        name: 'حذف',
      }),
    );

    expect(await screen.findByRole('link', { name: 'اختبار الحروف' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'اختبار الأعداد' })).not.toBeInTheDocument();
  });

  it('shows the ready games instead of an empty box when no game is saved yet (no demo games)', async () => {
    server.use(http.get(apiUrl('Admin/activities/:type'), () => HttpResponse.json([])));
    renderContent(`${ADMIN_PATHS.activities}?type=game`);

    // Client revision 2026-12-09: the empty box is gone; the ready games take its place.
    expect(await screen.findByRole('list', { name: 'قوالب الألعاب' })).toBeInTheDocument();
    expect(screen.queryByText('لا توجد ألعاب مضافة حالياً')).not.toBeInTheDocument();
    const addButtons = await screen.findAllByRole('button', { name: 'إضافة لعبة' });
    expect(addButtons).toHaveLength(1); // the page action
    await userEvent.click(addButtons[0] ?? document.body);
    const dialog = screen.getByRole('dialog', { name: 'إضافة لعبة' });
    expect(within(dialog).getByText('النوع: الألعاب')).toBeInTheDocument();
  });

  it('creates a real game through the game activity type and lists it afterwards', async () => {
    let createdType: unknown;
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.includes('Admin/activities/')) {
        createdType = new URL(request.url).pathname.split('/').pop();
      }
    });
    renderContent(`${ADMIN_PATHS.activities}?type=game`);
    await screen.findByRole('link', { name: 'لعبة الذاكرة' });

    await userEvent.click(screen.getByRole('button', { name: 'إضافة لعبة' }));
    const dialog = screen.getByRole('dialog', { name: 'إضافة لعبة' });
    await userEvent.type(within(dialog).getByLabelText(/عنوان النشاط/), 'لعبة الألوان');
    await userEvent.type(within(dialog).getByLabelText(/المعرّف المختصر/), 'colors-game');
    await userEvent.selectOptions(within(dialog).getByLabelText(/^التصنيف/), 'الحروف والقراءة');
    await userEvent.click(within(dialog).getByRole('button', { name: 'حفظ' }));

    expect(await screen.findByRole('link', { name: 'لعبة الألوان' })).toBeInTheDocument();
    expect(createdType).toBe('game');
    server.events.removeAllListeners();
  });

  it('groups activities under their category with the type on each row', async () => {
    renderContent(ADMIN_PATHS.activities);

    const reading = await screen.findByRole('region', { name: /الحروف والقراءة/ });
    const math = screen.getByRole('region', { name: /الأرقام والحساب/ });
    expect(within(reading).getByRole('link', { name: 'اختبار الحروف' })).toBeInTheDocument();
    expect(within(math).getByRole('link', { name: 'اختبار الأعداد' })).toBeInTheDocument();
    expect(within(reading).queryByRole('link', { name: 'اختبار الأعداد' })).not.toBeInTheDocument();
    expect(within(reading).getAllByText('اختبار').length).toBeGreaterThan(0);
  });

  it('shows the real activity icon and falls back to a neutral icon when it fails', async () => {
    server.use(
      http.get(apiUrl('Admin/activities/:type'), () =>
        HttpResponse.json([
          {
            id: 'a-icon',
            title: 'نشاط بأيقونة',
            iconUrl: '/uploads/icon.png',
            categoryId: 'cat00000-0000-4000-8000-000000000001',
            categoryName: 'الحروف والقراءة',
          },
        ]),
      ),
    );
    const { container } = renderContent(`${ADMIN_PATHS.activities}?type=test`);
    await screen.findByRole('link', { name: 'نشاط بأيقونة' });

    const image = container.querySelector('img');
    expect(image).toHaveAttribute('src', expect.stringContaining('/uploads/icon.png') as string);
    image?.dispatchEvent(new Event('error'));
    await waitFor(() => {
      expect(container.querySelector('img')).toBeNull();
    });
  });

  it('shows an empty state for tests too', async () => {
    server.use(http.get(apiUrl('Admin/activities/:type'), () => HttpResponse.json([])));
    renderContent(`${ADMIN_PATHS.activities}?type=test`);

    expect(await screen.findByText('لا توجد الاختبارات هنا بعد')).toBeInTheDocument();
  });

  describe('game templates (client revision 2026-10)', () => {
    it('lists the game templates and creates a game whose Slug carries the template', async () => {
      let received: FormData | undefined;
      server.use(
        http.post(apiUrl('Admin/activities/:type'), async ({ request, params }) => {
          expect(params.type).toBe('game');
          received = await request.formData();
          return HttpResponse.json({ id: 'new-game' });
        }),
      );
      renderContent(`${ADMIN_PATHS.activities}?type=game`);

      const templates = await screen.findByRole('list', { name: 'قوالب الألعاب' });
      // Only the real games still offered (2026-12-12: no «لعبة الذاكرة» / «رتّب وطابق»).
      expect(
        within(templates)
          .getAllByRole('heading', { level: 2 })
          .map((item) => item.textContent),
      ).toEqual(['اصطد الهدف', 'قطار الترتيب', 'متاهة التعلم']);
      expect(within(templates).queryByText('صيد الحروف')).not.toBeInTheDocument();
      await userEvent.click(
        within(templates).getByRole('button', { name: 'إنشاء لعبة من قالب اصطد الهدف' }),
      );

      const dialog = screen.getByRole('dialog', { name: 'إضافة لعبة' });
      const types = within(dialog).getByRole('group', { name: 'نوع اللعبة' });
      // The 25 offered learning games (client list 2026-12-09 + 3 number games) + three real games.
      expect(within(types).getAllByRole('radio')).toHaveLength(28);
      expect(within(types).queryByRole('radio', { name: /^لعبة الذاكرة/ })).not.toBeInTheDocument();
      expect(within(types).queryByRole('radio', { name: /^رتّب وطابق/ })).not.toBeInTheDocument();
      expect(within(types).getByRole('radio', { name: /^اصطد الهدف/ })).toBeChecked();
      expect(within(dialog).getByText(/ولا تحتاج إلى أسئلة/)).toBeInTheDocument();
      expect(within(dialog).getByLabelText(/المعرّف المختصر/)).toHaveValue('target-catch');
      // No levels (client request 2026-12-11): a learning game shows its ages, never a level picker.
      await userEvent.click(within(types).getByRole('radio', { name: /^مغامرة الحروف/ }));
      expect(within(dialog).queryByLabelText('مستوى اللعبة')).not.toBeInTheDocument();
      expect(within(dialog).getByText(/تناسب: 4–10 سنوات/)).toBeInTheDocument();
      expect(within(dialog).queryByText(/تأسيسي|متوسط|متقدم/)).not.toBeInTheDocument();
      await userEvent.click(within(types).getByRole('radio', { name: /^اصطد الهدف/ }));
      await userEvent.type(within(dialog).getByLabelText(/عنوان النشاط/), 'اصطد الحيوانات');
      await userEvent.selectOptions(within(dialog).getByLabelText(/^التصنيف/), 'الحروف والقراءة');
      await userEvent.click(within(dialog).getByRole('button', { name: 'حفظ' }));

      await waitFor(() => {
        expect(received?.get('Slug')).toBe('target-catch');
      });
      expect(received?.get('Title')).toBe('اصطد الحيوانات');
    });

    it('keeps a suffix when switching between the visual game cards', async () => {
      renderContent(`${ADMIN_PATHS.activities}?type=game`);
      await screen.findByRole('list', { name: 'قوالب الألعاب' });
      await userEvent.click(
        screen.getAllByRole('button', { name: 'إضافة لعبة' })[0] ?? document.body,
      );
      const dialog = screen.getByRole('dialog', { name: 'إضافة لعبة' });
      const types = within(dialog).getByRole('group', { name: 'نوع اللعبة' });
      expect(within(types).queryByRole('radio', { checked: true })).not.toBeInTheDocument();

      await userEvent.click(within(types).getByRole('radio', { name: /^قطار الترتيب/ }));
      const slug = within(dialog).getByLabelText(/المعرّف المختصر/);
      expect(slug).toHaveValue('sequence-train');
      await userEvent.clear(slug);
      await userEvent.type(slug, 'sequence-train-2');
      await userEvent.click(within(types).getByRole('radio', { name: /^متاهة التعلم/ }));

      expect(slug).toHaveValue('learning-maze-2');
      expect(within(types).getByText('✓ مختار')).toBeInTheDocument();
    });

    it('rejects a slug that does not belong to the chosen game', async () => {
      renderContent(`${ADMIN_PATHS.activities}?type=game`);
      await screen.findByRole('list', { name: 'قوالب الألعاب' });
      await userEvent.click(screen.getByRole('button', { name: 'إنشاء لعبة من قالب اصطد الهدف' }));
      const dialog = screen.getByRole('dialog', { name: 'إضافة لعبة' });
      await userEvent.type(within(dialog).getByLabelText(/عنوان النشاط/), 'لعبة');
      await userEvent.selectOptions(within(dialog).getByLabelText(/^التصنيف/), 'الأرقام والحساب');
      const slug = within(dialog).getByLabelText(/المعرّف المختصر/);
      await userEvent.clear(slug);
      await userEvent.type(slug, 'numbers');
      await userEvent.click(within(dialog).getByRole('button', { name: 'حفظ' }));

      expect(
        await within(dialog).findByText(
          'يجب أن يبدأ المعرّف بـ target-catch ليفتح الطفل لعبة «اصطد الهدف».',
        ),
      ).toBeInTheDocument();
    });

    it('shows no template section on the tests tab', async () => {
      renderContent(`${ADMIN_PATHS.activities}?type=test`);
      await screen.findByRole('link', { name: 'اختبار الحروف' });

      expect(screen.queryByRole('list', { name: 'قوالب الألعاب' })).not.toBeInTheDocument();
    });
  });
});
