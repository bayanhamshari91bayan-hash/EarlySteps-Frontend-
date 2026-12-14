import { withLevel } from '@/features/content/components/gameSlug';

import { describeGame } from '@/components/games/catalog';
import {
  fixedLevel,
  LEARNING_GAME_LIST,
  LEARNING_GAMES,
  levelFor,
  levelForAge,
  resolveLearningGame,
  supportedLevel,
} from '../registry';
import { LEARNING_GAME_SLUGS } from '../types';

describe('learning games — registry', () => {
  it('has the 35 original games plus the «مغامرة الحروف» prototype, all unique', () => {
    // + the three number games (2026-12-12) after the prototype.
    expect(LEARNING_GAME_SLUGS).toHaveLength(39);
    expect(new Set(LEARNING_GAME_SLUGS).size).toBe(39);
    // The original 35 are unchanged and keep their order; the prototype is appended last.
    expect(LEARNING_GAME_SLUGS.slice(0, 35)).not.toContain('letter-adventure');
    expect(LEARNING_GAME_SLUGS[35]).toBe('letter-adventure');
    expect(LEARNING_GAME_SLUGS.slice(36)).toEqual([
      'number-stars',
      'sticks-addition',
      'robot-charge',
    ]);
    const original = LEARNING_GAME_SLUGS.slice(0, 35).map((slug) => LEARNING_GAMES[slug]);
    const domains = original.reduce<Record<string, number>>((count, game) => {
      count[game.domain] = (count[game.domain] ?? 0) + 1;
      return count;
    }, {});
    expect(domains).toEqual({ letters: 9, reading: 6, math: 10, thinking: 10 });
    expect(LEARNING_GAMES['letter-adventure'].domain).toBe('letters');
    expect(resolveLearningGame('letter-adventure-hard')?.slug).toBe('letter-adventure');
  });

  it('offers only the client list (2026-12-09); hidden games still resolve for saved activities', () => {
    expect(LEARNING_GAME_LIST.map((game) => game.name)).toEqual([
      'مرسم الحروف',
      'دفتر التتبّع',
      'لوح الكتابة',
      'خيوط الحروف',
      'الحرف الضائع',
      'سلال الحروف',
      'أشكال الحرف',
      'مصنع الكلمات',
      'مغامرة الحروف',
      'استمع وطابق',
      'ورشة الأرقام',
      'عدّ ووصّل',
      'الميزان العجيب',
      'جسر الأرقام',
      'خط الأعداد',
      'مطعم الكسور',
      'بنّاء الأشكال',
      'نجوم الأرقام',
      'عيدان الجمع',
      'شحن الروبوت',
      'أوجد الاختلاف',
      'رفّ الذاكرة',
      'برمجة الروبوت',
      'دوّار الأشكال',
      'صناديق التصنيف',
    ]);
    expect(resolveLearningGame('clock-master-easy')?.slug).toBe('clock-master');
  });

  it('gives every game a name, objective, mechanic and at least one level', () => {
    for (const game of Object.values(LEARNING_GAMES)) {
      expect(game.name.length).toBeGreaterThan(2);
      expect(game.objective.length).toBeGreaterThan(10);
      expect(game.mechanic.length).toBeGreaterThan(5);
      expect(game.levels.length).toBeGreaterThan(0);
    }
  });

  it('resolves a saved slug with or without a suffix, longest slug first', () => {
    expect(resolveLearningGame('letter-tracing')?.slug).toBe('letter-tracing');
    expect(resolveLearningGame('Letter-Tracing-easy-2')?.slug).toBe('letter-tracing');
    expect(resolveLearningGame('number-tracing-1')?.slug).toBe('number-tracing');
    expect(resolveLearningGame('letter-tracingx')).toBeNull();
    expect(resolveLearningGame('memory-pairs')).toBeNull();
    expect(resolveLearningGame(null)).toBeNull();
  });

  it('reads the Admin’s fixed level from the slug', () => {
    expect(fixedLevel('letter-tracing-easy', 'letter-tracing')).toBe('easy');
    expect(fixedLevel('letter-tracing-hard-3', 'letter-tracing')).toBe('hard');
    expect(fixedLevel('letter-tracing-2', 'letter-tracing')).toBeNull();
    expect(fixedLevel('letter-tracing', 'letter-tracing')).toBeNull();
  });

  it('maps ages to the three levels and never plays a level the game does not fit', () => {
    expect(levelForAge(4)).toBe('easy');
    expect(levelForAge(5)).toBe('easy');
    expect(levelForAge(6)).toBe('medium');
    expect(levelForAge(8)).toBe('hard');
    expect(levelForAge(null)).toBe('easy');
    const pizza = LEARNING_GAMES['fraction-pizza'];
    expect(supportedLevel(pizza, 'easy')).toBe('medium');
    expect(levelFor(pizza, 'fraction-pizza', 4)).toBe('medium');
    expect(levelFor(LEARNING_GAMES['letter-coloring'], 'letter-coloring', 9)).toBe('medium');
    expect(levelFor(LEARNING_GAMES['letter-tracing'], 'letter-tracing-easy', 9)).toBe('easy');
  });

  it('describes learning games for the specialist and admin screens', () => {
    const summary = describeGame('robot-path-hard');
    expect(summary?.name).toBe('برمجة الروبوت');
    expect(summary?.fixedLevel).toBe('hard');
    expect(describeGame('unknown-thing')).toBeNull();
  });
});

describe('withLevel (admin slug helper)', () => {
  it('adds, replaces and removes the level while keeping other suffixes', () => {
    expect(withLevel('letter-tracing', 'letter-tracing', 'easy')).toBe('letter-tracing-easy');
    expect(withLevel('letter-tracing-2', 'letter-tracing', 'hard')).toBe('letter-tracing-hard-2');
    expect(withLevel('letter-tracing-easy-2', 'letter-tracing', 'medium')).toBe(
      'letter-tracing-medium-2',
    );
    expect(withLevel('letter-tracing-easy-2', 'letter-tracing', null)).toBe('letter-tracing-2');
  });
});
