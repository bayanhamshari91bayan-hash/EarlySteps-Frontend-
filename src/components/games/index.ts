export {
  buildGameSlug,
  engineFor,
  GAME_TEMPLATE_LIST,
  GAME_TEMPLATES,
  gameSlugSuffix,
  resolveGameTemplate,
} from './registry';
export { GameChallenge } from './shared/GameChallenge';
export { GameStage, type GameStageProps } from './shared/GameStage';
export {
  GAME_SLUGS,
  type ChallengeProps,
  type GameOption,
  type GameQuestion,
  type GameSlug,
  type GameTemplate,
} from './types';
export {
  DEFAULT_REAL_GAME,
  difficultyForAge,
  DIFFICULTIES,
  isRetiredRealGame,
  OFFERED_REAL_GAME_LIST,
  REAL_GAME_LIST,
  REAL_GAME_SLUGS,
  REAL_GAMES,
  RealGameSession,
  resolveRealGame,
  type Difficulty,
  type RealGameDefinition,
  type RealGameSlug,
  type SessionFigure,
} from './real';
export { describeGame, levelsText, type GameSummary } from './catalog';
export {
  DOMAIN_LABELS,
  fixedLevel,
  LEARNING_DOMAINS,
  LEARNING_GAME_LIST,
  LEARNING_GAME_SLUGS,
  LEARNING_GAMES,
  LearningGameSession,
  LEVEL_LABELS,
  levelFor,
  levelForAge,
  resolveLearningGame,
  supportedLevel,
  type LearningDomain,
  type LearningGameDefinition,
  type LearningGameSlug,
  type LearningGameSessionProps,
  type PlayMode,
} from './learning';
export {
  READY_TESTS,
  readyTestFor,
  readyTestsFor,
  type ReadyOption,
  type ReadyQuestion,
  type ReadyTest,
} from './ready-tests/readyTests';
export { scoreFromSummary, type GameScore } from './sessionScore';
export { type GameRoundAnswer } from './shared/roundLog';
