import { REAL_GAME_SLUGS, DIFFICULTIES } from '../real/types';
import { Run, boards, ordered, planMission } from './missions';

import { solve } from './solve.testHelper';
for (const id of REAL_GAME_SLUGS)
  it.each(DIFFICULTIES)(id + ' is solvable at %s', (d) => {
    const stages = boards(id, d);
    expect(stages.length).toBeGreaterThan(0);
    stages.forEach(solve);
  });
it('retains repeated letters and ignores repeated collection of the same piece', () => {
  const run = new Run(ordered('', ['ب', 'ا', 'ب']));
  const a = run.mission.items.find((i) => i.label === 'ا'),
    b = run.mission.items.find((i) => i.label === 'ب');
  if (!a || !b) throw new Error('pieces missing');
  run.choose(a);
  run.choose(b);
  run.choose(b);
  expect(run.mistakes).toBe(1);
  expect(run.points).toBe(1);
  solve(run.mission);
});
it('never scores a plan option locally', () => {
  const run = new Run(
    planMission({
      id: 'q',
      type: 'SingleChoice',
      text: '',
      imageUrl: null,
      options: [{ id: 'opaque', text: 'x', imageUrl: null }],
    }),
  );
  for (const item of run.mission.items) run.choose(item);
  expect(run.points).toBe(0);
  expect(run.done).toBe(false);
  expect(run.mistakes).toBe(0);
});
