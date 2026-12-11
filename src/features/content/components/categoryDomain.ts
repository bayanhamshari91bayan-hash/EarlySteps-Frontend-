import {
  DOMAIN_LABELS,
  LEARNING_DOMAINS,
  LEARNING_GAME_LIST,
  resolveLearningGame,
  type LearningDomain,
} from '@/components/games';

/** Arabic spelling differences that should not matter when comparing names. */
function normalize(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[ً-ْـ]/g, '');
}

/**
 * The learning-game domain a category stands for, when the Admin named the category exactly like
 * one of the game groups («الحروف والكتابة», «القراءة واللغة», «الرياضيات والحساب»,
 * «الانتباه والذاكرة والتفكير»). Frontend only: categories have no domain field in the API.
 */
export function domainForCategory(name: string | null | undefined): LearningDomain | null {
  if (!name) return null;
  const wanted = normalize(name);
  return LEARNING_DOMAINS.find((domain) => normalize(DOMAIN_LABELS[domain]) === wanted) ?? null;
}

/** How many game templates are offered for that domain. */
export function templateCount(domain: LearningDomain): number {
  return LEARNING_GAME_LIST.filter((game) => game.domain === domain).length;
}

/**
 * The games of a category as the Admin sees them: every ready game of its group, plus saved game
 * activities that are not one of those ready games (a game created from a ready game is not counted
 * twice). Any other category counts only its saved games.
 */
export function gamesInCategory(
  domain: LearningDomain | null,
  savedSlugs: readonly string[],
): number {
  if (!domain) return savedSlugs.length;
  const ready = new Set(
    LEARNING_GAME_LIST.filter((game) => game.domain === domain).map((game) => game.slug),
  );
  const extra = savedSlugs.filter((slug) => {
    const game = resolveLearningGame(slug);
    return !game || !ready.has(game.slug);
  });
  return ready.size + extra.length;
}
