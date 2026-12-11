import {
  buildAdventure,
  buildMission,
  LETTER_NAMES,
  lettersOf,
  similarLetters,
  WORDS,
  WORLD_IDS,
  type MissionSpec,
} from '../content';
import {
  doorPositions,
  EXIT_ZONE_END,
  letterSlots,
  placeLetters,
  platformsOf,
  PHYSICS,
  unreachablePlatforms,
  WORLD_WIDTH,
} from '../layout';
import { addMetrics, EMPTY_METRICS, feedbackFor, hintText, MissionRun } from '../mission';

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const LEVELS = ['easy', 'medium', 'hard'] as const;

describe('letter adventure — content', () => {
  it('writes every word with letters the game can name (correct Arabic letters, no diacritics)', () => {
    for (const world of WORLD_IDS) {
      for (const level of LEVELS) {
        const words = WORDS[world][level];
        expect(words.length).toBeGreaterThanOrEqual(2);
        for (const entry of words) {
          const letters = lettersOf(entry.word);
          expect(letters.join('')).toBe(entry.word);
          for (const letter of letters) expect(LETTER_NAMES[letter]).toBeTruthy();
          if (level === 'hard') {
            expect(entry.exit?.options).toContain(entry.exit?.correct);
          }
        }
      }
    }
  });

  it('builds two words per world, starting from the chosen world (difficulty independent of the world)', () => {
    const fromSpace = buildAdventure('easy', 'space', seeded(3));
    expect(fromSpace).toHaveLength(6);
    expect(fromSpace.map((m) => m.world)).toEqual([
      'space',
      'space',
      'garden',
      'garden',
      'school',
      'school',
    ]);
    const hardGarden = buildAdventure('hard', 'garden', seeded(3));
    expect(hardGarden.every((m) => m.difficulty === 'hard' && m.kind === 'clue')).toBe(true);
    expect(new Set(hardGarden.map((m) => m.id)).size).toBe(6);
  });

  it('shapes the easy level: full word, faded guide letters, ordered letters, one clear distractor', () => {
    for (const mission of buildAdventure('easy', 'garden', seeded(11))) {
      expect(mission.kind).toBe('build');
      expect(mission.showGhost && mission.orderedPlacement).toBe(true);
      expect(mission.hideWord).toBe(false);
      expect(mission.letterScale).toBeGreaterThan(1);
      expect(mission.distractors).toHaveLength(1);
      expect(mission.letters).not.toContain(mission.distractors[0]);
    }
  });

  it('shapes the medium level: similar-letter distractors and missing-letter challenges', () => {
    const missions = buildAdventure('medium', 'school', seeded(5));
    expect(missions.filter((m) => m.kind === 'missing').length).toBe(3);
    for (const mission of missions) {
      expect(mission.distractors).toHaveLength(2);
      for (const distractor of mission.distractors)
        expect(mission.letters).not.toContain(distractor);
      if (mission.kind === 'missing') {
        const missing = mission.given.filter((given) => !given).length;
        expect(missing).toBeGreaterThanOrEqual(1);
        expect(missing).toBeLessThan(mission.letters.length);
      }
    }
    expect(similarLetters('ت')).toEqual(expect.arrayContaining(['ب', 'ث', 'ن', 'ي']));
  });

  it('shapes the hard level: hidden word, reading clue, three signed doors', () => {
    const mission = buildMission(
      'space',
      'hard',
      WORDS.space.hard[1] ?? { word: 'تلسكوب', picture: 'telescope', clue: '' },
      0,
      seeded(2),
    );
    expect(mission.kind).toBe('clue');
    expect(mission.hideWord).toBe(true);
    expect(mission.instruction).toContain(mission.clue);
    expect(mission.exit?.options).toHaveLength(3);
    expect(mission.distractors).toHaveLength(3);
  });
});

function spec(word: string, overrides: Partial<MissionSpec> = {}): MissionSpec {
  return {
    ...buildMission('garden', 'medium', { word, picture: 'book', clue: '' }, 0, seeded(1)),
    given: lettersOf(word).map(() => false),
    ...overrides,
  };
}

describe('letter adventure — mission rules', () => {
  it('accepts letters only in reading order and completes the word', () => {
    const run = new MissionRun(spec('كتاب'));
    expect(run.nextLetter).toBe('ك');
    expect(run.collect('ت')).toEqual({ kind: 'out-of-order', expected: 'ك' });
    expect(run.collect('ك')).toEqual({
      kind: 'correct',
      index: 0,
      complete: false,
    });
    expect(run.collect('ث')).toEqual({
      kind: 'wrong',
      expected: 'ت',
      similar: true,
    });
    expect(run.collect('ت').kind).toBe('correct');
    expect(run.collect('ا').kind).toBe('correct');
    expect(run.wordComplete).toBe(false);
    expect(run.collect('ب')).toEqual({
      kind: 'correct',
      index: 3,
      complete: true,
    });
    expect(run.wordComplete).toBe(true);
    expect(run.collect('ب')).toEqual({ kind: 'ignored' });
    expect(run.measures).toEqual({
      ...EMPTY_METRICS,
      correctLetters: 4,
      incorrectLetters: 2,
      wordsCompleted: 1,
      attempts: 6,
    });
  });

  it('handles a word with a repeated letter (كوكب)', () => {
    const run = new MissionRun(spec('كوكب'));
    for (const letter of ['ك', 'و', 'ك', 'ب']) expect(run.collect(letter).kind).toBe('correct');
    expect(run.wordComplete).toBe(true);
  });

  it('only asks for the missing letters in a missing-letter challenge', () => {
    const run = new MissionRun(spec('دفتر', { kind: 'missing', given: [true, false, true, true] }));
    expect(run.nextLetter).toBe('ف');
    expect(run.slots.map((slot) => slot.filled)).toEqual([true, false, true, true]);
    expect(run.collect('ق')).toEqual({
      kind: 'wrong',
      expected: 'ف',
      similar: true,
    });
    expect(run.collect('ف')).toEqual({
      kind: 'correct',
      index: 1,
      complete: true,
    });
  });

  it('keeps the door locked until the word is complete, then checks the reading challenge', () => {
    const exit = {
      prompt: 'ادخل الباب الذي نرصد منه النجوم.',
      correct: 'المرصد',
      options: ['المرصد', 'المطعم', 'الملعب'],
    };
    const run = new MissionRun(spec('نجم', { exit }));
    expect(run.chooseDoor('المرصد')).toBe('locked');
    for (const letter of ['ن', 'ج', 'م']) run.collect(letter);
    expect(run.chooseDoor('المطعم')).toBe('wrong');
    expect(run.finished).toBe(false);
    expect(run.chooseDoor('المرصد')).toBe('correct');
    expect(run.finished).toBe(true);
    expect(run.measures.wrongDoors).toBe(1);
  });

  it('counts hints and adds measures across missions', () => {
    const run = new MissionRun(spec('قلم'));
    run.useHint();
    run.useHint();
    expect(run.measures.hintsUsed).toBe(2);
    expect(
      addMetrics(run.measures, {
        ...EMPTY_METRICS,
        hintsUsed: 1,
        wordsCompleted: 1,
      }),
    ).toMatchObject({ hintsUsed: 3, wordsCompleted: 1 });
  });

  it('gives gentle feedback: training explains the dots and the order, assessment never reveals the answer', () => {
    expect(feedbackFor({ kind: 'wrong', expected: 'ت', similar: true }, 'ث', 'training')).toBe(
      'هذا حرف «ث» (ثاء): ثلاث نقاط فوقه. نبحث عن «ت» (تاء): نقطتان فوقه.',
    );
    expect(feedbackFor({ kind: 'out-of-order', expected: 'ك' }, 'ت', 'training')).toContain(
      'أولًا',
    );
    const assessment = feedbackFor(
      { kind: 'wrong', expected: 'ت', similar: true },
      'ث',
      'assessment',
    );
    expect(assessment).not.toContain('ت»');
    expect(hintText(1, 'ب')).toContain('نقطة واحدة تحته');
    expect(hintText(3, 'ب')).toContain('التقطه');
  });
});

describe('letter adventure — layouts', () => {
  it('makes every platform of every world reachable with a normal jump', () => {
    expect(PHYSICS.jumpHeight).toBeGreaterThan(180);
    for (const world of WORLD_IDS) expect(unreachablePlatforms(world)).toEqual([]);
  });

  it('keeps platforms and letters inside the world and out of the exit area', () => {
    for (const world of WORLD_IDS) {
      for (const platform of platformsOf(world)) {
        expect(platform.x - platform.width / 2).toBeGreaterThan(EXIT_ZONE_END);
        expect(platform.x + platform.width / 2).toBeLessThan(WORLD_WIDTH);
      }
      const { ground, raised } = letterSlots(world);
      for (const slot of [...ground, ...raised]) expect(slot.x).toBeGreaterThan(EXIT_ZONE_END);
    }
    expect(doorPositions(3).every((x) => x < EXIT_ZONE_END)).toBe(true);
  });

  it('places easy letters in reading order from the start towards the door', () => {
    for (let seed = 1; seed < 8; seed += 1) {
      const mission = buildMission(
        'garden',
        'easy',
        { word: 'شمس', picture: 'sun', clue: '' },
        0,
        seeded(seed),
      );
      const placed = placeLetters(mission, seeded(seed));
      const word = placed.filter((item) => item.index !== null);
      expect(word.map((item) => item.letter).join('')).toBe('شمس');
      const xs = word.map((item) => item.x);
      expect([...xs].sort((a, b) => b - a)).toEqual(xs);
      expect(placed).toHaveLength(4);
    }
  });

  it('places every needed letter and each distractor at its own spot (medium and hard)', () => {
    for (const level of ['medium', 'hard'] as const) {
      for (const mission of buildAdventure(level, 'garden', seeded(9))) {
        const placed = placeLetters(mission, seeded(4));
        const needed = mission.letters.filter((_, i) => !mission.given[i]).length;
        expect(placed).toHaveLength(needed + mission.distractors.length);
        expect(new Set(placed.map((item) => `${String(item.x)}:${String(item.y)}`)).size).toBe(
          placed.length,
        );
      }
    }
  });
});
