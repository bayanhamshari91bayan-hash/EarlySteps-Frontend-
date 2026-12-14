import { lazy, Suspense, type ComponentType } from 'react';

import type { LearningGameProps, LearningGameSlug } from './types';

import styles from './kit/kit.module.css';

/** One code-split chunk per game: a child downloads only the game they play. */
const GAMES: Record<LearningGameSlug, ComponentType<LearningGameProps>> = {
  'letter-coloring': lazy(() =>
    import('./games/letter-coloring/LetterColoring').then((m) => ({ default: m.LetterColoring })),
  ),
  'letter-tracing': lazy(() =>
    import('./games/letter-tracing/LetterTracing').then((m) => ({ default: m.LetterTracing })),
  ),
  'free-writing': lazy(() =>
    import('./games/free-writing/FreeWriting').then((m) => ({ default: m.FreeWriting })),
  ),
  'letter-connect': lazy(() =>
    import('./games/letter-connect/LetterConnect').then((m) => ({ default: m.LetterConnect })),
  ),
  'letter-puzzle': lazy(() =>
    import('./games/letter-puzzle/LetterPuzzle').then((m) => ({ default: m.LetterPuzzle })),
  ),
  'missing-letter': lazy(() =>
    import('./games/missing-letter/MissingLetter').then((m) => ({ default: m.MissingLetter })),
  ),
  'letter-sorting': lazy(() =>
    import('./games/letter-sorting/LetterSorting').then((m) => ({ default: m.LetterSorting })),
  ),
  'letter-positions': lazy(() =>
    import('./games/letter-positions/LetterPositions').then((m) => ({
      default: m.LetterPositions,
    })),
  ),
  'word-factory': lazy(() =>
    import('./games/word-factory/WordFactory').then((m) => ({ default: m.WordFactory })),
  ),
  'reading-adventure': lazy(() =>
    import('./games/reading-adventure/ReadingAdventure').then((m) => ({
      default: m.ReadingAdventure,
    })),
  ),
  'word-picture': lazy(() =>
    import('./games/word-picture/WordPicture').then((m) => ({ default: m.WordPicture })),
  ),
  'listen-match': lazy(() =>
    import('./games/listen-match/ListenMatch').then((m) => ({ default: m.ListenMatch })),
  ),
  'story-order': lazy(() =>
    import('./games/story-order/StoryOrder').then((m) => ({ default: m.StoryOrder })),
  ),
  'sentence-rail': lazy(() =>
    import('./games/sentence-rail/SentenceRail').then((m) => ({ default: m.SentenceRail })),
  ),
  'reading-comprehension': lazy(() =>
    import('./games/reading-comprehension/ReadingComprehension').then((m) => ({
      default: m.ReadingComprehension,
    })),
  ),
  'number-tracing': lazy(() =>
    import('./games/number-tracing/NumberTracing').then((m) => ({ default: m.NumberTracing })),
  ),
  'count-connect': lazy(() =>
    import('./games/count-connect/CountConnect').then((m) => ({ default: m.CountConnect })),
  ),
  'smart-market': lazy(() =>
    import('./games/smart-market/SmartMarket').then((m) => ({ default: m.SmartMarket })),
  ),
  'math-balance': lazy(() =>
    import('./games/math-balance/MathBalance').then((m) => ({ default: m.MathBalance })),
  ),
  'number-bridge': lazy(() =>
    import('./games/number-bridge/NumberBridge').then((m) => ({ default: m.NumberBridge })),
  ),
  'math-rocket': lazy(() =>
    import('./games/math-rocket/MathRocket').then((m) => ({ default: m.MathRocket })),
  ),
  'number-line': lazy(() =>
    import('./games/number-line/NumberLine').then((m) => ({ default: m.NumberLine })),
  ),
  'fraction-pizza': lazy(() =>
    import('./games/fraction-pizza/FractionPizza').then((m) => ({ default: m.FractionPizza })),
  ),
  'clock-master': lazy(() =>
    import('./games/clock-master/ClockMaster').then((m) => ({ default: m.ClockMaster })),
  ),
  'shape-builder': lazy(() =>
    import('./games/shape-builder/ShapeBuilder').then((m) => ({ default: m.ShapeBuilder })),
  ),
  'hidden-objects': lazy(() =>
    import('./games/hidden-objects/HiddenObjects').then((m) => ({ default: m.HiddenObjects })),
  ),
  'spot-difference': lazy(() =>
    import('./games/spot-difference/SpotDifference').then((m) => ({ default: m.SpotDifference })),
  ),
  'visual-memory': lazy(() =>
    import('./games/visual-memory/VisualMemory').then((m) => ({ default: m.VisualMemory })),
  ),
  'auditory-memory': lazy(() =>
    import('./games/auditory-memory/AuditoryMemory').then((m) => ({ default: m.AuditoryMemory })),
  ),
  'pattern-complete': lazy(() =>
    import('./games/pattern-complete/PatternComplete').then((m) => ({
      default: m.PatternComplete,
    })),
  ),
  'memory-panel': lazy(() =>
    import('./games/memory-panel/MemoryPanel').then((m) => ({ default: m.MemoryPanel })),
  ),
  'traffic-controller': lazy(() =>
    import('./games/traffic-controller/TrafficController').then((m) => ({
      default: m.TrafficController,
    })),
  ),
  'robot-path': lazy(() =>
    import('./games/robot-path/RobotPath').then((m) => ({ default: m.RobotPath })),
  ),
  'shape-rotation': lazy(() =>
    import('./games/shape-rotation/ShapeRotation').then((m) => ({ default: m.ShapeRotation })),
  ),
  'logic-sorting': lazy(() =>
    import('./games/logic-sorting/LogicSorting').then((m) => ({ default: m.LogicSorting })),
  ),
  // Prototype: Phaser loads only when this game is played (its own chunk).
  'letter-adventure': lazy(() =>
    import('./games/letter-adventure/LetterAdventure').then((m) => ({
      default: m.LetterAdventure,
    })),
  ),
  'number-stars': lazy(() =>
    import('./games/number-games/NumberGames').then((m) => ({ default: m.NumberStarsGame })),
  ),
  'sticks-addition': lazy(() =>
    import('./games/number-games/NumberGames').then((m) => ({ default: m.SticksAdditionGame })),
  ),
  'robot-charge': lazy(() =>
    import('./games/number-games/NumberGames').then((m) => ({ default: m.RobotChargeGame })),
  ),
};

export interface LearningGameBoardProps extends LearningGameProps {
  slug: LearningGameSlug;
}

export function LearningGameBoard({ slug, ...props }: LearningGameBoardProps) {
  const Game = GAMES[slug];
  return (
    <Suspense
      fallback={
        <p className={styles.note} role="status">
          نجهّز اللعبة…
        </p>
      }
    >
      <Game {...props} />
    </Suspense>
  );
}
