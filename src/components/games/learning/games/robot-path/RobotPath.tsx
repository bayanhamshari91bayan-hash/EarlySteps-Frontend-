import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Eraser, Play, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';

import { cx } from '@/utils/classNames';

import { outOf } from '@/components/games/learning/kit/format';
import { GameFrame, type Feedback } from '@/components/games/learning/kit/GameFrame';
import { useGameSound } from '@/components/games/learning/kit/settings';
import type { LearningGameProps } from '@/components/games/learning/types';
import { key, mazesFor, runProgram, shortest, type Command, type Point } from './maze';

import kit from '@/components/games/learning/kit/kit.module.css';
import styles from './RobotPath.module.css';

const COMMANDS: { id: Command; label: string; Icon: ComponentType<{ 'aria-hidden'?: boolean }> }[] =
  [
    { id: 'up', label: 'أعلى', Icon: ArrowUp },
    { id: 'down', label: 'أسفل', Icon: ArrowDown },
    { id: 'left', label: 'يسار', Icon: ArrowLeft },
    { id: 'right', label: 'يمين', Icon: ArrowRight },
  ];
const COMMAND_INFO = Object.fromEntries(COMMANDS.map((entry) => [entry.id, entry])) as Record<
  Command,
  (typeof COMMANDS)[number]
>;
const MAX_PROGRAM = 16;
const STEP_MS = 420;

/** Robot programming: build a list of arrow commands, run it, watch the robot and debug the plan. */
export function RobotPath({ level, mode, onComplete, random = Math.random }: LearningGameProps) {
  const mazes = useMemo(() => mazesFor(level, random), [level, random]);
  const [index, setIndex] = useState(0);
  const [program, setProgram] = useState<Command[]>([]);
  const [robot, setRobot] = useState<Point | null>(null);
  const [running, setRunning] = useState(false);
  const [crash, setCrash] = useState<number | null>(null);
  const [solved, setSolved] = useState(0);
  const [runs, setRuns] = useState(0);
  const [extraSteps, setExtraSteps] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const timers = useRef<number[]>([]);
  const sound = useGameSound();
  const maze = mazes[index];

  useEffect(
    () => () => {
      timers.current.forEach((id) => {
        window.clearTimeout(id);
      });
    },
    [],
  );

  if (!maze) return null;
  const at = robot ?? maze.start;
  const best = shortest(maze);

  const nextMaze = (ok: boolean, length: number) => {
    const nextSolved = solved + (ok ? 1 : 0);
    const nextExtra = extraSteps + (ok ? Math.max(0, length - best) : 0);
    setSolved(nextSolved);
    setExtraSteps(nextExtra);
    timers.current.push(
      window.setTimeout(() => {
        setRunning(false);
        setProgram([]);
        setRobot(null);
        setCrash(null);
        setFeedback(null);
        if (index + 1 < mazes.length) {
          setIndex(index + 1);
          return;
        }
        sound('win');
        onComplete([
          { label: 'متاهات محلولة', value: outOf(nextSolved, mazes.length) },
          { label: 'مرات التشغيل', value: String(runs + 1) },
          { label: 'خطوات زائدة عن أقصر طريق', value: String(nextExtra) },
        ]);
      }, 1400),
    );
  };

  const run = () => {
    if (running || program.length === 0) return;
    sound('tap');
    setRuns(runs + 1);
    setRunning(true);
    setCrash(null);
    setFeedback(null);
    const result = runProgram(maze, program);
    result.path.forEach((point, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setRobot(point);
        }, i * STEP_MS),
      );
    });
    timers.current.push(
      window.setTimeout(() => {
        if (result.reached) {
          sound('correct');
          setFeedback({
            tone: 'good',
            text:
              result.path.length - 1 === best
                ? 'رائع! أقصر طريق ممكن.'
                : 'وصل الروبوت إلى العَلَم!',
          });
          nextMaze(true, program.length);
          return;
        }
        let text = 'لم يصل الروبوت إلى العَلَم بعد.';
        if (result.crashedAt !== null) {
          text = `توقّف الروبوت عند الأمر رقم ${String(result.crashedAt + 1)}: الطريق مسدود.`;
          setCrash(result.crashedAt);
        } else if (!result.gotStar) {
          text = 'يجب أن يأخذ الروبوت النجمة قبل العَلَم.';
        }
        if (mode === 'assessment') {
          sound('tap');
          setFeedback({ tone: 'info', text: 'تم تسجيل المحاولة.' });
          nextMaze(false, program.length);
          return;
        }
        sound('wrong');
        setFeedback({ tone: 'try', text: `${text} عدّل البرنامج وجرّب مرة أخرى.` });
        setRunning(false);
      }, result.path.length * STEP_MS),
    );
  };

  const edit = (next: Command[]) => {
    if (running) return;
    setProgram(next);
    setRobot(null);
    setCrash(null);
  };

  return (
    <GameFrame
      scene="lab"
      place="مختبر الروبوت"
      instruction={
        maze.star
          ? 'رتّب الأوامر ليأخذ الروبوت النجمة ثم يصل إلى العَلَم.'
          : 'رتّب الأوامر ليصل الروبوت إلى العَلَم، ثم شغّل.'
      }
      step={{ current: index + 1, total: mazes.length }}
      mode={mode}
      hints={['عُدّ المربعات بين الروبوت والهدف.', `أقصر طريق فيه ${String(best)} أوامر.`]}
      feedback={feedback}
    >
      <div className={kit.split}>
        <div
          className={styles.grid}
          style={{ gridTemplateColumns: `repeat(${String(maze.cols)}, 1fr)` }}
          dir="ltr"
          role="img"
          aria-label={`متاهة ${String(maze.rows)} في ${String(maze.cols)}، الروبوت في الصف ${String(at.r + 1)} العمود ${String(at.c + 1)}`}
        >
          {Array.from({ length: maze.rows * maze.cols }, (_, i) => {
            const point = { r: Math.floor(i / maze.cols), c: i % maze.cols };
            const id = key(point);
            const wall = maze.walls.has(id);
            const isRobot = key(at) === id;
            return (
              <span key={id} className={cx(styles.cell, wall && styles.wall)}>
                {key(maze.flag) === id && !isRobot ? <span className={styles.flag}>⚑</span> : null}
                {maze.star && key(maze.star) === id && !isRobot ? (
                  <span className={styles.star}>★</span>
                ) : null}
                {isRobot ? (
                  <svg viewBox="0 0 40 40" className={styles.robot} aria-hidden="true">
                    <rect
                      x="8"
                      y="10"
                      width="24"
                      height="20"
                      rx="5"
                      fill="#6366f1"
                      stroke="#1e293b"
                      strokeWidth="2"
                    />
                    <circle cx="16" cy="19" r="3" fill="#fff" />
                    <circle cx="24" cy="19" r="3" fill="#fff" />
                    <path d="M20 10 V4" stroke="#1e293b" strokeWidth="2" />
                    <circle cx="20" cy="4" r="2.5" fill="#f59e0b" />
                    <rect x="12" y="30" width="5" height="6" fill="#1e293b" />
                    <rect x="23" y="30" width="5" height="6" fill="#1e293b" />
                  </svg>
                ) : null}
              </span>
            );
          })}
        </div>
        <div className={styles.console}>
          <div className={styles.commands} role="group" aria-label="أوامر الحركة">
            {COMMANDS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={cx(kit.tile, styles.command)}
                disabled={running || program.length >= MAX_PROGRAM}
                aria-label={`أضف أمر ${label}`}
                onClick={() => {
                  sound('tap');
                  edit([...program, id]);
                }}
              >
                <Icon aria-hidden />
                <span className={kit.tileLabel}>{label}</span>
              </button>
            ))}
          </div>
          <ol className={styles.program} aria-label="البرنامج">
            {program.length === 0 ? (
              <li className={styles.empty}>البرنامج فارغ. أضف أوامر.</li>
            ) : null}
            {program.map((command, i) => {
              const { Icon, label } = COMMAND_INFO[command];
              return (
                <li key={i}>
                  <button
                    type="button"
                    className={cx(styles.instruction, crash === i && styles.instructionCrash)}
                    aria-label={`الأمر ${String(i + 1)}: ${label}. اضغط لحذفه`}
                    disabled={running}
                    onClick={() => {
                      edit(program.filter((_, n) => n !== i));
                    }}
                  >
                    <span className={styles.instructionNumber}>{i + 1}</span>
                    <Icon aria-hidden />
                  </button>
                </li>
              );
            })}
          </ol>
          <div className={kit.row}>
            <button
              type="button"
              className={kit.tool}
              disabled={running || program.length === 0}
              onClick={() => {
                edit(program.slice(0, -1));
              }}
            >
              <Undo2 aria-hidden="true" />
              <span className={kit.toolText}>احذف الأخير</span>
            </button>
            <button
              type="button"
              className={kit.tool}
              disabled={running || program.length === 0}
              onClick={() => {
                edit([]);
              }}
            >
              <Eraser aria-hidden="true" />
              <span className={kit.toolText}>امسح الكل</span>
            </button>
            <button
              type="button"
              className={kit.primary}
              disabled={running || program.length === 0}
              onClick={run}
            >
              <Play aria-hidden="true" />
              شغّل
            </button>
          </div>
        </div>
      </div>
    </GameFrame>
  );
}
