import type * as Env from '@/config/env';

import { getNavigation } from './areaNavigation';

vi.mock('@/config/env', async (importOriginal) => ({
  ...(await importOriginal<typeof Env>()),
  showPracticeCatalogs: true,
}));

describe('area navigation', () => {
  it.each(['Parent', 'Teacher', 'Specialist'] as const)(
    'gives the %s no standalone Tests or Games tab, even in mock mode',
    (role) => {
      const labels = getNavigation(role).map((item) => item.label);
      expect(labels).not.toContain('الاختبارات');
      expect(labels).not.toContain('الألعاب');
      expect(labels).toContain('الرسائل');
    },
  );

  it('gives the Admin no messages tab (client revision 2026-12-10)', () => {
    const labels = getNavigation('Admin').map((item) => item.label);
    expect(labels).not.toContain('الرسائل');
  });
});
