import type { PlayMode } from '@/components/games/learning/types';

import type { Sfx } from './audio';
import type { MissionSpec } from './content';
import type { MissionMetrics, SlotView } from './mission';

/** What the React HUD shows; the Phaser world reports it after every change. */
export interface HudState {
  slots: readonly SlotView[];
  next: string | null;
  wordComplete: boolean;
  doorOpen: boolean;
  hintLevel: number;
}

export type FeedbackTone = 'good' | 'try' | 'info';

export interface EngineHooks {
  ready: () => void;
  hud: (state: HudState) => void;
  feedback: (tone: FeedbackTone, text: string) => void;
  sfx: (name: Sfx) => void;
  /** Optional Arabic audio guidance (the React side decides if it is on). */
  speak: (text: string) => void;
  /** The child went through the right door: the mission's educational measures. */
  missionDone: (metrics: MissionMetrics) => void;
  fail: (error: unknown) => void;
}

export interface EngineOptions {
  mode: PlayMode;
  /** Movement assistance: higher jump, double jump and tap-to-go. */
  assist: boolean;
  random: () => number;
}

export type Direction = 'left' | 'right';

export interface AdventureController {
  startMission: (spec: MissionSpec) => void;
  /** Start the current mission again (letters back in place). */
  restart: () => void;
  input: (direction: Direction, down: boolean) => void;
  jump: () => void;
  releaseAll: () => void;
  setPaused: (paused: boolean) => void;
  setAssist: (assist: boolean) => void;
  /** Next progressive hint (training mode only). */
  hint: () => void;
  destroy: () => void;
}
