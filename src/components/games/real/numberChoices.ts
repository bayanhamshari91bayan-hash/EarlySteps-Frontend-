import { shuffle } from './shuffle';

/**
 * `count` distinct whole-number answer cards around `answer` (never below 0), the answer
 * included, shuffled with the injectable `random`.
 */
export function numberChoices(answer: number, count: number, random: () => number): number[] {
  const values = [answer];
  for (let step = 1; values.length < count; step += 1) {
    for (const candidate of [answer + step, answer - step]) {
      if (candidate >= 0 && values.length < count) values.push(candidate);
    }
  }
  return shuffle(values, random);
}
