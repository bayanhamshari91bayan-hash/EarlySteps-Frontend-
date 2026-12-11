import type { ArtId } from '../kit/art';
import type { Glyph } from '../kit/strokes';

/**
 * The 28 Arabic letters: name, a familiar word that starts with the letter (with its own
 * illustration — everyday objects first), joining behaviour and the handwriting strokes.
 *
 * Handwriting paths (100×100 box, baseline y≈64) follow the order taught in Arabic primary
 * schools for the isolated Naskh form: the body is written first, right to left, top to bottom,
 * then the dots / marks. Each `d` is drawn in the writing direction (its first point is the
 * starting point shown to the child).
 */
export interface ArabicLetter {
  /** Stable id (transliteration) — never shown. */
  id: string;
  char: string;
  /** Arabic name of the letter, as said by the teacher. */
  name: string;
  /** What the child hears for the letter's sound (with fatha). */
  sound: string;
  word: string;
  art: ArtId;
  /** False for ا د ذ ر ز و — they never join the following letter. */
  joinsNext: boolean;
  glyph: Glyph;
}

const dot = (x: number, y: number) => ({ kind: 'dot', at: { x, y } }) as const;
const path = (d: string) => ({ kind: 'path', d }) as const;

/** Shared bodies (the letters that differ only by their dots share one handwriting path). */
const BODY = {
  alif: 'M50 18 L50 72',
  ba: 'M80 46 C80 58 76 64 64 64 L34 64 C26 64 21 60 20 52',
  jim: 'M34 30 Q50 25 66 30 L38 50 C22 62 28 86 54 86 Q66 86 74 80',
  dal: 'M44 32 C54 42 62 52 60 61 Q58 66 50 66 L34 66',
  ra: 'M58 42 C61 56 55 72 32 80',
  sin: 'M88 44 Q88 60 80 59 Q74 58 74 47 Q74 60 66 59 Q60 58 60 47 L60 60 C60 80 42 86 28 82 C20 79 17 72 18 64',
  sad: 'M60 60 C62 42 94 40 90 56 Q88 63 74 63 L60 63 Q56 63 56 52 L56 62 C56 80 40 86 28 82 C20 79 17 72 18 64',
  ta: 'M28 64 L66 64 C82 64 82 42 62 42 C50 42 44 52 40 62',
  ain: 'M64 30 C52 22 38 32 46 43 Q52 50 68 48 C42 54 28 68 36 80 Q46 90 74 82',
  fa: 'M76 52 C66 52 64 38 74 38 C84 38 87 50 81 58 Q77 64 64 64 L30 64 C24 64 20 60 20 52',
  qaf: 'M64 50 C54 50 52 36 62 36 C72 36 75 48 71 58 C66 74 52 84 38 80 C28 77 26 68 28 62',
  kaf: 'M72 20 L72 56 Q72 64 62 64 L30 64 C24 64 20 60 20 52',
  kafMark: 'M56 36 Q46 38 50 44 Q54 49 44 50',
  lam: 'M62 20 L62 60 C62 84 28 86 26 64',
  mim: 'M60 56 C60 46 46 46 46 56 C46 64 60 64 60 58 Q56 64 46 64 Q40 64 40 72 L40 88',
  nun: 'M74 48 C77 66 70 77 50 77 C32 77 24 66 26 54',
  ha: 'M50 38 C34 38 30 64 50 64 C70 64 66 38 50 38',
  waw: 'M62 52 C52 52 50 38 60 38 C70 38 73 50 69 58 C65 70 55 78 38 82',
  ya: 'M66 34 C54 34 52 46 63 50 Q76 55 74 66 C72 78 46 80 32 76 C24 74 22 68 24 62',
} as const;

export const ARABIC_LETTERS: readonly ArabicLetter[] = [
  {
    id: 'alif',
    char: 'ا',
    name: 'ألف',
    sound: 'أَ',
    word: 'إبريق',
    art: 'kettle',
    joinsNext: false,
    glyph: { strokes: [path(BODY.alif)] },
  },
  {
    id: 'ba',
    char: 'ب',
    name: 'باء',
    sound: 'بَ',
    word: 'باب',
    art: 'door',
    joinsNext: true,
    glyph: { strokes: [path(BODY.ba), dot(50, 76)] },
  },
  {
    id: 'ta',
    char: 'ت',
    name: 'تاء',
    sound: 'تَ',
    word: 'تفاحة',
    art: 'apple',
    joinsNext: true,
    glyph: { strokes: [path(BODY.ba), dot(56, 48), dot(44, 48)] },
  },
  {
    id: 'tha',
    char: 'ث',
    name: 'ثاء',
    sound: 'ثَ',
    word: 'ثلاجة',
    art: 'fridge',
    joinsNext: true,
    glyph: { strokes: [path(BODY.ba), dot(56, 50), dot(44, 50), dot(50, 40)] },
  },
  {
    id: 'jim',
    char: 'ج',
    name: 'جيم',
    sound: 'جَ',
    word: 'جزرة',
    art: 'carrot',
    joinsNext: true,
    glyph: { strokes: [path(BODY.jim), dot(50, 66)] },
  },
  {
    id: 'ha',
    char: 'ح',
    name: 'حاء',
    sound: 'حَ',
    word: 'حقيبة',
    art: 'bag',
    joinsNext: true,
    glyph: { strokes: [path(BODY.jim)] },
  },
  {
    id: 'kha',
    char: 'خ',
    name: 'خاء',
    sound: 'خَ',
    word: 'خيمة',
    art: 'tent',
    joinsNext: true,
    glyph: { strokes: [path(BODY.jim), dot(50, 18)] },
  },
  {
    id: 'dal',
    char: 'د',
    name: 'دال',
    sound: 'دَ',
    word: 'دفتر',
    art: 'notebook',
    joinsNext: false,
    glyph: { strokes: [path(BODY.dal)] },
  },
  {
    id: 'dhal',
    char: 'ذ',
    name: 'ذال',
    sound: 'ذَ',
    word: 'ذرة',
    art: 'corn',
    joinsNext: false,
    glyph: { strokes: [path(BODY.dal), dot(46, 20)] },
  },
  {
    id: 'ra',
    char: 'ر',
    name: 'راء',
    sound: 'رَ',
    word: 'رسالة',
    art: 'letter',
    joinsNext: false,
    glyph: { strokes: [path(BODY.ra)] },
  },
  {
    id: 'zay',
    char: 'ز',
    name: 'زاي',
    sound: 'زَ',
    word: 'زهرة',
    art: 'flower',
    joinsNext: false,
    glyph: { strokes: [path(BODY.ra), dot(58, 30)] },
  },
  {
    id: 'sin',
    char: 'س',
    name: 'سين',
    sound: 'سَ',
    word: 'ساعة',
    art: 'clock',
    joinsNext: true,
    glyph: { strokes: [path(BODY.sin)] },
  },
  {
    id: 'shin',
    char: 'ش',
    name: 'شين',
    sound: 'شَ',
    word: 'شمس',
    art: 'sun',
    joinsNext: true,
    glyph: { strokes: [path(BODY.sin), dot(81, 34), dot(67, 34), dot(74, 25)] },
  },
  {
    id: 'sad',
    char: 'ص',
    name: 'صاد',
    sound: 'صَ',
    word: 'صندوق',
    art: 'box',
    joinsNext: true,
    glyph: { strokes: [path(BODY.sad)] },
  },
  {
    id: 'dad',
    char: 'ض',
    name: 'ضاد',
    sound: 'ضَ',
    word: 'ضفدع',
    art: 'frog',
    joinsNext: true,
    glyph: { strokes: [path(BODY.sad), dot(76, 34)] },
  },
  {
    id: 'tah',
    char: 'ط',
    name: 'طاء',
    sound: 'طَ',
    word: 'طاولة',
    art: 'table',
    joinsNext: true,
    glyph: { strokes: [path(BODY.ta), path('M44 20 L44 60')] },
  },
  {
    id: 'zah',
    char: 'ظ',
    name: 'ظاء',
    sound: 'ظَ',
    word: 'ظرف',
    art: 'envelope',
    joinsNext: true,
    glyph: { strokes: [path(BODY.ta), path('M44 20 L44 60'), dot(60, 30)] },
  },
  {
    id: 'ain',
    char: 'ع',
    name: 'عين',
    sound: 'عَ',
    word: 'عنب',
    art: 'grapes',
    joinsNext: true,
    glyph: { strokes: [path(BODY.ain)] },
  },
  {
    id: 'ghain',
    char: 'غ',
    name: 'غين',
    sound: 'غَ',
    word: 'غيمة',
    art: 'cloud',
    joinsNext: true,
    glyph: { strokes: [path(BODY.ain), dot(54, 16)] },
  },
  {
    id: 'fa',
    char: 'ف',
    name: 'فاء',
    sound: 'فَ',
    word: 'فرشاة',
    art: 'brush',
    joinsNext: true,
    glyph: { strokes: [path(BODY.fa), dot(74, 26)] },
  },
  {
    id: 'qaf',
    char: 'ق',
    name: 'قاف',
    sound: 'قَ',
    word: 'قلم',
    art: 'pen',
    joinsNext: true,
    glyph: { strokes: [path(BODY.qaf), dot(68, 24), dot(57, 24)] },
  },
  {
    id: 'kaf',
    char: 'ك',
    name: 'كاف',
    sound: 'كَ',
    word: 'كتاب',
    art: 'book',
    joinsNext: true,
    glyph: { strokes: [path(BODY.kaf), path(BODY.kafMark)] },
  },
  {
    id: 'lam',
    char: 'ل',
    name: 'لام',
    sound: 'لَ',
    word: 'ليمونة',
    art: 'lemon',
    joinsNext: true,
    glyph: { strokes: [path(BODY.lam)] },
  },
  {
    id: 'mim',
    char: 'م',
    name: 'ميم',
    sound: 'مَ',
    word: 'مفتاح',
    art: 'key',
    joinsNext: true,
    glyph: { strokes: [path(BODY.mim)] },
  },
  {
    id: 'nun',
    char: 'ن',
    name: 'نون',
    sound: 'نَ',
    word: 'نافذة',
    art: 'window',
    joinsNext: true,
    glyph: { strokes: [path(BODY.nun), dot(50, 46)] },
  },
  {
    id: 'hah',
    char: 'ه',
    name: 'هاء',
    sound: 'هَ',
    word: 'هدية',
    art: 'gift',
    joinsNext: true,
    glyph: { strokes: [path(BODY.ha)] },
  },
  {
    id: 'waw',
    char: 'و',
    name: 'واو',
    sound: 'وَ',
    word: 'وردة',
    art: 'rose',
    joinsNext: false,
    glyph: { strokes: [path(BODY.waw)] },
  },
  {
    id: 'ya',
    char: 'ي',
    name: 'ياء',
    sound: 'يَ',
    word: 'يد',
    art: 'hand',
    joinsNext: true,
    glyph: { strokes: [path(BODY.ya), dot(56, 88), dot(44, 88)] },
  },
];

export function letterById(id: string): ArabicLetter {
  const letter = ARABIC_LETTERS.find((item) => item.id === id);
  if (!letter) throw new Error(`Unknown letter ${id}`);
  return letter;
}

export function letterByChar(char: string): ArabicLetter | undefined {
  return ARABIC_LETTERS.find((item) => item.char === char);
}

/** Groups of letters that share a body and differ by dots (visual discrimination). */
export const SIMILAR_GROUPS: readonly (readonly string[])[] = [
  ['ب', 'ت', 'ث'],
  ['ج', 'ح', 'خ'],
  ['د', 'ذ'],
  ['ر', 'ز'],
  ['س', 'ش'],
  ['ص', 'ض'],
  ['ط', 'ظ'],
  ['ع', 'غ'],
  ['ف', 'ق'],
];

/** Letters introduced at each level (foundation starts with distinct, frequent shapes). */
export const LETTER_POOLS = {
  easy: ['ا', 'ب', 'ت', 'د', 'ر', 'س', 'م', 'ن', 'ل', 'و'],
  medium: [
    'ب',
    'ت',
    'ث',
    'ج',
    'ح',
    'خ',
    'د',
    'ذ',
    'ر',
    'ز',
    'س',
    'ش',
    'ف',
    'ق',
    'ك',
    'ل',
    'م',
    'ن',
    'ه',
    'ي',
  ],
  hard: ARABIC_LETTERS.map((letter) => letter.char),
} as const;

const ZWJ = '‍';

export type LetterPosition = 'isolated' | 'initial' | 'medial' | 'final';

export const POSITION_LABELS: Record<LetterPosition, string> = {
  isolated: 'منفصل',
  initial: 'في أول الكلمة',
  medial: 'في وسط الكلمة',
  final: 'في آخر الكلمة',
};

/**
 * The shape of a letter in a position, using the zero-width joiner so the font shapes it exactly
 * as in a word. Letters that never join the next letter (ا د ذ ر ز و) keep their isolated shape
 * at the start of a word and their final shape in the middle.
 */
export function letterForm(letter: ArabicLetter, position: LetterPosition): string {
  const joinsNext = letter.joinsNext;
  switch (position) {
    case 'isolated':
      return letter.char;
    case 'initial':
      return joinsNext ? `${letter.char}${ZWJ}` : letter.char;
    case 'medial':
      return joinsNext ? `${ZWJ}${letter.char}${ZWJ}` : `${ZWJ}${letter.char}`;
    case 'final':
      return `${ZWJ}${letter.char}`;
  }
}
