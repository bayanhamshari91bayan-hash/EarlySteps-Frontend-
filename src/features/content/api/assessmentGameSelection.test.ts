import {
  clearAssessmentGames,
  readAssessmentGames,
  setAssessmentGame,
} from './assessmentGameSelection';

describe('assessmentGameSelection (this browser only)', () => {
  beforeEach(() => {
    clearAssessmentGames();
  });

  it('adds and removes games and keeps them after a re-read', () => {
    expect(readAssessmentGames().size).toBe(0);
    setAssessmentGame('number-workshop', true);
    setAssessmentGame('balance-scale', true);
    expect([...readAssessmentGames()].sort()).toEqual(['balance-scale', 'number-workshop']);
    setAssessmentGame('number-workshop', false);
    expect([...readAssessmentGames()]).toEqual(['balance-scale']);
  });

  it('ignores a damaged stored value', () => {
    setAssessmentGame('number-workshop', true);
    const stored = Object.keys(localStorage).find((key) =>
      key.startsWith('early-step.assessment-games.v1:'),
    );
    localStorage.setItem(stored ?? '', '{bad');
    expect(readAssessmentGames().size).toBe(0);
  });
});
