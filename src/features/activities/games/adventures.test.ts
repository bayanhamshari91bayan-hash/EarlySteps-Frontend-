import { DIFFICULTIES } from '@/components/games/real/types';
import { solve } from '@/components/games/arcade/solve.testHelper';
import { GAME_IDS } from '../data/games';
import { adventures } from './adventures';
for (const id of GAME_IDS)
  it.each(DIFFICULTIES)(id + ' has solvable missions at %s', (level) => {
    const stages = adventures(id, level);
    expect(stages.length).toBeGreaterThan(0);
    stages.forEach(solve);
  });
