import type { Glyph } from '../kit/strokes';

/**
 * Handwriting paths of the digits 0–9 as taught in school (100×100 box, written in the direction
 * of the arrows): 0 from the top anticlockwise, 4 diagonal-across then down, 5 down-round then
 * the top bar, 8 from the top in one S-loop.
 */
const p = (d: string) => ({ kind: 'path', d }) as const;

export const DIGIT_GLYPHS: Record<number, Glyph> = {
  0: { strokes: [p('M50 20 C28 20 28 80 50 80 C72 80 72 20 50 20')] },
  1: { strokes: [p('M40 30 L52 20 L52 80')] },
  2: { strokes: [p('M32 34 C34 16 68 16 66 36 C64 52 40 64 30 80 L70 80')] },
  3: { strokes: [p('M32 26 Q50 14 64 28 Q68 44 48 48 Q70 52 66 68 Q56 86 32 74')] },
  4: { strokes: [p('M56 20 L28 60 L72 60'), p('M58 40 L58 82')] },
  5: { strokes: [p('M38 22 L36 46 C50 40 68 46 66 62 C64 80 40 82 32 72'), p('M38 22 L66 22')] },
  6: { strokes: [p('M62 22 C44 24 32 46 34 64 C36 82 64 82 64 64 C64 50 42 48 35 58')] },
  7: { strokes: [p('M30 22 L70 22 L44 80')] },
  8: {
    strokes: [
      p(
        'M60 26 C52 16 34 20 38 32 C42 44 64 46 64 62 C64 80 36 80 36 64 C36 50 58 44 62 34 C63 30 62 28 60 26',
      ),
    ],
  },
  9: { strokes: [p('M64 34 C62 18 36 20 36 36 C36 52 64 50 64 34 L62 80')] },
};

export const DIGIT_NAMES: Record<number, string> = {
  0: 'صفر',
  1: 'واحد',
  2: 'اثنان',
  3: 'ثلاثة',
  4: 'أربعة',
  5: 'خمسة',
  6: 'ستة',
  7: 'سبعة',
  8: 'ثمانية',
  9: 'تسعة',
  10: 'عشرة',
};
