import { createContext, useCallback, useContext } from 'react';

import { playSoundEffect, type SoundEffect } from '@/components/players/soundEffects';

export interface LearningSettings {
  muted: boolean;
  /** Speech volume 0–1. */
  volume: number;
  setMuted: (muted: boolean) => void;
  setVolume: (volume: number) => void;
}

export const LearningSettingsContext = createContext<LearningSettings>({
  muted: false,
  volume: 0.8,
  setMuted: () => undefined,
  setVolume: () => undefined,
});

export function useLearningSettings(): LearningSettings {
  return useContext(LearningSettingsContext);
}

/** Gentle synthesized sound effects that respect the session's mute switch. */
export function useGameSound(): (effect: SoundEffect) => void {
  const { muted } = useLearningSettings();
  return useCallback(
    (effect: SoundEffect) => {
      if (!muted) playSoundEffect(effect);
    },
    [muted],
  );
}
