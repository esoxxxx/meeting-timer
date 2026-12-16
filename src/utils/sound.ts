let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  return audioCtx;
}

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {
      // Ignore autoplay errors until direct gesture
    });
  }
}

function scheduleTone(
  ctx: AudioContext,
  frequency: number,
  startTime: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine'
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.05);
}

/**
 * Plays a gentle, refined harmonic chime when entering the warning phase.
 */
export function playWarningChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const now = ctx.currentTime + 0.02;
  // Soft E5 + gentle octave shimmer
  scheduleTone(ctx, 659.25, now, 1.3, 0.085, 'sine');
  scheduleTone(ctx, 1318.5, now, 0.8, 0.022, 'sine');
}

/**
 * Plays a warm, dignified two-pulse meeting gong when time is up.
 */
export function playFinishGong(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const now = ctx.currentTime + 0.02;

  // First warm chime: C5 + G5 + D6 harmonic overtone
  scheduleTone(ctx, 523.25, now, 2.6, 0.14, 'sine');
  scheduleTone(ctx, 783.99, now + 0.015, 2.2, 0.075, 'sine');
  scheduleTone(ctx, 1174.66, now + 0.025, 1.5, 0.028, 'sine');
  scheduleTone(ctx, 261.63, now, 2.4, 0.055, 'triangle');

  // Second softer resonance pulse for unmistakable yet calm closure
  const second = now + 0.75;
  scheduleTone(ctx, 659.25, second, 2.9, 0.12, 'sine');
  scheduleTone(ctx, 987.77, second + 0.015, 2.3, 0.055, 'sine');
  scheduleTone(ctx, 329.63, second, 2.6, 0.04, 'triangle');

  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([120, 80, 140]);
    } catch {
      // Vibration not allowed or unsupported
    }
  }
}
