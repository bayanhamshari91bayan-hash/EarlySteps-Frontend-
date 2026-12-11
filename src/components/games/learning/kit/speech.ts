/**
 * Optional Arabic audio through the browser's own speech synthesis. Nothing is downloaded and no
 * recording is invented: when the device has no Arabic voice the game says so and the text stays
 * on screen. Pronunciation quality depends on the device voice (documented limitation).
 */
export function speechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function arabicVoice(): SpeechSynthesisVoice | null {
  if (!speechAvailable()) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((voice) => /^ar(-|_|$)/i.test(voice.lang) && voice.localService) ??
    voices.find((voice) => /^ar(-|_|$)/i.test(voice.lang)) ??
    null
  );
}

export interface SpeakOptions {
  /** 0–1; the game's volume control. */
  volume?: number;
  /** Slower speech for young children. */
  rate?: number;
}

/** Speaks Arabic text. Returns false when no Arabic voice is available on this device. */
export function speakArabic(text: string, { volume = 1, rate = 0.8 }: SpeakOptions = {}): boolean {
  const voice = arabicVoice();
  if (!voice) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = rate;
    utterance.volume = volume;
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeech(): void {
  if (speechAvailable()) window.speechSynthesis.cancel();
}
