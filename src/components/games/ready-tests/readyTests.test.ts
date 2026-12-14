import { LEARNING_DOMAINS } from '../learning';

import { READY_TESTS, readyTestFor, readyTestsFor } from './readyTests';

/** Client request 2026-12-12: no test questions in the frontend code. */
describe('READY_TESTS', () => {
  it('holds no tests: tests come from the server only', () => {
    expect(READY_TESTS).toEqual([]);
    for (const domain of LEARNING_DOMAINS) expect(readyTestsFor(domain)).toEqual([]);
    expect(readyTestsFor(null)).toEqual([]);
    expect(readyTestFor('letters-test-1')).toBeNull();
  });
});
