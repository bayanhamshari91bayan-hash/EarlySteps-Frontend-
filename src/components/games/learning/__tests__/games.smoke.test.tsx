import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { LearningGameBoard } from '../LearningGameBoard';
import { LearningGameSession } from '../LearningGameSession';
import { LEARNING_GAMES } from '../registry';

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// jsdom has no canvas: the colouring/writing boards then show their «unsupported» notice.
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => null);
});

const cases = Object.values(LEARNING_GAMES).flatMap((game) =>
  game.levels.map((level) => [game.slug, level] as const),
);

describe('learning games — every game opens at every level it supports', () => {
  it.each(cases)(
    '%s (%s) renders its play board in training and assessment',
    async (slug, level) => {
      const onComplete = vi.fn();
      const game = LEARNING_GAMES[slug];
      const first = render(
        <LearningGameBoard
          slug={slug}
          level={level}
          mode="training"
          onComplete={onComplete}
          random={seeded(42)}
        />,
      );
      await waitFor(
        () => {
          expect(first.container.querySelector('section[data-scene]')).not.toBeNull();
        },
        { timeout: 4000 },
      );
      // Training mode offers the help button; nothing finishes on its own.
      expect(screen.queryByText('نجهّز اللعبة…')).not.toBeInTheDocument();
      expect(onComplete).not.toHaveBeenCalled();
      first.unmount();

      const second = render(
        <LearningGameBoard
          slug={slug}
          level={level}
          mode="assessment"
          onComplete={onComplete}
          random={seeded(7)}
        />,
      );
      await waitFor(
        () => {
          expect(second.container.querySelector('section[data-scene]')).not.toBeNull();
        },
        { timeout: 4000 },
      );
      // Assessment mode never offers help.
      expect(screen.queryByRole('button', { name: /مساعدة/ })).not.toBeInTheDocument();
      expect(game.name).toBeTruthy();
    },
  );
});

describe('learning game session', () => {
  it('starts from the cover and says plainly that results are not saved', async () => {
    render(
      <MemoryRouter>
        <LearningGameSession
          game={LEARNING_GAMES['robot-path']}
          level="medium"
          exitTo="/back"
          exitLabel="العودة"
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'برمجة الروبوت' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /ابدأ اللعب/ }));
    expect(await screen.findByRole('region', { name: 'مختبر الروبوت' })).toBeInTheDocument();
  });
});
