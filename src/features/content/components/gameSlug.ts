import { fixedLevel, type Difficulty } from '@/components/games';

function slugSuffix(slug: string, base: string): string {
  return slug.startsWith(`${base}-`) ? slug.slice(base.length + 1) : '';
}

/**
 * A learning game's slug with the Admin's level (`letter-tracing-easy`, `letter-tracing-easy-2`):
 * the level is the first suffix part, any other suffix is kept after it.
 */
export function withLevel(slug: string, base: string, level: Difficulty | null): string {
  const suffix = slugSuffix(slug, base);
  const current = fixedLevel(slug, base);
  const rest = current ? suffix.slice(current.length).replace(/^-/, '') : suffix;
  return [base, level, rest].filter(Boolean).join('-');
}
