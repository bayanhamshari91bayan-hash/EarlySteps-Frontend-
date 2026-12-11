/**
 * Example words for each letter position. Chosen so the letter really takes that shape: a final
 * form needs a joining letter before it (in «كتاب» the ب follows ا and stays isolated, so «عنب»
 * is used instead).
 */
export interface PositionWords {
  char: string;
  initial: string;
  medial: string;
  final: string;
}

export const POSITION_WORDS: readonly PositionWords[] = [
  { char: 'ب', initial: 'باب', medial: 'حقيبة', final: 'عنب' },
  { char: 'م', initial: 'مفتاح', medial: 'شمس', final: 'قلم' },
  { char: 'س', initial: 'ساعة', medial: 'مسطرة', final: 'شمس' },
  { char: 'ق', initial: 'قلم', medial: 'حقيبة', final: 'طريق' },
  { char: 'ك', initial: 'كتاب', medial: 'سكين', final: 'سمك' },
  { char: 'ع', initial: 'عنب', medial: 'ملعقة', final: 'ربيع' },
  { char: 'ه', initial: 'هدية', medial: 'نهر', final: 'وجه' },
  { char: 'ر', initial: 'رسالة', medial: 'شجرة', final: 'قمر' },
  { char: 'د', initial: 'دفتر', medial: 'هدية', final: 'يد' },
  { char: 'و', initial: 'وردة', medial: 'حوت', final: 'دلو' },
];
