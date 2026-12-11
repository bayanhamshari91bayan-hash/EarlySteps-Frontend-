import type { Difficulty } from '@/components/games/real/types';
import { pick, shuffle } from '@/components/games/learning/kit/random';

/**
 * «مغامرة الحروف» educational content: the three worlds, their words per difficulty, the
 * similar-letter groups used for distractors and the reading challenges of the hard level.
 * Product content only — no child data. Words are written without diacritics so every letter
 * the child collects is one Unicode code point.
 */

export const WORLD_IDS = ['garden', 'school', 'space'] as const;
export type WorldId = (typeof WORLD_IDS)[number];

export interface WorldInfo {
  id: WorldId;
  name: string;
  /** Short line under the world name on the map. */
  tagline: string;
}

export const WORLDS: Record<WorldId, WorldInfo> = {
  garden: {
    id: 'garden',
    name: 'الحديقة الملوّنة',
    tagline: 'منصات بسيطة وكلمات قصيرة',
  },
  school: {
    id: 'school',
    name: 'مغامرة المدرسة',
    tagline: 'حروف متشابهة وحروف ناقصة',
  },
  space: {
    id: 'space',
    name: 'مغامرة الفضاء',
    tagline: 'منصات متحركة وكلمات أطول',
  },
};

export const PICTURE_KEYS = [
  'door',
  'house',
  'sun',
  'tree',
  'flower',
  'apple',
  'garden',
  'orange',
  'umbrella',
  'pen',
  'board',
  'flag',
  'book',
  'notebook',
  'ruler',
  'school',
  'library',
  'bag',
  'star',
  'moon',
  'planet',
  'rocket',
  'spaceship',
  'engineer',
  'telescope',
] as const;
export type PictureKey = (typeof PICTURE_KEYS)[number];

export interface ExitChallenge {
  /** The written instruction the child reads (hard level, second step of the mission). */
  prompt: string;
  correct: string;
  options: readonly string[];
}

export interface WordEntry {
  word: string;
  picture: PictureKey;
  /** A one-sentence reading clue (the hard level shows it instead of the word). */
  clue: string;
  exit?: ExitChallenge;
}

type WordBank = Record<WorldId, Record<Difficulty, readonly WordEntry[]>>;

export const WORDS: WordBank = {
  garden: {
    easy: [
      { word: 'باب', picture: 'door', clue: 'نفتحه لندخل إلى البيت.' },
      { word: 'بيت', picture: 'house', clue: 'نسكن فيه مع عائلتنا.' },
      { word: 'شمس', picture: 'sun', clue: 'تضيء السماء في النهار.' },
    ],
    medium: [
      { word: 'شجرة', picture: 'tree', clue: 'لها جذع وأغصان وأوراق خضراء.' },
      {
        word: 'زهرة',
        picture: 'flower',
        clue: 'لها رائحة جميلة وألوان زاهية.',
      },
      { word: 'تفاحة', picture: 'apple', clue: 'فاكهة حمراء أو خضراء نأكلها.' },
    ],
    hard: [
      {
        word: 'حديقة',
        picture: 'garden',
        clue: 'مكان فيه أشجار وزهور، نلعب ونتنزّه فيه.',
        exit: {
          prompt: 'اقرأ اللافتات، ثم ادخل الباب الذي نزرع فيه الزهور.',
          correct: 'البستان',
          options: ['المطبخ', 'البستان', 'المكتبة'],
        },
      },
      {
        word: 'برتقالة',
        picture: 'orange',
        clue: 'فاكهة لونها برتقالي، نعصرها ونشرب عصيرها.',
        exit: {
          prompt: 'اقرأ اللافتات، ثم ادخل الباب الذي نشتري منه الفاكهة.',
          correct: 'السوق',
          options: ['الملعب', 'المدرسة', 'السوق'],
        },
      },
      {
        word: 'مظلة',
        picture: 'umbrella',
        clue: 'نحملها فوق رؤوسنا عندما ينزل المطر.',
        exit: {
          prompt: 'اقرأ اللافتات، ثم ادخل المكان الذي نحتمي فيه من المطر.',
          correct: 'البيت',
          options: ['البيت', 'الشاطئ', 'الملعب'],
        },
      },
    ],
  },
  school: {
    easy: [
      { word: 'قلم', picture: 'pen', clue: 'نكتب به في الدفتر.' },
      { word: 'لوح', picture: 'board', clue: 'يكتب عليه المعلّم في الصف.' },
      { word: 'علم', picture: 'flag', clue: 'يرفرف فوق المدرسة.' },
    ],
    medium: [
      { word: 'كتاب', picture: 'book', clue: 'نقرأ فيه القصص والدروس.' },
      { word: 'دفتر', picture: 'notebook', clue: 'نكتب فيه واجباتنا.' },
      { word: 'مسطرة', picture: 'ruler', clue: 'نرسم بها خطًا مستقيمًا.' },
    ],
    hard: [
      {
        word: 'مدرسة',
        picture: 'school',
        clue: 'نذهب إليها كل صباح لنتعلّم مع أصدقائنا.',
        exit: {
          prompt: 'اقرأ اللافتات، ثم ادخل الباب الذي نتعلّم فيه الدرس.',
          correct: 'الصف',
          options: ['المطعم', 'الصف', 'الحديقة'],
        },
      },
      {
        word: 'مكتبة',
        picture: 'library',
        clue: 'مكان فيه كتب كثيرة، نقرأ فيه بهدوء.',
        exit: {
          prompt: 'اقرأ اللافتات، ثم ادخل المكان الذي نستعير منه الكتب.',
          correct: 'غرفة القراءة',
          options: ['الملعب', 'المطعم', 'غرفة القراءة'],
        },
      },
      {
        word: 'حقيبة',
        picture: 'bag',
        clue: 'نضع فيها الكتب والدفاتر ونحملها على ظهورنا.',
        exit: {
          prompt: 'اقرأ اللافتات، ثم ادخل المكان الذي نضع فيه الحقائب قبل الدرس.',
          correct: 'الخزائن',
          options: ['الخزائن', 'المسرح', 'المطبخ'],
        },
      },
    ],
  },
  space: {
    easy: [
      { word: 'نجم', picture: 'star', clue: 'يلمع في السماء ليلًا.' },
      { word: 'قمر', picture: 'moon', clue: 'نراه في السماء في الليل.' },
    ],
    medium: [
      { word: 'كوكب', picture: 'planet', clue: 'يدور حول الشمس في الفضاء.' },
      { word: 'صاروخ', picture: 'rocket', clue: 'ينطلق بسرعة إلى الفضاء.' },
      {
        word: 'مركبة',
        picture: 'spaceship',
        clue: 'تحمل روّاد الفضاء في رحلتهم.',
      },
    ],
    hard: [
      {
        word: 'مهندس',
        picture: 'engineer',
        clue: 'شخص يصمّم الصواريخ والجسور والمباني.',
        exit: {
          prompt: 'اقرأ اللافتات، ثم ادخل المكان الذي يصمّم فيه المهندس الصاروخ.',
          correct: 'الورشة',
          options: ['المطبخ', 'الورشة', 'الحديقة'],
        },
      },
      {
        word: 'تلسكوب',
        picture: 'telescope',
        clue: 'أداة ننظر بها إلى النجوم والكواكب البعيدة.',
        exit: {
          prompt: 'اقرأ اللافتات، ثم ادخل المكان الذي نرصد منه النجوم.',
          correct: 'المرصد',
          options: ['المرصد', 'المطعم', 'الملعب'],
        },
      },
    ],
  },
};

/** Arabic letter names (what the child hears and reads in feedback). */
export const LETTER_NAMES: Readonly<Record<string, string>> = {
  ا: 'ألف',
  ب: 'باء',
  ت: 'تاء',
  ث: 'ثاء',
  ج: 'جيم',
  ح: 'حاء',
  خ: 'خاء',
  د: 'دال',
  ذ: 'ذال',
  ر: 'راء',
  ز: 'زاي',
  س: 'سين',
  ش: 'شين',
  ص: 'صاد',
  ض: 'ضاد',
  ط: 'طاء',
  ظ: 'ظاء',
  ع: 'عين',
  غ: 'غين',
  ف: 'فاء',
  ق: 'قاف',
  ك: 'كاف',
  ل: 'لام',
  م: 'ميم',
  ن: 'نون',
  ه: 'هاء',
  و: 'واو',
  ي: 'ياء',
  ة: 'تاء مربوطة',
};

/** What tells a letter apart from its look-alikes (dots), used in gentle feedback. */
export const LETTER_DOTS: Readonly<Record<string, string>> = {
  ب: 'نقطة واحدة تحته',
  ت: 'نقطتان فوقه',
  ث: 'ثلاث نقاط فوقه',
  ن: 'نقطة واحدة فوقه',
  ي: 'نقطتان تحته',
  ج: 'نقطة في وسطه',
  ح: 'بلا نقاط',
  خ: 'نقطة فوقه',
  د: 'بلا نقطة',
  ذ: 'نقطة فوقه',
  ر: 'بلا نقطة',
  ز: 'نقطة فوقه',
  س: 'بلا نقاط',
  ش: 'ثلاث نقاط فوقه',
  ص: 'بلا نقطة',
  ض: 'نقطة فوقه',
  ط: 'بلا نقطة',
  ظ: 'نقطة فوقه',
  ع: 'بلا نقطة',
  غ: 'نقطة فوقه',
  ف: 'نقطة واحدة فوقه',
  ق: 'نقطتان فوقه',
  ه: 'بلا نقاط',
  ة: 'نقطتان فوقها',
};

/** Letters that look alike (same body, different dots) — the medium and hard distractors. */
export const SIMILAR_GROUPS: readonly (readonly string[])[] = [
  ['ب', 'ت', 'ث', 'ن', 'ي'],
  ['ج', 'ح', 'خ'],
  ['د', 'ذ'],
  ['ر', 'ز'],
  ['س', 'ش'],
  ['ص', 'ض'],
  ['ط', 'ظ'],
  ['ع', 'غ'],
  ['ف', 'ق'],
  ['ه', 'ة'],
];

/** Clearly different letters for the easy level (simple letter recognition). */
const EASY_DISTRACTORS = ['م', 'ر', 'و', 'د', 'ل', 'س', 'ع', 'ك', 'ا', 'ف'] as const;

export function lettersOf(word: string): string[] {
  return Array.from(word);
}

export function letterName(letter: string): string {
  return LETTER_NAMES[letter] ?? letter;
}

export function similarLetters(letter: string): string[] {
  const group = SIMILAR_GROUPS.find((entry) => entry.includes(letter));
  return group ? group.filter((item) => item !== letter) : [];
}

export type MissionKind = 'build' | 'missing' | 'clue';

export interface MissionSpec {
  id: string;
  world: WorldId;
  difficulty: Difficulty;
  kind: MissionKind;
  word: string;
  letters: readonly string[];
  picture: PictureKey;
  clue: string;
  /** Positions already written in the word (missing-letter challenge); the rest are collected. */
  given: readonly boolean[];
  distractors: readonly string[];
  /** Second step of the hard missions: read the signs and choose the right door. */
  exit: ExitChallenge | null;
  /** Child-facing instruction (screen + audio). */
  instruction: string;
  /** Easy: letters appear along the path in reading order (visual assistance). */
  orderedPlacement: boolean;
  /** Easy: the slots show the faded letter to look for. */
  showGhost: boolean;
  /** Hard: the word is hidden until it is complete (the child reads the clue). */
  hideWord: boolean;
  /** Letter size in the world (larger for the youngest children). */
  letterScale: number;
}

const WORDS_PER_WORLD = 2;

function distractorsFor(
  letters: readonly string[],
  needed: readonly string[],
  count: number,
  similar: boolean,
  random: () => number,
): string[] {
  if (count <= 0) return [];
  const inWord = new Set(letters);
  const pool = similar
    ? [...new Set(needed.flatMap((letter) => similarLetters(letter)))].filter((l) => !inWord.has(l))
    : EASY_DISTRACTORS.filter((l) => !inWord.has(l));
  const fallback = EASY_DISTRACTORS.filter((l) => !inWord.has(l) && !pool.includes(l));
  const chosen = pick(pool, count, random);
  return chosen.length >= count
    ? chosen
    : [...chosen, ...pick(fallback, count - chosen.length, random)];
}

function missingPositions(length: number, random: () => number): Set<number> {
  const count = length >= 5 ? 2 : 1;
  return new Set(
    pick(
      Array.from({ length }, (_, i) => i),
      count,
      random,
    ),
  );
}

function instructionFor(kind: MissionKind, entry: WordEntry): string {
  if (kind === 'missing') return `أكمل كلمة «${entry.word}»: اجمع الحروف الناقصة.`;
  if (kind === 'clue') return `اقرأ اللغز، ثم اجمع حروف الكلمة بالترتيب: ${entry.clue}`;
  return `اجمع حروف كلمة «${entry.word}» بالترتيب، ثم ادخل الباب.`;
}

/** One mission from a word, shaped by the difficulty (independent of the world). */
export function buildMission(
  world: WorldId,
  difficulty: Difficulty,
  entry: WordEntry,
  index: number,
  random: () => number = Math.random,
): MissionSpec {
  const letters = lettersOf(entry.word);
  let kind: MissionKind = 'build';
  if (difficulty === 'medium' && index % 2 === 1) kind = 'missing';
  if (difficulty === 'hard') kind = 'clue';
  const missing = kind === 'missing' ? missingPositions(letters.length, random) : null;
  const given = letters.map((_, i) => (missing ? !missing.has(i) : false));
  const needed = letters.filter((_, i) => !given[i]);
  const distractorCount = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;
  return {
    id: `${world}-${difficulty}-${String(index)}-${entry.word}`,
    world,
    difficulty,
    kind,
    word: entry.word,
    letters,
    picture: entry.picture,
    clue: entry.clue,
    given,
    distractors: distractorsFor(letters, needed, distractorCount, difficulty !== 'easy', random),
    exit:
      difficulty === 'hard' && entry.exit
        ? { ...entry.exit, options: shuffle(entry.exit.options, random) }
        : null,
    instruction: instructionFor(kind, entry),
    orderedPlacement: difficulty === 'easy',
    showGhost: difficulty === 'easy',
    hideWord: kind === 'clue',
    letterScale: difficulty === 'easy' ? 1.25 : 1,
  };
}

/** The adventure: two words in each world, starting from the chosen world. */
export function buildAdventure(
  difficulty: Difficulty,
  startWorld: WorldId = 'garden',
  random: () => number = Math.random,
): MissionSpec[] {
  const startIndex = WORLD_IDS.indexOf(startWorld);
  const order = [...WORLD_IDS.slice(startIndex), ...WORLD_IDS.slice(0, startIndex)];
  let index = 0;
  return order.flatMap((world) =>
    pick(WORDS[world][difficulty], WORDS_PER_WORLD, random).map((entry) => {
      const mission = buildMission(world, difficulty, entry, index, random);
      index += 1;
      return mission;
    }),
  );
}
