import type { Difficulty } from '@/components/games/real/types';

/** A sentence as words in a correct order, with other correct orders Arabic allows. */
export interface Sentence {
  words: readonly string[];
  /** Other valid orders (e.g. nominal sentence), as indexes into `words`. */
  alternatives?: readonly (readonly number[])[];
}

export const SENTENCES: Record<Difficulty, readonly Sentence[]> = {
  easy: [
    { words: ['أكل', 'الولد', 'التفاحة'], alternatives: [[1, 0, 2]] },
    { words: ['الشمس', 'ساطعة'] },
    { words: ['شربت', 'البنت', 'الحليب'], alternatives: [[1, 0, 2]] },
  ],
  medium: [
    { words: ['ذهب', 'الولد', 'إلى', 'المدرسة'], alternatives: [[1, 0, 2, 3]] },
    { words: ['قرأت', 'سلمى', 'الكتاب'], alternatives: [[1, 0, 2]] },
    { words: ['يلعب', 'الأطفال', 'في', 'الحديقة'], alternatives: [[1, 0, 2, 3]] },
    { words: ['أكلت', 'سارة', 'التفاحة'], alternatives: [[1, 0, 2]] },
    { words: ['تطبخ', 'أمي', 'الطعام'], alternatives: [[1, 0, 2]] },
    { words: ['القلم', 'على', 'الطاولة'] },
  ],
  hard: [
    { words: ['ذهب', 'سامي', 'مع', 'أبيه', 'إلى', 'السوق'], alternatives: [[0, 1, 4, 5, 2, 3]] },
    { words: ['تقرأ', 'ليلى', 'قصة', 'جميلة', 'قبل', 'النوم'] },
    { words: ['وضع', 'المعلم', 'الكتب', 'على', 'الطاولة'] },
    { words: ['يركب', 'الأطفال', 'الحافلة', 'كل', 'صباح'] },
    { words: ['سقت', 'فاطمة', 'الزهرة', 'في', 'الحديقة'] },
    { words: ['لبس', 'عمر', 'معطفه', 'لأن', 'الجو', 'بارد'] },
  ],
};
