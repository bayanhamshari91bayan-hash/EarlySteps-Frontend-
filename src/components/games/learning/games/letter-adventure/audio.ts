/**
 * Gentle synthesized sound effects for the adventure (Web Audio; nothing downloaded). Soft sine
 * and triangle tones only — no harsh buzzers for mistakes. Silent when muted or unsupported.
 */

export type Sfx = 'jump' | 'land' | 'collect' | 'wrong' | 'word' | 'door' | 'level' | 'tap';

type Note = [
  frequency: number,
  start: number,
  duration: number,
  type?: OscillatorType,
  gain?: number,
];

const SOUNDS: Record<Sfx, readonly Note[]> = {
  jump: [
    [420, 0, 0.12, 'sine', 0.1],
    [640, 0.05, 0.12, 'sine', 0.08],
  ],
  land: [[180, 0, 0.08, 'triangle', 0.06]],
  collect: [
    [784, 0, 0.12, 'sine', 0.14],
    [1047, 0.08, 0.18, 'sine', 0.12],
  ],
  wrong: [
    [330, 0, 0.16, 'triangle', 0.1],
    [294, 0.12, 0.2, 'triangle', 0.08],
  ],
  word: [
    [523, 0, 0.16, 'sine'],
    [659, 0.12, 0.16, 'sine'],
    [784, 0.24, 0.16, 'sine'],
    [1047, 0.36, 0.34, 'sine'],
  ],
  door: [
    [392, 0, 0.3, 'triangle', 0.1],
    [494, 0.1, 0.3, 'triangle', 0.1],
    [587, 0.2, 0.4, 'triangle', 0.1],
  ],
  level: [
    [523, 0, 0.2, 'sine'],
    [784, 0.15, 0.2, 'sine'],
    [1047, 0.3, 0.45, 'sine'],
    [1319, 0.45, 0.5, 'sine', 0.07],
  ],
  tap: [[660, 0, 0.06, 'sine', 0.06]],
};

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return null;
  context ??= new window.AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context;
}

export function playSfx(name: Sfx, volume = 0.8): void {
  const ctx = audio();
  if (!ctx || volume <= 0) return;
  try {
    const now = ctx.currentTime;
    for (const [frequency, start, duration, type = 'sine', gain = 0.12] of SOUNDS[name]) {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      amp.gain.setValueAtTime(0.0001, now + start);
      amp.gain.exponentialRampToValueAtTime(gain * volume, now + start + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
      osc.connect(amp).connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.05);
    }
  } catch {
    // Audio is optional: a failing device never interrupts the game.
  }
}
