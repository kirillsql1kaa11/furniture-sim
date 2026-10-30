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
  if (!value) stopMusic();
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

const CHORDS: number[][] = [
  [130.81, 196.0, 246.94, 329.63],
  [110.0, 164.81, 220.0, 261.63],
  [87.31, 174.61, 220.0, 261.63],
  [98.0, 146.83, 196.0, 246.94],
];
const MELODY = [523.25, 587.33, 659.25, 783.99];
const CHORD_SECONDS = 4.8;
let musicTimer: number | null = null;
let musicBus: GainNode | null = null;
let nextChord = 0;
let chordIndex = 0;

function musicOutput(ctx: AudioContext): GainNode {
  if (!musicBus) {
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.9;
    musicBus.connect(ctx.destination);
  }
  return musicBus;
}

function musicNote(
  ctx: AudioContext,
  freq: number,
  at: number,
  duration: number,
  level: number,
  type: OscillatorType,
): void {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  filter.type = 'lowpass';
  filter.frequency.value = 1100;
  filter.Q.value = 0.4;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + 1.1);
  gain.gain.setValueAtTime(level, at + duration - 0.8);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(musicOutput(ctx));
  osc.start(at);
  osc.stop(at + duration + 0.05);
}

function scheduleMusic(): void {
  if (!enabled || !context || context.state !== 'running') return;
  const now = context.currentTime;
  if (nextChord < now) nextChord = now + 0.3;
  while (nextChord < now + 1.5) {
    const chord = CHORDS[chordIndex % CHORDS.length];
    for (const freq of chord) {
      musicNote(context, freq, nextChord, CHORD_SECONDS - 0.4, 0.0055, 'sine');
    }
    musicNote(context, chord[0] / 2, nextChord, CHORD_SECONDS - 0.6, 0.006, 'triangle');
    if (chordIndex % 2 === 0) {
      const melody = MELODY[(chordIndex / 2) % MELODY.length];
      musicNote(context, melody, nextChord + 1.8, 1.9, 0.007, 'sine');
    }
    nextChord += CHORD_SECONDS;
    chordIndex += 1;
  }
}

export function startMusic(): void {
  if (!enabled || musicTimer !== null || typeof window === 'undefined') return;
  const ctx = audio();
  if (!ctx) return;
  const bus = musicOutput(ctx);
  bus.gain.cancelScheduledValues(ctx.currentTime);
  bus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.15);
  nextChord = ctx.currentTime + 0.4;
  chordIndex = 0;
  musicTimer = window.setInterval(scheduleMusic, 800);
  scheduleMusic();
}

export function stopMusic(): void {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
  if (musicBus && context) {
    const now = context.currentTime;
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setTargetAtTime(0.0001, now, 0.08);
  }
}
