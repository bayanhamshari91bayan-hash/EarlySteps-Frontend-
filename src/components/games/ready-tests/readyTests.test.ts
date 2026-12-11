import { LEARNING_DOMAINS } from '../learning';

import { READY_TESTS, readyTestsFor } from './readyTests';

/** Same rules as the backend's `ValidateOptionsForType`, so the tests can be saved there later. */
describe('READY_TESTS', () => {
  it('gives every game group two tests with one question of each type', () => {
    for (const domain of LEARNING_DOMAINS) {
      const tests = readyTestsFor(domain);
      expect(tests).toHaveLength(2);
      for (const test of tests)
        expect(test.questions.map((question) => question.type).sort()).toEqual([
          'MultiSelect',
          'Sequence',
          'SingleChoice',
        ]);
    }
    expect(readyTestsFor(null)).toEqual([]);
  });

  it('has unique slugs in the backend slug format', () => {
    const slugs = READY_TESTS.map((test) => test.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it('follows the backend option rules of each question type', () => {
    for (const question of READY_TESTS.flatMap((test) => test.questions)) {
      expect(question.options.length).toBeGreaterThanOrEqual(2);
      const correct = question.options.filter((option) => option.isCorrect).length;
      if (question.type === 'SingleChoice') expect(correct).toBe(1);
      if (question.type === 'MultiSelect') expect(correct).toBeGreaterThanOrEqual(2);
      if (question.type === 'Sequence')
        expect(question.options.map((option) => option.correctOrder).sort()).toEqual(
          question.options.map((_, index) => index + 1),
        );
    }
  });
});
