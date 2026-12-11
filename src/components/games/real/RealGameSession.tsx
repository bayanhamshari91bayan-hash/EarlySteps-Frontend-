import { Panorama } from '@/components/games/arcade/Panorama';
import { Arcade } from '@/components/games/arcade/Arcade';
import { boards } from '../arcade/missions';
import { useContext } from 'react';
import { GameAudio } from '../shared/gameAudio';
import { playSoundEffect } from '@/components/players/soundEffects';
import { Confetti } from '@/components/players';
import { World } from '@/components/games/shared/World';
import { Guide } from '@/components/games/shared/Adventure';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Button, getButtonClassName } from '@/components/ui/Button';

import { RealGameBoard } from './RealGameBoard';
import type { Difficulty, RealGameDefinition, SessionFigure } from './types';
import { RoundLogContext, type GameRoundAnswer, type RecordRound } from '../shared/roundLog';

import styles from './RealGameSession.module.css';

export interface RealGameSessionProps {
  game: RealGameDefinition;
  /** From the child's age (client revision 2026-11: no level choice on screen). */
  difficulty: Difficulty;
  /** «العودة للخطة». */
  exitTo: string;
  exitLabel?: string;
  random?: () => number;
  /**
   * Training plan (client revision 2026-12-11): the end screen has one button, `doneLabel`, that
   * hands the round's figures and play time back (no replay); the caller saves them.
   */
  /** `rounds`: each mission the child played (2026-12-11). */
  onDone?:
    | ((
        summary: readonly SessionFigure[],
        seconds: number,
        rounds: readonly GameRoundAnswer[],
      ) => void)
    | undefined;
  doneLabel?: string;
}

type Phase =
  | { kind: 'start' }
  | { kind: 'play'; run: number }
  | { kind: 'end'; summary: readonly SessionFigure[] };

/**
 * A real game session: a short start screen (picture, name, one-line instruction and «ابدأ اللعب»
 * — no level picker: the content size follows the child's age), the game itself, then a completion screen with the session's own figures and
 * «العب مرة أخرى». Games are always replayable. The figures are session values only: they are not
 * sent to the server (no backend contract stores a real-game result — BACKEND_REQUESTS).
 */
export function RealGameSession(props: RealGameSessionProps) {
  return (
    <World id={props.game.slug} level={props.difficulty}>
      <Session {...props} />
    </World>
  );
}
function Session({
  game,
  difficulty,
  exitTo,
  exitLabel = 'العودة للخطة',
  random,
  onDone,
  doneLabel = 'حفظ النتيجة',
}: RealGameSessionProps) {
  const [phase, setPhase] = useState<Phase>({ kind: 'start' });
  const audible = useContext(GameAudio);
  const started = useRef(0);
  const [seconds, setSeconds] = useState(0);
  const rounds = useRef<GameRoundAnswer[]>([]);
  const recordRound = useCallback<RecordRound>((round) => {
    rounds.current = [...rounds.current, round];
  }, []);
  const run = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [phase.kind]);

  const play = () => {
    started.current = performance.now();
    rounds.current = [];
    run.current += 1;
    setPhase({ kind: 'play', run: run.current });
  };
  const complete = useCallback(
    (summary: readonly SessionFigure[]) => {
      if (audible) playSoundEffect('win');
      setSeconds(Math.round((performance.now() - started.current) / 1000));
      setPhase({ kind: 'end', summary });
    },
    [audible],
  );

  const simple = {
    'memory-pairs': 'اقلب بطاقتين. أين التوأم؟',
    'sort-and-match': 'خذ الصورة وضعها في سلّتها.',
    'target-catch': 'المس البالون المطلوب.',
    'sequence-train': 'ضع البطاقات في القطار بالترتيب.',
    'learning-maze': 'حرّك السلحفاة بإصبعك أو بالأسهم.',
  };
  const instruction = difficulty === 'easy' ? simple[game.slug] : game.instruction;
  const Icon = game.icon;
  if (phase.kind === 'start') {
    return (
      <section className={styles.card} aria-labelledby="game-start-title">
        <Panorama id={game.slug} />
        <h2 id="game-start-title" ref={headingRef} tabIndex={-1} className={styles.title}>
          {game.name}
        </h2>
        <p className="visually-hidden">{game.instruction}</p>
        <Button
          size="lg"
          className={styles.start}
          iconStart={<Play aria-hidden="true" />}
          onClick={play}
        >
          ابدأ اللعب
        </Button>
      </section>
    );
  }

  if (phase.kind === 'end') {
    return (
      <section className={styles.card} aria-labelledby="game-end-title">
        <Confetti />
        <span className={styles.bigEmoji} aria-hidden="true">
          🏆
        </span>
        <h2 id="game-end-title" ref={headingRef} tabIndex={-1} className={styles.title}>
          أحسنت!
        </h2>
        <p className={styles.instruction}>أنهيت اللعبة بنجاح</p>
        <p>
          {onDone
            ? `وقت اللعب بالثواني ${String(seconds)}`
            : `وقت اللعب بالثواني ${String(seconds)} · هذه الجولة للتدريب فقط ولا تُحفظ في الخطة.`}
        </p>
        <dl className={styles.summary} aria-label="ملخص اللعب">
          {phase.summary.map((figure) => (
            <div key={figure.label} className={styles.figure}>
              <dt>{figure.label}</dt>
              <dd>{figure.value}</dd>
            </div>
          ))}
        </dl>
        {onDone ? (
          <div className={styles.actions}>
            <Button
              size="lg"
              onClick={() => {
                onDone(phase.summary, seconds, rounds.current);
              }}
            >
              {doneLabel}
            </Button>
          </div>
        ) : (
          <div className={styles.actions}>
            <Button size="lg" iconStart={<RotateCcw aria-hidden="true" />} onClick={play}>
              العب مرة أخرى
            </Button>
            <Link to={exitTo} className={getButtonClassName({ variant: 'outline', size: 'lg' })}>
              <ArrowRight aria-hidden="true" />
              {exitLabel}
            </Link>
          </div>
        )}
      </section>
    );
  }

  return (
    <RoundLogContext.Provider value={recordRound}>
      <section className={styles.play} aria-labelledby="game-play-title">
        <header className="visually-hidden">
          <span className={styles.playIcon} aria-hidden="true">
            <Icon />
          </span>
          <h2 id="game-play-title" ref={headingRef} tabIndex={-1} className={styles.playTitle}>
            {game.name}
          </h2>
        </header>
        <Guide instruction={instruction} />
        <Arcade
          key={phase.run}
          id={game.slug}
          difficulty={difficulty}
          make={() => boards(game.slug, difficulty)}
          finish={(result) => {
            complete([
              { label: 'المهام المكتملة', value: String(result.total) },
              { label: 'محاولات إضافية', value: String(result.mistakes) },
            ]);
          }}
        >
          <RealGameBoard
            key={phase.run}
            slug={game.slug}
            difficulty={difficulty}
            onComplete={complete}
            {...(random ? { random } : {})}
          />
        </Arcade>
      </section>
    </RoundLogContext.Provider>
  );
}
