import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ROUTE_PATHS } from '@/constants/routes';
import { renderWithRouter } from '@/test/renderWithRouter';

import { LandingPage } from './LandingPage';

function renderLanding() {
  return renderWithRouter([
    { path: ROUTE_PATHS.home, element: <LandingPage /> },
    { path: ROUTE_PATHS.login, element: <h1>صفحة الدخول</h1> },
    { path: ROUTE_PATHS.register, element: <h1>صفحة التسجيل</h1> },
  ]);
}

describe('LandingPage', () => {
  it('renders the hero, illustration and the sections', () => {
    renderLanding();

    expect(screen.getByRole('heading', { level: 1, name: 'اكتشف قدرات طفلك' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /أطفال يتعلّمون باللعب/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'كيف تعمل المنصة؟' })).toBeInTheDocument();
  });

  it('does not show fabricated statistics', () => {
    renderLanding();

    expect(screen.queryByText(/85%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/100%/)).not.toBeInTheDocument();
  });

  it('navigates to register from the primary hero CTA', async () => {
    renderLanding();

    await userEvent.click(screen.getByRole('link', { name: 'سجل مجاناً' }));

    expect(screen.getByRole('heading', { name: 'صفحة التسجيل' })).toBeInTheDocument();
  });

  it('has one login button (navbar) and one register button (hero)', async () => {
    renderLanding();
    expect(screen.getAllByRole('link', { name: 'سجل مجاناً' })).toHaveLength(1);
    const navLogin = screen.getByRole('link', { name: 'تسجيل الدخول' });

    await userEvent.click(navLogin);

    expect(screen.getByRole('heading', { name: 'صفحة الدخول' })).toBeInTheDocument();
  });
});
