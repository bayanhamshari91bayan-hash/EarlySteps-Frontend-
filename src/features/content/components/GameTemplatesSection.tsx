import {
  BookOpen,
  Brain,
  Calculator,
  Eye,
  PenLine,
  Plus,
  Target,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';

import {
  DOMAIN_LABELS,
  LEARNING_DOMAINS,
  LEARNING_GAME_LIST,
  OFFERED_REAL_GAME_LIST,
  type LearningDomain,
  type LearningGameDefinition,
} from '@/components/games';
import { Button } from '@/components/ui/Button';

import cards from './GameTemplatesSection.module.css';
import { LearningPreviewDialog } from './LearningPreviewDialog';

const DOMAIN_ICONS: Record<LearningDomain, LucideIcon> = {
  letters: PenLine,
  reading: BookOpen,
  math: Calculator,
  thinking: Brain,
};

function gamesLabel(count: number): string {
  if (count === 1) return 'لعبة واحدة';
  if (count === 2) return 'لعبتان';
  return count <= 10 ? `${count.toString()} ألعاب` : `${count.toString()} لعبة`;
}

/**
 * The ready games, grouped by game group (with skill and a preview; no age chips, client revision 2026-12-09), then the five quick
 * games. Nothing is created automatically: «إنشاء لعبة» opens the normal form with the game chosen;
 * the Admin saves it to the backend and the Specialist assigns it from the plan as before.
 * Client revision 2026-12-09: one tidy section, coloured group headers with a count; inside a
 * category only that group's cards, with «معاينة» and no «إنشاء لعبة».
 */
export function GameTemplatesSection({
  onCreate,
  domain: onlyDomain,
  bare = false,
  selection,
  leading,
  listLabel,
}: {
  /** Without it the cards only offer «معاينة». */
  onCreate?: ((template: string) => void) | undefined;
  /** A category of one game group is chosen: only its games, without the quick games. */
  domain?: LearningDomain | undefined;
  /** Inside a category page: no group heading (the page already names the category). */
  bare?: boolean;
  /** Initial assessment: a tick on each card to choose it (client revision 2026-12-09). */
  selection?:
    | { selected: ReadonlySet<string>; onToggle: (slug: string, include: boolean) => void }
    | undefined;
  /** Cards shown first in the same grid (the category's saved games). */
  leading?: ReactNode;
  /** Name of the cards list (default: the game group's name). */
  listLabel?: string | undefined;
}) {
  const [preview, setPreview] = useState<LearningGameDefinition | null>(null);
  const domains = onlyDomain ? [onlyDomain] : LEARNING_DOMAINS;
  return (
    <section className={cards.section} aria-label="الألعاب الجاهزة">
      {domains.map((domain) => {
        const games = LEARNING_GAME_LIST.filter((game) => game.domain === domain);
        const Icon = DOMAIN_ICONS[domain];
        const headingId = `templates-${domain}`;
        return (
          <section
            key={domain}
            className={cards.group}
            data-domain={domain}
            {...(bare ? { 'aria-label': DOMAIN_LABELS[domain] } : { 'aria-labelledby': headingId })}
          >
            {bare ? null : (
              <div className={cards.groupHead}>
                <span className={cards.groupIcon} aria-hidden="true">
                  <Icon />
                </span>
                <h3 id={headingId} className={cards.groupTitle}>
                  {DOMAIN_LABELS[domain]}
                </h3>
                <span className={cards.groupCount}>{gamesLabel(games.length)}</span>
              </div>
            )}
            <ul
              className={cards.grid}
              aria-label={listLabel ?? DOMAIN_LABELS[domain]}
              data-compact={selection ? 'true' : undefined}
            >
              {leading}
              {games.map((game) => (
                <li
                  key={game.slug}
                  className={cards.card}
                  data-clickable={onCreate ? undefined : 'true'}
                  data-selected={selection?.selected.has(game.slug) ? 'true' : undefined}
                >
                  <div className={cards.head}>
                    {selection ? (
                      <input
                        type="checkbox"
                        className={cards.pick}
                        checked={selection.selected.has(game.slug)}
                        aria-label={`اختيار ${game.name} للتقييم`}
                        onChange={(event) => {
                          selection.onToggle(game.slug, event.target.checked);
                        }}
                      />
                    ) : null}
                    <span className={cards.icon} aria-hidden="true">
                      <game.icon />
                    </span>
                    <h2 className={cards.name}>
                      {onCreate ? (
                        game.name
                      ) : (
                        // The whole card opens the game (client revision 2026-12-09).
                        <button
                          type="button"
                          className={cards.open}
                          aria-label={`معاينة ${game.name}`}
                          onClick={() => {
                            setPreview(game);
                          }}
                        >
                          {game.name}
                        </button>
                      )}
                    </h2>
                  </div>
                  <p className={cards.tagline}>{game.tagline}</p>
                  <p className={cards.skill}>
                    <Target aria-hidden="true" />
                    {`المهارة: ${game.skill}`}
                  </p>
                  {onCreate ? (
                    <div className={cards.actions}>
                      <Button
                        variant="outline"
                        size="sm"
                        iconStart={<Eye aria-hidden="true" />}
                        aria-label={`معاينة ${game.name}`}
                        onClick={() => {
                          setPreview(game);
                        }}
                      >
                        معاينة
                      </Button>
                      <Button
                        variant="soft"
                        size="sm"
                        iconStart={<Plus aria-hidden="true" />}
                        aria-label={`إنشاء لعبة من قالب ${game.name}`}
                        onClick={() => {
                          onCreate(game.slug);
                        }}
                      >
                        إنشاء لعبة
                      </Button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {onlyDomain || !onCreate ? null : (
        <section className={cards.group} data-domain="quick" aria-labelledby="templates-quick">
          <div className={cards.groupHead}>
            <span className={cards.groupIcon} aria-hidden="true">
              <Zap />
            </span>
            <h3 id="templates-quick" className={cards.groupTitle}>
              ألعاب الحركة السريعة
            </h3>
            <span className={cards.groupCount}>{gamesLabel(OFFERED_REAL_GAME_LIST.length)}</span>
          </div>
          <ul className={cards.grid} aria-label="قوالب الألعاب">
            {OFFERED_REAL_GAME_LIST.map((game) => (
              <li key={game.slug} className={cards.card}>
                <div className={cards.head}>
                  <span className={cards.icon} aria-hidden="true">
                    <game.icon />
                  </span>
                  <h2 className={cards.name}>{game.name}</h2>
                </div>
                <p className={cards.tagline}>{game.tagline}</p>
                <p className={cards.skill}>
                  <Target aria-hidden="true" />
                  {`المهارة: ${game.skill}`}
                </p>
                <div className={cards.actions} data-single="true">
                  <Button
                    variant="soft"
                    size="sm"
                    iconStart={<Plus aria-hidden="true" />}
                    aria-label={`إنشاء لعبة من قالب ${game.name}`}
                    onClick={() => {
                      onCreate(game.slug);
                    }}
                  >
                    إنشاء لعبة
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {preview ? (
        <LearningPreviewDialog
          game={preview}
          onClose={() => {
            setPreview(null);
          }}
        />
      ) : null}
    </section>
  );
}
