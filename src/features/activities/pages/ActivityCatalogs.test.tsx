import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { RoleAreaContext } from '@/hooks/useRoleArea';
import { renderInRouter } from '@/test/renderWithRouter';

import { ActivityCatalog } from '../components/ActivityCatalog';
import { GAMES } from '../data/games';

import { GamesCatalogPage } from './GamesCatalogPage';

describe('GamesCatalogPage', () => {
  it('links games to the current role area', () => {
    renderInRouter(
      <RoleAreaContext value="Teacher">
        <GamesCatalogPage />
      </RoleAreaContext>,
    );

    expect(screen.getAllByRole('article')).toHaveLength(GAMES.length);
    expect(screen.getByRole('link', { name: 'العب: فقّع البالون' })).toHaveAttribute(
      'href',
      '/teacher/games/balloon-pop/play?level=easy',
    );
  });

  it('shows the empty state for a category without items', async () => {
    renderInRouter(
      <ActivityCatalog
        kind="game"
        items={[
          {
            id: 'memory-match',
            title: 'مطابقة البطاقات',
            description: 'وصف',
            category: 'memory',
            emoji: '🧩',
            difficulty: 'easy',
            meta: [],
            playTo: '/parent/games/memory-match/play',
          },
        ]}
        banner={{ title: 'الألعاب', subtitle: 'وصف', eyebrow: 'ألعاب', tone: 'sunset' }}
        playLabel="العب"
        emptyIcon={null}
        emptyTitle="لا توجد ألعاب في هذا التصنيف"
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /الكتابة/ }));

    expect(screen.getByText('لا توجد ألعاب في هذا التصنيف')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('labels the content as practice and offers no fake assignment', () => {
    renderInRouter(
      <RoleAreaContext value="Specialist">
        <GamesCatalogPage />
      </RoleAreaContext>,
    );

    expect(screen.getByText(/تدريب — لا تُحفظ النتائج/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /تعيين/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'قائمة الأطفال' })).toHaveAttribute(
      'href',
      '/specialist/children',
    );
  });
});
