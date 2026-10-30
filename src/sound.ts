type SoundName = 'build' | 'sell' | 'upgrade' | 'research' | 'achievement' | 'link' | 'copy';

interface Note {
  at: number;
  freq: number;
  dur: number;
  gain: number;
  type: OscillatorType;
}

const SOUNDS: Record<SoundName, Note[]> = {
  build: [
    { at: 0, freq: 392, dur: 0.11, gain: 0.045, type: 'triangle' },
    { at: 0.09, freq: 523.25, dur: 0.16, gain: 0.04, type: 'triangle' },
  ],
  sell: [
    { at: 0, freq: 880, dur: 0.06, gain: 0.03, type: 'sine' },
    { at: 0.06, freq: 1174.66, dur: 0.1, gain: 0.028, type: 'sine' },
  ],
  upgrade: [
    { at: 0, freq: 523.25, dur: 0.09, gain: 0.04, type: 'triangle' },
    { at: 0.07, freq: 659.25, dur: 0.09, gain: 0.04, type: 'triangle' },
    { at: 0.14, freq: 783.99, dur: 0.14, gain: 0.038, type: 'triangle' },
  ],
  research: [
    { at: 0, freq: 440, dur: 0.22, gain: 0.028, type: 'sine' },
    { at: 0.08, freq: 554.37, dur: 0.22, gain: 0.026, type: 'sine' },
    { at: 0.16, freq: 659.25, dur: 0.26, gain: 0.024, type: 'sine' },
  ],
  achievement: [
    { at: 0, freq: 523.25, dur: 0.12, gain: 0.045, type: 'triangle' },
    { at: 0.09, freq: 659.25, dur: 0.12, gain: 0.042, type: 'triangle' },
    { at: 0.18, freq: 783.99, dur: 0.12, gain: 0.04, type: 'triangle' },
    { at: 0.27, freq: 1046.5, dur: 0.2, gain: 0.035, type: 'triangle' },
  ],
  link: [{ at: 0, freq: 660, dur: 0.08, gain: 0.032, type: 'sine' }],
  copy: [
    { at: 0, freq: 523.25, dur: 0.07, gain: 0.035, type: 'triangle' },
    { at: 0.05, freq: 659.25, dur: 0.07, gain: 0.033, type: 'triangle' },
    { at: 0.1, freq: 783.99, dur: 0.1, gain: 0.03, type: 'triangle' },
  ],
};

let enabled = true;
let context: AudioContext | null = null;

export function setSoundEnabled(value: boolean): void {
  enabled = value;
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!context) {
    const AudioCtor =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') {
    void context.resume().catch(() => undefined);
  }
  return context;
}

export function playSound(name: SoundName): void {
  if (!enabled) return;
  const ctx = audio();
  if (!ctx) return;
  const start = ctx.currentTime + 0.01;
  for (const note of SOUNDS[name]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.type;
    osc.frequency.setValueAtTime(note.freq, start + note.at);
    gain.gain.setValueAtTime(0.0001, start + note.at);
    gain.gain.exponentialRampToValueAtTime(note.gain, start + note.at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.at + note.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start + note.at);
    osc.stop(start + note.at + note.dur + 0.03);
  }
}
