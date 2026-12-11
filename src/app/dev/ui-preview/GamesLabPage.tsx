import { Link, useParams, useSearchParams } from 'react-router';

import {
  DOMAIN_LABELS,
  LEARNING_GAME_LIST,
  LEVEL_LABELS,
  LearningGameSession,
  resolveLearningGame,
  type Difficulty,
} from '@/components/games';
import { DEV_PREVIEW_PATHS } from '@/constants/routes';

import styles from './preview.module.css';

const LEVELS: readonly Difficulty[] = ['easy', 'medium', 'hard'];

function asLevel(value: string | null): Difficulty | null {
  return LEVELS.find((level) => level === value) ?? null;
}

/**
 * Development-only lab: every learning game at every level it supports, in training or
 * assessment mode, for browser and touch QA. Nothing here is saved anywhere.
 */
export function GamesLabPage() {
  const { slug } = useParams();
  const [search] = useSearchParams();
  const game = resolveLearningGame(slug);
  const mode = search.get('mode') === 'assessment' ? 'assessment' : 'training';

  if (game) {
    const level = asLevel(search.get('level')) ?? game.levels[0] ?? 'easy';
    return (
      <LearningGameSession
        key={`${game.slug}-${level}-${mode}`}
        game={game}
        level={level}
        mode={mode}
        exitTo={DEV_PREVIEW_PATHS.gamesLab}
        exitLabel="العودة إلى المختبر"
      />
    );
  }

  return (
    <section className={styles.labPage} aria-labelledby="games-lab-title">
      <h1 id="games-lab-title">مختبر الألعاب (للتطوير فقط)</h1>
      <p>كل لعبة بكل مستوى تدعمه. لا يُحفظ أي شيء.</p>
      {(Object.keys(DOMAIN_LABELS) as (keyof typeof DOMAIN_LABELS)[]).map((domain) => (
        <section key={domain} aria-label={DOMAIN_LABELS[domain]}>
          <h2>{DOMAIN_LABELS[domain]}</h2>
          <ul className={styles.labList}>
            {LEARNING_GAME_LIST.filter((entry) => entry.domain === domain).map((entry) => (
              <li key={entry.slug} className={styles.labItem}>
                <strong>{entry.name}</strong>
                <span>
                  {entry.levels.map((level) => (
                    <span key={level} className={styles.labLinks}>
                      <Link to={`${DEV_PREVIEW_PATHS.gamesLab}/${entry.slug}?level=${level}`}>
                        {LEVEL_LABELS[level].name}
                      </Link>
                      <Link
                        to={`${DEV_PREVIEW_PATHS.gamesLab}/${entry.slug}?level=${level}&mode=assessment`}
                      >
                        تقييم
                      </Link>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
