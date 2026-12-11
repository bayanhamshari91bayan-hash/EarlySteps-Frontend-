import type { LucideIcon } from 'lucide-react';

import { DOMAIN_LABELS, fixedLevel, LEVEL_LABELS, resolveLearningGame } from './learning/registry';
import { resolveRealGame } from './real/registry';
import type { Difficulty } from './real/types';
import { resolveGameTemplate } from './registry';

/** What any saved game slug means, for Admin, Specialist and Parent screens (no student data). */
export interface GameSummary {
  /** The template slug (without the Admin's suffix). */
  slug: string;
  name: string;
  tagline: string;
  skill: string;
  icon: LucideIcon;
  emoji: string;
  kind: 'learning' | 'real' | 'legacy';
  objective?: string;
  domain?: string;
  /** Age groups the game fits (learning games). */
  levels?: readonly Difficulty[];
  /** A level fixed by the Admin in the slug, if any. */
  fixedLevel?: Difficulty | null;
}

export function describeGame(slug: string | null | undefined): GameSummary | null {
  const learning = resolveLearningGame(slug);
  if (learning) {
    return {
      slug: learning.slug,
      name: learning.name,
      tagline: learning.tagline,
      skill: learning.skill,
      icon: learning.icon,
      emoji: learning.emoji,
      kind: 'learning',
      objective: learning.objective,
      domain: DOMAIN_LABELS[learning.domain],
      levels: learning.levels,
      fixedLevel: fixedLevel(slug, learning.slug),
    };
  }
  const real = resolveRealGame(slug);
  if (real) {
    return {
      slug: real.slug,
      name: real.name,
      tagline: real.tagline,
      skill: real.skill,
      icon: real.icon,
      emoji: real.emoji,
      kind: 'real',
    };
  }
  const legacy = resolveGameTemplate(slug);
  if (legacy) {
    return {
      slug: legacy.slug,
      name: legacy.name,
      tagline: legacy.description,
      skill: legacy.purpose,
      icon: legacy.icon,
      emoji: '🎮',
      kind: 'legacy',
    };
  }
  return null;
}

/** «تأسيسي (4–5 سنوات)، متوسط (6–7 سنوات)». */
export function levelsText(levels: readonly Difficulty[]): string {
  return levels
    .map((level) => `${LEVEL_LABELS[level].name} (${LEVEL_LABELS[level].ages})`)
    .join('، ');
}
