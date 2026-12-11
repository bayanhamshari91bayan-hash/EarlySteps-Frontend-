import { Panorama } from '@/components/games/arcade/Panorama';
import { Arcade } from '@/components/games/arcade/Arcade';
import { adventures } from '../games/adventures';
import { REAL_GAME_LIST, RealGameSession } from '@/components/games';
import { useSearchParams } from 'react-router';
import { World } from '@/components/games/shared/World';

import { Home, RotateCcw, SearchX } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';

import {
  Confetti,
  PlayerShell,
  ResultPanel,
  SoundToggle,
  starsForScore,
  useSoundEffects,
} from '@/components/players';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button, getButtonClassName } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

import { findGame, type GameDefinition } from '@/features/activities/data/games';
import { GAME_COMPONENTS } from '@/features/activities/games/registry';
import type { GameResult } from '@/features/activities/games/types';
import { useRoleArea } from '@/hooks/useRoleArea';

import { PracticeNotice } from '../components/PracticeNotice';

import styles from './GamePlayerPage.module.css';
import { getResultSummary, getResultTitle } from './gameResultText';

type Phase = { name: 'start' } | { name: 'playing' } | { name: 'result'; result: GameResult };

const ALL_GAMES_LABEL = 'كل الألعاب';

/** Full-screen game player (Replit `/games/:id/play`): start → play → result. Local state only. */
export function GamePlayerPage() {
  const { gameId } = useParams();
  const game = findGame(gameId);
  const { paths } = useRoleArea();
  const sound = useSoundEffects();

  const [params] = useSearchParams();
  const level = params.get('level');
  const board = REAL_GAME_LIST.find((item) => item.slug === gameId);
  if (board)
    return (
      <PlayerShell
        exitTo={paths.games}
        title={board.name}
        category="neutral"
        emoji={board.emoji}
        width="wide"
      >
        <RealGameSession
          key={board.slug}
          game={board}
          difficulty={level === 'medium' || level === 'hard' ? level : 'easy'}
          exitTo={paths.games}
          exitLabel={ALL_GAMES_LABEL}
        />
      </PlayerShell>
    );
  if (!game) {
    return (
      <PlayerShell exitTo={paths.games} title="اللعبة غير موجودة" category="neutral" emoji="🎮">
        <div className={styles.notFound}>
          <EmptyState
            icon={<SearchX />}
            title="لم نجد هذه اللعبة"
            description="قد يكون الرابط غير صحيح. اختر لعبة من قائمة الألعاب."
            action={
              <Link to={paths.games} className={getButtonClassName()}>
                {ALL_GAMES_LABEL}
              </Link>
            }
          />
        </div>
      </PlayerShell>
    );
  }

  return (
    <PlayerShell
      exitTo={paths.games}
      title={game.title}
      category={game.category}
      emoji={game.emoji}
      end={<SoundToggle isMuted={sound.isMuted} onToggle={sound.toggleMuted} />}
    >
      <World id={game.id} quiet>
        <GameSession key={game.id} game={game} gamesPath={paths.games} sound={sound} />
      </World>
    </PlayerShell>
  );
}

interface GameSessionProps {
  game: GameDefinition;
  gamesPath: string;
  sound: ReturnType<typeof useSoundEffects>;
}

function GameSession({ game, gamesPath, sound }: GameSessionProps) {
  const [phase, setPhase] = useState<Phase>({ name: 'start' });
  const [attempt, setAttempt] = useState(0);
  const [params] = useSearchParams();
  const requested = params.get('level');
  const stageLevel =
    requested === 'easy' || requested === 'medium' || requested === 'hard'
      ? requested
      : game.difficulty;
  const Game = GAME_COMPONENTS[game.id];

  if (phase.name === 'start') {
    return (
      <section className="arc-start">
        <h2>كيف ألعب؟</h2>
        <Panorama id={game.id} />
        <Button
          size="lg"
          onClick={() => {
            setPhase({ name: 'playing' });
          }}
        >
          ابدأ اللعبة
        </Button>
      </section>
    );
  }

  if (phase.name === 'result') {
    const { result } = phase;
    return (
      <>
        <Confetti />
        <PracticeNotice />
        <ResultPanel
          category={game.category}
          title={getResultTitle(result)}
          scoreText={getResultSummary(result)}
          stars={starsForScore(result.correct, result.total)}
          actions={
            <>
              <Button
                size="lg"
                iconStart={<RotateCcw aria-hidden="true" />}
                onClick={() => {
                  setAttempt((count) => count + 1);
                  setPhase({ name: 'start' });
                }}
              >
                العب مرة أخرى
              </Button>
              <Link
                to={gamesPath}
                className={getButtonClassName({ variant: 'outline', size: 'lg' })}
              >
                <Home aria-hidden="true" />
                {ALL_GAMES_LABEL}
              </Link>
            </>
          }
        />
      </>
    );
  }

  return (
    <>
      <h2 className="visually-hidden">{game.title}</h2>
      <Arcade
        key={attempt}
        id={game.id}
        difficulty={stageLevel}
        make={() => adventures(game.id, stageLevel)}
        sound={sound.play}
        finish={(r) => {
          sound.play('win');
          setPhase({
            name: 'result',
            result: {
              correct: r.correct,
              total: r.total,
              summary:
                'أنهيت ' +
                String(r.total) +
                ' مهام. من المحاولة الأولى ' +
                String(r.correct) +
                ' · وقت اللعب بالثواني ' +
                String(r.seconds),
            },
          });
        }}
      >
        <Card>
          <Game
            key={attempt}
            sound={sound}
            onFinish={(result) => {
              sound.play('win');
              setPhase({ name: 'result', result });
            }}
          />
        </Card>
      </Arcade>
    </>
  );
}
