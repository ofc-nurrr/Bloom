let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    try {
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffset: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine',
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.04);
}

export function playKeyChime(step: number, muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  // Soft pentatonic ascending music-box notes
  const notes = [523.25, 587.33, 659.25, 783.99];
  const freq = notes[Math.max(0, Math.min(step, notes.length - 1))];
  playTone(ctx, freq, 0, 0.45, 0.055, 'sine');
  playTone(ctx, freq * 2, 0.01, 0.28, 0.016, 'triangle');
}

export function playErrorChime(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 293.66, 0, 0.3, 0.04, 'sine');
  playTone(ctx, 261.63, 0.11, 0.36, 0.036, 'sine');
}

export function playUnlockChord(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  // Dreamy ascending harp arpeggio (Fmaj9 shimmer)
  const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
  chord.forEach((freq, idx) => {
    playTone(ctx, freq, idx * 0.075, 1.35, 0.048, 'sine');
    playTone(ctx, freq * 2, idx * 0.075 + 0.02, 0.65, 0.012, 'triangle');
  });
}

export function playHeartChime(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 659.25, 0, 0.5, 0.042, 'sine');
  playTone(ctx, 987.77, 0.07, 0.65, 0.036, 'sine');
}
