import { letterByChar } from './letters';

const TATWEEL = 'ـ';

/** Whether a character joins the letter after it (alif forms, ة, ء and ا د ذ ر ز و never do). */
export function joinsNext(char: string | undefined): boolean {
  if (!char) return false;
  return letterByChar(char)?.joinsNext ?? false;
}

/**
 * A word split around a gap, shaped as it would look joined: the part before the gap ends with a
 * tatweel when its last letter joins forward, and the part after starts with one when the missing
 * letter joins forward. «كتاب» without ت → «كـ» [ ] «ـاب».
 */
export function splitAroundGap(
  letters: readonly string[],
  index: number,
): { before: string; after: string } {
  const head = letters.slice(0, index);
  const tail = letters.slice(index + 1);
  const last = head[head.length - 1];
  const missing = letters[index];
  return {
    before: head.join('') + (head.length > 0 && joinsNext(last) ? TATWEEL : ''),
    after: (tail.length > 0 && joinsNext(missing) ? TATWEEL : '') + tail.join(''),
  };
}
