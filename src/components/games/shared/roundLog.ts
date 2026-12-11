import { createContext, useContext } from 'react';

/**
 * One round of a game as the specialist sees it (client revision 2026-12-11): the question or
 * task, what the child did, the correct answer when there is one, and the attempts it took.
 * Saved with the plan game (`complete-game` → `answers`).
 */
export interface GameRoundAnswer {
  prompt: string;
  childAnswer: string | null;
  correctAnswer: string | null;
  isCorrect: boolean | null;
  attempts: number | null;
}

export type RecordRound = (round: GameRoundAnswer) => void;

const ignore: RecordRound = () => undefined;

/** Provided by the game sessions; engines without rounds never use it. */
export const RoundLogContext = createContext<RecordRound>(ignore);

/** The current session's round recorder (does nothing outside a session, e.g. in previews). */
export function useRoundLog(): RecordRound {
  return useContext(RoundLogContext);
}
