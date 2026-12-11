import { mediaKeys } from '@/services/media/localMedia';
import { CircleCheck, Gamepad2, Play, Sparkles, Tag } from 'lucide-react';
import { Link } from 'react-router';

import { describeGame, type GameSummary } from '@/components/games';
import { ServerImage } from '@/components/shared/ServerImage';
import { getButtonClassName } from '@/components/ui/Button';
import type { PlanActivity } from '@/services/api/childPlan';
import { cx } from '@/utils/classNames';

import { playLabel, statusLabel } from './activityWording';
import styles from './PlanGameLibrary.module.css';

/** Card colours, in turn, so the library reads as a colourful shelf (client revision 2026-12-11). */
const CARD_TONES = ['violet', 'sky', 'amber', 'pink', 'teal'] as const;

/** Learning games show their icon; the five real games keep their picture; others the pad. */
function gameArt(game: GameSummary | null) {
  if (game?.kind === 'learning') return <game.icon />;
  if (game?.kind === 'real') return <span className={styles.emoji}>{game.emoji}</span>;
  return <Gamepad2 />;
}

interface PlanGameLibraryProps {
  games: readonly PlanActivity[];
  playTo: (activity: PlanActivity) => string;
}

/**
 * Parent: the plan's games as a library of large, colourful cards (client revision 2026-11,
 * redesigned 2026-12-11): a coloured banner with the game's picture, its name, category and
 * skill, a short description, the status and one large call to action. A known game slug adds
 * its skill and picture; the server's title and description always win. A completed game is done:
 * no replay (client revision 2026-12-11).
 */
export function PlanGameLibrary({ games, playTo }: PlanGameLibraryProps) {
  return (
    <ul className={styles.grid} aria-label="مكتبة الألعاب">
      {games.map((activity, index) => {
        const game = describeGame(activity.slug);
        const title = activity.title || (game?.name ?? 'لعبة');
        const description = activity.description || (game?.tagline ?? '');
        const category = activity.categoryName ?? game?.domain ?? null;
        return (
          <li
            key={activity.id}
            className={cx(styles.card, activity.isCompleted && styles.done)}
            data-tone={CARD_TONES[index % CARD_TONES.length]}
          >
            <div className={styles.banner}>
              <span className={styles.art} aria-hidden="true">
                <ServerImage
                  path={activity.iconUrl}
                  mediaKey={mediaKeys.activity('game', activity.activityId)}
                  alt=""
                  className={styles.image}
                  fallback={gameArt(game)}
                />
              </span>
              <span className={cx(styles.status, activity.isCompleted && styles.statusDone)}>
                {activity.isCompleted ? <CircleCheck aria-hidden="true" /> : null}
                {activity.isCompleted ? statusLabel(activity) : 'جديدة'}
              </span>
            </div>
            <div className={styles.body}>
              <h3 className={styles.title}>{title}</h3>
              {category || (game && game.kind !== 'legacy') ? (
                <div className={styles.chips}>
                  {category ? (
                    <span className={styles.chip}>
                      <Tag aria-hidden="true" />
                      {category}
                    </span>
                  ) : null}
                  {game && game.kind !== 'legacy' ? (
                    <span className={cx(styles.chip, styles.skill)}>
                      <Sparkles aria-hidden="true" />
                      {game.skill}
                    </span>
                  ) : null}
                </div>
              ) : null}
              {description ? <p className={styles.description}>{description}</p> : null}
              {activity.isCompleted ? (
                <p className={styles.finished}>
                  <CircleCheck aria-hidden="true" />
                  {activity.score === null
                    ? 'أنهى الطفل هذه اللعبة'
                    : `أنهى الطفل هذه اللعبة · ${String(activity.score)}%`}
                </p>
              ) : (
                <Link
                  to={playTo(activity)}
                  className={cx(getButtonClassName({ size: 'lg', variant: 'accent' }), styles.cta)}
                  aria-label={`${playLabel(activity)}: ${title}`}
                >
                  <Play aria-hidden="true" />
                  {playLabel(activity)}
                </Link>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
