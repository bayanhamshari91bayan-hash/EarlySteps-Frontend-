import type { MissionMetrics } from '../mission';
import type { EngineHooks, EngineOptions } from '../types';

/** State shared between the React controller and the Phaser scenes (no Phaser import here). */
export interface Bridge {
  hooks: EngineHooks;
  options: EngineOptions;
  input: { left: boolean; right: boolean; jumpAt: number };
  /** Measures of earlier attempts of the current mission (kept when the child restarts it). */
  carry: MissionMetrics;
  reduced: boolean;
}
