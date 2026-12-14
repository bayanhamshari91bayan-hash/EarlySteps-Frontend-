import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { RoundLogContext, type RecordRound } from '@/components/games/shared/roundLog';

import { MathBalance } from './MathBalance';

describe('MathBalance — one attempt per balance (client revision 2026-12-12)', () => {
  it('records each pan when «تم» is pressed, right or not, then finishes', async () => {
    const onComplete = vi.fn();
    const record = vi.fn<RecordRound>();
    render(
      <RoundLogContext.Provider value={record}>
        <MathBalance level="easy" mode="training" onComplete={onComplete} random={() => 0} />
      </RoundLogContext.Provider>,
    );
    // Round 1: the other pan weighs 4 — add the 4 block.
    await userEvent.click(screen.getByRole('button', { name: 'مكعب 4' }));
    await userEvent.click(screen.getByRole('button', { name: 'تم' }));
    // Rounds 2–4: pressed empty, each is recorded and the game moves on.
    for (let round = 0; round < 3; round += 1) {
      await userEvent.click(screen.getByRole('button', { name: 'تم' }));
    }
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1);
    });
    const rounds = record.mock.calls.map((call) => call[0]);
    expect(rounds).toHaveLength(4);
    expect(rounds[0]).toEqual({
      prompt: 'وازن الميزان: الكفة الأخرى 4 = 4',
      childAnswer: '4 = 4',
      correctAnswer: '4',
      isCorrect: true,
      attempts: 1,
    });
    expect(rounds[1]).toMatchObject({ childAnswer: 'فارغة', isCorrect: false, attempts: 1 });
    expect(screen.queryByText(/أثقل/)).not.toBeInTheDocument();
    expect(onComplete.mock.calls[0]?.[0]).toEqual([{ label: 'الإجابات الصحيحة', value: '1 من 4' }]);
  });
});
