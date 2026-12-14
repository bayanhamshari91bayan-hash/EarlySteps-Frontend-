import { ArrowLeft, ArrowRight, Clock3, Play, RotateCcw, Target } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';

import { Confetti } from '@/components/players';
import { Button, getButtonClassName } from '@/components/ui/Button';

import type { Difficulty, SessionFigure } from '../real/types';
import { RoundLogContext, type GameRoundAnswer, type RecordRound } from '../shared/roundLog';
import { LearningGameBoard } from './LearningGameBoard';
import { DOMAIN_LABELS } from './registry';
import { LearningSettingsContext, type LearningSettings } from './kit/settings';
import { stopSpeech } from './kit/speech';
import type { LearningGameDefinition, PlayMode } from './types';

import styles from './LearningGameSession.module.css';

export interface LearningGameSessionProps {
  game: LearningGameDefinition;
  level: Difficulty;
  /** Where «العودة» leads; or `onExit` (e.g. closing the Admin preview). */
  exitTo?: string;
  onExit?: () => void;
  exitLabel?: string;
  mode?: PlayMode;
  random?: () => number;
  /**
   * Initial assessment (backend change 2026-12-09): the end screen has one button, `doneLabel`,
   * that hands the round's figures and play time back (no replay); the caller saves them.
   */
  /** `rounds`: what the child answered in each round, for games that have rounds (2026-12-11). */
  onDone?: (
    summary: readonly SessionFigure[],
    seconds: number,
    rounds: readonly GameRoundAnswer[],
  ) => void;
  doneLabel?: string;
}

type Phase =
  | { kind: 'start' }
  | { kind: 'play'; run: number }
  | {
      kind: 'end';
      summary: readonly SessionFigure[];
      seconds: number;
      rounds: readonly GameRoundAnswer[];
    };

function formatSeconds(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return minutes > 0 ? `${String(minutes)} د ${String(rest)} ث` : `${String(rest)} ث`;
}

/**
 * A learning-game session: start screen (place, skill, instruction; the level is chosen from the age and not shown — ADR-031), the game, then an end
 * screen with the game's own measures (coverage, path accuracy, attempts …) and the play time.
 * There is no time limit anywhere. Results are session values only — they are not sent to the
 * server, and the screen says so (no backend contract stores them: BACKEND_REQUIRED_CHANGES.md).
 */
export function LearningGameSession({
  game,
  level,
  exitTo,
  onExit,
  exitLabel = 'العودة إلى ملف الطفل',
  mode = 'training',
  random,
  onDone,
  doneLabel = 'متابعة',
}: LearningGameSessionProps) {
  const [phase, setPhase] = useState<Phase>({ kind: 'start' });
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const started = useRef(0);
  const run = useRef(0);
  const rounds = useRef<GameRoundAnswer[]>([]);
  const recordRound = useCallback<RecordRound>((round) => {
    rounds.current = [...rounds.current, round];
  }, []);
  const heading = useRef<HTMLHeadingElement>(null);
  const settings = useMemo<LearningSettings>(
    () => ({ muted, volume, setMuted, setVolume }),
    [muted, volume],
  );

  useEffect(() => {
    heading.current?.focus();
  }, [phase.kind]);
  useEffect(() => stopSpeech, []);

  const play = () => {
    started.current = performance.now();
    rounds.current = [];
    run.current += 1;
    setPhase({ kind: 'play', run: run.current });
  };
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);
  const complete = useCallback((summary: readonly SessionFigure[]) => {
    stopSpeech();
    const seconds = Math.round((performance.now() - started.current) / 1000);
    // Initial assessment (client revision 2026-12-12): no end screen with figures or play time —
    // the result is handed over at once and the next step follows.
    if (doneRef.current) {
      doneRef.current(summary, seconds, rounds.current);
      return;
    }
    setPhase({ kind: 'end', summary, seconds, rounds: rounds.current });
  }, []);

  const Icon = game.icon;

  if (phase.kind === 'start') {
    return (
      <section
        className={styles.card}
        aria-labelledby="learning-start-title"
        data-domain={game.domain}
      >
        <div className={styles.cover} aria-hidden="true">
          <span className={styles.coverIcon}>
            <Icon />
          </span>
          <span className={styles.coverPlace}>{game.environment}</span>
        </div>
        <p className={styles.domain}>{DOMAIN_LABELS[game.domain]}</p>
        <h2 id="learning-start-title" ref={heading} tabIndex={-1} className={styles.title}>
          {game.name}
        </h2>
        <p className={styles.instruction}>{game.instruction}</p>
        <ul className={styles.facts} aria-label="عن اللعبة">
          <li>
            <Target aria-hidden="true" />
            <span>{game.skill}</span>
          </li>
          <li>
            <Clock3 aria-hidden="true" />
            <span>بلا وقت محدد</span>
          </li>
        </ul>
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
      <section
        className={styles.card}
        aria-labelledby="learning-end-title"
        data-domain={game.domain}
      >
        <Confetti />
        <span className={styles.coverIcon} aria-hidden="true">
          <Icon />
        </span>
        <h2 id="learning-end-title" ref={heading} tabIndex={-1} className={styles.title}>
          أحسنت!
        </h2>
        <p className={styles.instruction}>{`أنهيت «${game.name}»`}</p>
        <dl className={styles.summary} aria-label="ملخص الجولة">
          {phase.summary.map((figure) => (
            <div key={figure.label} className={styles.figure}>
              <dt>{figure.label}</dt>
              <dd>{figure.value}</dd>
            </div>
          ))}
          <div className={styles.figure}>
            <dt>مدة اللعب</dt>
            <dd>{formatSeconds(phase.seconds)}</dd>
          </div>
        </dl>
        {onDone ? (
          <div className={styles.actions}>
            <Button
              size="lg"
              iconEnd={<ArrowLeft aria-hidden="true" />}
              onClick={() => {
                onDone(phase.summary, phase.seconds, phase.rounds);
              }}
            >
              {doneLabel}
            </Button>
          </div>
        ) : (
          <>
            <p className={styles.notice} role="note">
              {onExit
                ? 'معاينة: لا تُسجَّل أي نتيجة.'
                : 'هذه الجولة للتدريب. نتائجها تظهر هنا فقط ولا تُحفظ في الخطة، لأن الخادم لا يدعم حفظ نتائج هذه الألعاب بعد.'}
            </p>
            <div className={styles.actions}>
              <Button size="lg" iconStart={<RotateCcw aria-hidden="true" />} onClick={play}>
                العب مرة أخرى
              </Button>
              {onExit || exitTo === undefined ? (
                <Button
                  variant="outline"
                  size="lg"
                  iconStart={<ArrowRight aria-hidden="true" />}
                  onClick={onExit}
                >
                  {exitLabel}
                </Button>
              ) : (
                <Link
                  to={exitTo}
                  className={getButtonClassName({ variant: 'outline', size: 'lg' })}
                >
                  <ArrowRight aria-hidden="true" />
                  {exitLabel}
                </Link>
              )}
            </div>
          </>
        )}
      </section>
    );
  }

  return (
    <LearningSettingsContext.Provider value={settings}>
      <RoundLogContext.Provider value={recordRound}>
        <section className={styles.play} aria-labelledby="learning-play-title">
          <h2 id="learning-play-title" ref={heading} tabIndex={-1} className="visually-hidden">
            {game.name}
          </h2>
          <LearningGameBoard
            key={phase.run}
            slug={game.slug}
            level={level}
            mode={mode}
            onComplete={complete}
            {...(random ? { random } : {})}
          />
        </section>
      </RoundLogContext.Provider>
    </LearningSettingsContext.Provider>
  );
}
