/**
 * A soft, cheerful background tune for the learning games, synthesized with Web Audio (no audio
 * files, nothing downloaded). One loop at a time; quiet enough to sit under the spoken
 * instructions. Silently does nothing where Web Audio is unavailable (tests, old browsers).
 */
import { getAudioContext, unlockAudio } from './soundEffects';

/** Melody in C major pentatonic, as [frequency in Hz (0 = rest), beats]. */
const MELODY: readonly (readonly [number, number])[] = [
  [523, 1],
  [659, 1],
  [784, 1],
  [659, 1],
  [880, 1],
  [784, 1],
  [659, 2],
  [587, 1],
  [659, 1],
  [784, 1],
  [587, 1],
  [523, 2],
  [0, 2],
  [659, 1],
  [784, 1],
  [880, 1],
  [1047, 1],
  [880, 1],
  [784, 1],
  [659, 2],
  [587, 1],
  [523, 1],
  [587, 1],
  [659, 1],
  [523, 2],
  [0, 2],
];
/** One bass note per bar of four beats. */
const BASS: readonly number[] = [131, 175, 196, 131, 131, 175, 196, 131];
const BEAT_SECONDS = 0.3;
const MELODY_VOLUME = 0.12;
const BASS_VOLUME = 0.08;
const LOOKAHEAD_SECONDS = 1.2;
const TICK_MS = 300;

let master: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let nextNoteTime = 0;
let noteIndex = 0;
let beatCount = 0;

function note(
  audio: AudioContext,
  output: AudioNode,
  frequency: number,
  start: number,
  duration: number,
  volume: number,
  type: OscillatorType,
): void {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(output);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function schedule(audio: AudioContext, output: AudioNode): void {
  while (nextNoteTime < audio.currentTime + LOOKAHEAD_SECONDS) {
    const step = MELODY[noteIndex % MELODY.length];
    if (!step) return;
    const [frequency, beats] = step;
    const duration = beats * BEAT_SECONDS;
    if (frequency > 0) {
      note(audio, output, frequency, nextNoteTime, duration * 0.9, MELODY_VOLUME, 'triangle');
    }
    for (let beat = 0; beat < beats; beat += 1) {
      if ((beatCount + beat) % 4 === 0) {
        const bass = BASS[Math.floor((beatCount + beat) / 4) % BASS.length] ?? 131;
        note(
          audio,
          output,
          bass,
          nextNoteTime + beat * BEAT_SECONDS,
          BEAT_SECONDS * 3.6,
          BASS_VOLUME,
          'sine',
        );
      }
    }
    beatCount += beats;
    nextNoteTime += duration;
    noteIndex += 1;
  }
}

/** Starts the loop (or only changes its volume when it is already playing). `volume` is 0–1. */
export function startBackgroundMusic(volume = 1): void {
  const audio = unlockAudio();
  if (!audio) return;
  if (!master) {
    master = audio.createGain();
    master.connect(audio.destination);
  }
  master.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), audio.currentTime);
  if (timer !== null) return;
  const output = master;
  nextNoteTime = audio.currentTime + 0.1;
  noteIndex = 0;
  beatCount = 0;
  schedule(audio, output);
  timer = setInterval(() => {
    schedule(audio, output);
  }, TICK_MS);
}

/** Stops the loop; notes already scheduled fade out at once. */
export function stopBackgroundMusic(): void {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
  const audio = getAudioContext();
  if (audio && master) {
    master.gain.setValueAtTime(0, audio.currentTime);
    master.disconnect();
    master = null;
  }
}
