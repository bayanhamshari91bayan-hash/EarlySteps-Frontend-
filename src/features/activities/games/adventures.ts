import type { GameId } from '../data/games';
import type { Difficulty } from '@/components/games/real/types';
import { ordered, pairs, shuffle, type Mission } from '@/components/games/arcade/missions';
import { BALLOON_ROUNDS } from './balloon-pop/content';
import { COLOR_PADS, COLOR_MEMORY_LEVELS } from './color-memory/content';
import { LISTEN_ROUNDS } from './listen-choose/content';
import { MEMORY_PAIRS } from './memory-match/content';
import { MISSING_NUMBER_ROUNDS } from './missing-numbers/content';
import { PATTERN_ROUNDS } from './pattern-logic/content';
import { SENTENCE_ROUNDS } from './sentence-builder/content';
import { SPOT_LEVELS } from './spot-it/content';
import { STORIES } from './story-sequence/content';
import { WORD_READING_ROUNDS } from './word-reading/content';
import { SCRAMBLE_ROUNDS } from './word-scramble/content';
function find(story: string, values: readonly string[], answer: string): Mission {
  return {
    mode: 'hunt',
    story,
    goal: 1,
    items: shuffle(
      values.map((label, i) => ({ id: String(i), label, group: label === answer ? 'yes' : 'no' })),
    ),
  };
}
export function adventures(id: GameId, d: Difficulty): Mission[] {
  const n = d === 'easy' ? 2 : d === 'medium' ? 4 : 6;
  switch (id) {
    case 'memory-match':
      return [2, n].map((count) =>
        pairs(
          'غص إلى اللآلئ وافتح صدفتين متشابهتين.',
          shuffle(MEMORY_PAIRS)
            .slice(0, count)
            .map((p) => [p.word, p.word]),
        ),
      );
    case 'word-reading':
      return WORD_READING_ROUNDS.map((r) =>
        find('اجمع رسالة الغابة المكتوب عليها ' + r.word, r.options, r.answer),
      );
    case 'missing-numbers':
      return MISSING_NUMBER_ROUNDS.map((r) => ({
        ...find('أصلح الجسر بالعدد الناقص', r.options, r.answer),
        mode: 'repair',
        pattern: [r.sequence.map((v) => (v === null ? null : String(v)))],
      }));
    case 'sentence-builder':
      return SENTENCE_ROUNDS.map((r) =>
        ordered('اجمع الكلمات لتكتب رسالة مفهومة.', r.tokens, r.accepted),
      );
    case 'pattern-logic':
      return PATTERN_ROUNDS.map((r) => ({
        ...find(r.question, r.options, r.answer),
        mode: 'repair',
        pattern: r.grid,
        clue: r.explanation,
      }));
    case 'color-memory':
      return Array.from({ length: COLOR_MEMORY_LEVELS }, (_, i) => {
        const items = COLOR_PADS.slice(0, Math.min(4, n)).map((p) => ({
          id: p.id,
          label: p.symbol + ' ' + p.name,
        }));
        const seq = Array.from(
          { length: Math.min(i + 2, n + 1) },
          () => shuffle(items)[0]?.label ?? '',
        );
        return {
          mode: 'echo',
          story: 'راقب أضواء المرصد ثم شغّلها بالترتيب نفسه.',
          items,
          goal: seq.length,
          solutions: [seq],
        };
      });
    case 'listen-choose':
      return LISTEN_ROUNDS.map((r) => ({
        ...find(
          'اسمع النداء ثم اسبح إلى صاحبه.',
          r.options.map((o) => o.value),
          r.answer,
        ),
        mode: 'listen',
        clue: r.word,
      }));
    case 'balloon-pop':
      return BALLOON_ROUNDS.map((r) => ({
        ...find('حلّ العملية والتقط المنطاد المناسب', r.options, r.answer),
        pattern: [[r.expression]],
        clue: r.spoken,
      }));
    case 'word-scramble':
      return SCRAMBLE_ROUNDS.map((r) =>
        ordered('استخرج حروف الكلمة. ' + r.hint, r.tokens, r.accepted),
      );
    case 'story-sequence':
      return STORIES.map((r) =>
        ordered(
          'أعد أحداث الحكاية بالترتيب · ' + r.title,
          r.events.map((e) => e.text),
        ),
      );
    case 'spot-it':
      return SPOT_LEVELS.map((l) => {
        const count = Math.min(n, l.count);
        return {
          mode: 'hunt',
          story: 'ابحث بين الأشجار عن ' + l.target.name,
          goal: count,
          items: shuffle(
            [
              ...Array.from({ length: count }, () => l.target),
              ...l.distractors.slice(0, n + 1),
            ].map((v, i) => ({ id: String(i), label: v.name, group: i < count ? 'yes' : 'no' })),
          ),
        };
      });
  }
}
