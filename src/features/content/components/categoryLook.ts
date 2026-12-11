import { BookOpen, Brain, Calculator, FolderTree, PenLine, type LucideIcon } from 'lucide-react';

import type { LearningDomain } from '@/components/games';

import { domainForCategory } from './categoryDomain';

export interface CategoryLook {
  /** `data-tone` of the card: the game group, or `other`. */
  tone: LearningDomain | 'other';
  icon: LucideIcon;
  subtitle: string;
}

const DOMAIN_LOOK: Record<LearningDomain, Omit<CategoryLook, 'tone'>> = {
  letters: { icon: PenLine, subtitle: 'تتبّع الحروف وكتابتها وتركيب الكلمات' },
  reading: { icon: BookOpen, subtitle: 'الاستماع ومطابقة الكلمات بالصور' },
  math: { icon: Calculator, subtitle: 'الأعداد والعدّ والحساب والأشكال' },
  thinking: { icon: Brain, subtitle: 'الانتباه والذاكرة والتفكير المنطقي' },
};
const DEFAULT_LOOK = { icon: FolderTree, subtitle: 'اختبارات وألعاب هذا التصنيف' };

/** Icon, colour and one-line description of a category card (by its game group, if any). */
export function categoryLook(name: string | null | undefined): CategoryLook {
  const domain = domainForCategory(name);
  return domain ? { tone: domain, ...DOMAIN_LOOK[domain] } : { tone: 'other', ...DEFAULT_LOOK };
}
