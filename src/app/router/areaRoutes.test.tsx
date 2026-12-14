import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

import { routes } from '@/app/router/routes';
import { getAreaPaths, ROUTE_PATHS } from '@/constants/routes';
import { apiUrl } from '@/mocks/http';
import { server } from '@/mocks/server';
import { useSessionStore } from '@/services/session';
import { renderWithRouter } from '@/test/renderWithRouter';
import { signInAs, signInForPath } from '@/test/session';

/** Renders the real route tree, signed in as the role that owns the path. */
function renderAt(path: string) {
  signInForPath(path);
  return renderWithRouter(routes, path).router;
}

describe('route guards', () => {
  it('sends a signed-out visitor to login and remembers the target', async () => {
    const { router } = renderWithRouter(routes, getAreaPaths('Teacher').reports);

    expect(await screen.findByRole('heading', { name: 'أهلاً بعودتك!' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(ROUTE_PATHS.login);
    expect(router.state.location.state).toEqual({ from: getAreaPaths('Teacher').reports });
  });

  it('blocks a signed-in user from another role area', async () => {
    signInAs('Parent');
    const { router } = renderWithRouter(routes, getAreaPaths('Admin').dashboard);

    expect(
      await screen.findByText('غير مصرّح لك بالوصول', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(ROUTE_PATHS.unauthorized);
  });

  it('sends a signed-in user away from the login page to their own area', async () => {
    signInAs('Specialist');
    const { router } = renderWithRouter(routes, ROUTE_PATHS.login);

    await screen.findAllByRole('navigation', { name: 'القائمة الرئيسية' });
    await waitFor(
      () => {
        expect(router.state.location.pathname).toBe(getAreaPaths('Specialist').dashboard);
      },
      { timeout: 5000 },
    );
  });

  it('logs out locally: clears the session and the cache, then shows login', async () => {
    const router = renderAt(ROUTE_PATHS.parentDashboard);
    await screen.findByRole('heading', { level: 1, name: /محمد أحمد/ });

    const [account] = screen.getAllByRole('button', { name: /قائمة الحساب/ });
    if (!account) throw new Error('account menu not found');
    await userEvent.click(account);
    await userEvent.click(screen.getByRole('menuitem', { name: 'تسجيل الخروج' }));

    expect(await screen.findByRole('heading', { name: 'أهلاً بعودتك!' })).toBeInTheDocument();
    expect(useSessionStore.getState().session).toBeNull();
    expect(router.state.location.pathname).toBe(ROUTE_PATHS.login);
  });
});

/** What the store holds after a reload: a stored token, not yet confirmed by `Auth/me`. */
function reloadWithToken(accessToken: string) {
  useSessionStore.setState({ session: null, pending: { accessToken, expiresAt: null } });
}

describe('session restore after a reload (GET Auth/me)', () => {
  it('confirms the stored token, then opens the requested page', async () => {
    reloadWithToken('mock-token-u-parent');
    renderWithRouter(routes, ROUTE_PATHS.parentChildren);

    expect(await screen.findByText('جارٍ التحقق من الجلسة…')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: 'أطفالي' })).toBeInTheDocument();
    expect(useSessionStore.getState().session?.user).toMatchObject({
      id: 'u-parent',
      role: 'Parent',
    });
  });

  it('signs out and shows login when the stored token is rejected (401)', async () => {
    reloadWithToken('expired-or-invalid');
    const { router } = renderWithRouter(routes, ROUTE_PATHS.parentChildren);

    expect(await screen.findByRole('heading', { name: 'أهلاً بعودتك!' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(ROUTE_PATHS.login);
    expect(useSessionStore.getState()).toMatchObject({ session: null, pending: null });
  });

  it('uses the role from Auth/me for direct navigation to another area', async () => {
    reloadWithToken('mock-token-u-parent');
    const { router } = renderWithRouter(routes, getAreaPaths('Admin').dashboard);

    expect(
      await screen.findByText('غير مصرّح لك بالوصول', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(ROUTE_PATHS.unauthorized);
  });

  it('keeps the token and offers a retry when Auth/me fails for another reason', async () => {
    let calls = 0;
    server.use(
      http.get(apiUrl('Auth/me'), () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ message: 'unavailable' }, { status: 503 })
          : HttpResponse.json({ id: 'u-parent', fullName: 'محمد أحمد', roles: ['ولي أمر'] });
      }),
    );
    reloadWithToken('mock-token-u-parent');
    renderWithRouter(routes, ROUTE_PATHS.parentChildren);

    expect(await screen.findByText('تعذّر التحقق من الجلسة')).toBeInTheDocument();
    expect(useSessionStore.getState().pending).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'إعادة المحاولة' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'أطفالي' })).toBeInTheDocument();
  }, 15_000);
});

describe('role area routing', () => {
  it('redirects /parent to /parent/dashboard', async () => {
    const router = renderAt(ROUTE_PATHS.parentRoot);

    expect(await screen.findByRole('heading', { level: 1, name: /محمد أحمد/ })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(ROUTE_PATHS.parentDashboard);
  });

  it('renders parent navigation with the dashboard marked active', async () => {
    renderAt(ROUTE_PATHS.parentDashboard);
    await screen.findByRole('heading', { level: 1, name: /محمد أحمد/ });

    const [desktopNav] = screen.getAllByRole('navigation', { name: 'القائمة الرئيسية' });
    if (!desktopNav) throw new Error('navigation not found');
    expect(within(desktopNav).getByRole('link', { name: 'الرئيسية' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('renders /parent/children with "أطفالي" marked active', async () => {
    renderAt(ROUTE_PATHS.parentChildren);

    expect(await screen.findByRole('heading', { level: 1, name: 'أطفالي' })).toBeInTheDocument();
    const [desktopNav] = screen.getAllByRole('navigation', { name: 'القائمة الرئيسية' });
    if (!desktopNav) throw new Error('navigation not found');
    expect(within(desktopNav).getByRole('link', { name: 'أطفالي' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(desktopNav).getByRole('link', { name: 'الرئيسية' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('links every parent sidebar item to a real route (no unavailable items)', async () => {
    renderAt(ROUTE_PATHS.parentDashboard);
    await screen.findByRole('heading', { level: 1, name: /محمد أحمد/ });

    const [desktopNav] = screen.getAllByRole('navigation', { name: 'القائمة الرئيسية' });
    if (!desktopNav) throw new Error('navigation not found');
    const hrefs = within(desktopNav)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    const paths = getAreaPaths('Parent');
    // Client revision 2026-12-10: no reports tab for the parent.
    expect(hrefs).toEqual([paths.dashboard, paths.children, paths.messages]);
    expect(within(desktopNav).queryByText('قريباً')).not.toBeInTheDocument();
  });

  it('shows the Early Steps logo and name but no notifications icon in the parent area', async () => {
    renderAt(ROUTE_PATHS.parentDashboard);
    await screen.findByRole('heading', { level: 1, name: /محمد أحمد/ });

    // Client request 2026-12-12: the parent sees the project name and logo too.
    expect(screen.getAllByText('Early Steps').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'الإشعارات (قريباً)' })).not.toBeInTheDocument();
  });

  it.each(['Teacher', 'Specialist'] as const)(
    'keeps the logo but no notifications icon for the %s',
    async (role) => {
      renderAt(getAreaPaths(role).dashboard);
      await screen.findAllByRole('navigation', { name: 'القائمة الرئيسية' });

      expect(screen.getAllByText('Early Steps').length).toBeGreaterThan(0);
      expect(screen.queryByRole('button', { name: /الإشعارات/ })).not.toBeInTheDocument();
    },
  );

  it.each(['Teacher'] as const)('lists no reports in the %s sidebar', async (role) => {
    renderAt(getAreaPaths(role).dashboard);
    const [desktopNav] = await screen.findAllByRole('navigation', { name: 'القائمة الرئيسية' });
    if (!desktopNav) throw new Error('navigation not found');

    expect(within(desktopNav).queryByRole('link', { name: /التقارير/ })).not.toBeInTheDocument();
  });

  it('lists reports in the Admin sidebar (read-only, client revision 2026-12-10)', async () => {
    renderAt(getAreaPaths('Admin').dashboard);
    const [desktopNav] = await screen.findAllByRole('navigation', { name: 'القائمة الرئيسية' });
    if (!desktopNav) throw new Error('navigation not found');

    expect(within(desktopNav).getByRole('link', { name: 'التقارير' })).toHaveAttribute(
      'href',
      getAreaPaths('Admin').reports,
    );
  });

  it('lists reports in the Specialist sidebar again (latest client request)', async () => {
    renderAt(getAreaPaths('Specialist').dashboard);
    const [desktopNav] = await screen.findAllByRole('navigation', { name: 'القائمة الرئيسية' });
    if (!desktopNav) throw new Error('navigation not found');

    expect(within(desktopNav).getByRole('link', { name: 'التقارير' })).toHaveAttribute(
      'href',
      getAreaPaths('Specialist').reports,
    );
  });

  it('opens the Specialist report pages', async () => {
    const router = renderAt(getAreaPaths('Specialist').reportCreate);

    expect(await screen.findByRole('heading', { name: 'إنشاء تقرير جديد' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(getAreaPaths('Specialist').reportCreate);
  });

  it('lists no children entry in the admin sidebar (children are reached via assignment)', async () => {
    renderAt(getAreaPaths('Admin').dashboard);
    const [desktopNav] = await screen.findAllByRole('navigation', { name: 'القائمة الرئيسية' });
    if (!desktopNav) throw new Error('navigation not found');

    expect(within(desktopNav).queryByRole('link', { name: 'الأطفال' })).not.toBeInTheDocument();
    expect(within(desktopNav).getByRole('link', { name: 'إسناد الأخصائيين' })).toBeInTheDocument();
  });

  it('sends the old Teacher report links back to the dashboard', async () => {
    const router = renderAt(`${getAreaPaths('Teacher').reports}/r-1`);

    await screen.findAllByRole('navigation', { name: 'القائمة الرئيسية' });
    expect(router.state.location.pathname).toBe(getAreaPaths('Teacher').dashboard);
  });

  it("opens the Parent's read-only reports again (client revision 2026-11)", async () => {
    const router = renderAt(getAreaPaths('Parent').reports);
    const [desktopNav] = await screen.findAllByRole('navigation', { name: 'القائمة الرئيسية' });
    if (!desktopNav) throw new Error('navigation not found');

    // No reports tab in the parent's sidebar (client revision 2026-12-10); the page itself stays.
    expect(within(desktopNav).queryByRole('link', { name: 'التقارير' })).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe(getAreaPaths('Parent').reports);
    expect(screen.queryByRole('link', { name: /تقرير جديد|إنشاء تقرير/ })).not.toBeInTheDocument();
  });

  it('opens «تغيير كلمة المرور» from the account menu (click the name or avatar)', async () => {
    renderAt(getAreaPaths('Parent').dashboard);
    const [account] = await screen.findAllByRole('button', { name: /قائمة الحساب/ });
    if (!account) throw new Error('account menu not found');
    expect(account).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(account);
    expect(account).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: 'تسجيل الخروج' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'تغيير كلمة المرور' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    expect(await screen.findByRole('dialog', { name: 'تغيير كلمة المرور' })).toBeInTheDocument();
  });

  it.each([
    ['Teacher', '/teacher'],
    ['Specialist', '/specialist'],
    ['Admin', '/admin'],
  ] as const)('redirects the %s area root to its dashboard', async (role, root) => {
    const router = renderAt(root);

    await screen.findAllByRole('navigation', { name: 'القائمة الرئيسية' });
    expect(router.state.location.pathname).toBe(getAreaPaths(role).dashboard);
  });

  it('renders the super admin panel with a single nav item', async () => {
    renderAt(ROUTE_PATHS.superAdmin);

    const [desktopNav] = await screen.findAllByRole('navigation', { name: 'القائمة الرئيسية' });
    if (!desktopNav) throw new Error('navigation not found');
    expect(within(desktopNav).getAllByRole('link')).toHaveLength(1);
  });
});

describe('teacher child view (client revision 2026-10)', () => {
  const YOUSEF = 'c0000000-0000-4000-8000-000000000001';

  it.each([
    ['notes', getAreaPaths('Teacher').childNotes(YOUSEF)],
    ['plan', getAreaPaths('Teacher').childPlans(YOUSEF)],
  ])('redirects the old teacher %s link to the plan-focused child page', async (_name, path) => {
    const router = renderAt(path);

    // The child file opens on its plan tab (client revision 2026-12-11: plan / notes / answers).
    expect(await screen.findByRole('tab', { name: 'الخطة التدريبية' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(router.state.location.pathname).toBe(getAreaPaths('Teacher').childProfile(YOUSEF));
  });
});

describe('no demo games outside mock mode', () => {
  it('has no practice games route or nav item (games come only from the training plan)', async () => {
    const router = renderAt(getAreaPaths('Parent').games);

    expect(await screen.findByText(/الصفحة غير موجودة|غير موجودة/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(getAreaPaths('Parent').games);
    const [nav] = screen.queryAllByRole('navigation', { name: 'القائمة الرئيسية' });
    if (nav) expect(within(nav).queryByRole('link', { name: 'الألعاب' })).not.toBeInTheDocument();
  });
});
