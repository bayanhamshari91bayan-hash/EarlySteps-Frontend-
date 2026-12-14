import { Puzzle, Shapes, Sparkles, Star, type LucideIcon } from 'lucide-react';

import type { ActivityCategory } from '@/constants/activityCategories';

/** Decorative colour + icon per card position (never tied to a category name). */
const CARD_TONES: readonly ActivityCategory[] = ['reading', 'math', 'memory', 'writing', 'logic'];
const CARD_ICONS: readonly LucideIcon[] = [Puzzle, Shapes, Star, Sparkles];

/** The decorative tone and icon of the category at `index` (picker cards and category intros). */
export function categoryDecor(index: number): { tone: ActivityCategory; Icon: LucideIcon } {
  return {
    tone: CARD_TONES[index % CARD_TONES.length] ?? 'reading',
    Icon: CARD_ICONS[index % CARD_ICONS.length] ?? Puzzle,
  };
}
