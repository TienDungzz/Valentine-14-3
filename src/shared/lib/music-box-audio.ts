export interface MusicBoxAudioController {
  isEnabled(): boolean;
  setEnabled(enabled: boolean): void;
  playRevealChime(): void;
  playWindupChime(step: 1 | 2 | 3): void;
  playStarChime(order: number): void;
  playFinaleChime(): void;
  dispose(): void;
}

interface WindowWithWebkitAudio extends Window {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

// Gentle 3/4 D-major crystal music-box waltz motif (Hz, null = soft rest)
const WALTZ_NOTES_HZ: readonly (number | null)[] = [
  587.33, // D5
  739.99, // F#5
  880.0, // A5
  1174.66, // D6
  1108.73, // C#6
  880.0, // A5
  739.99, // F#5
  null,
  659.25, // E5
  783.99, // G5
  987.77, // B5
  1174.66, // D6
  987.77, // B5
  880.0, // A5
  739.99, // F#5
  null,
  493.88, // B4
  587.33, // D5
  739.99, // F#5
  987.77, // B5
  880.0, // A5
  739.99, // F#5
  659.25, // E5
  null,
  554.37, // C#5
  659.25, // E5
  880.0, // A5
  1108.73, // C#6
  880.0, // A5
  739.99, // F#5
  587.33, // D5
  null,
];

// 14 crystalline bell notes in D major pentatonic/diatonic across 2 octaves
const STAR_SCALE_HZ: readonly number[] = [
  587.33, // 1: D5
  659.25, // 2: E5
  739.99, // 3: F#5
  880.0, // 4: A5
  987.77, // 5: B5
  1108.73, // 6: C#6
  1174.66, // 7: D6
  1318.51, // 8: E6
  1479.98, // 9: F#6
  1318.51, // 10: E6
  1174.66, // 11: D6
  987.77, // 12: B5
  880.0, // 13: A5
  1479.98, // 14: F#6
];

const WINDUP_CHORDS_HZ: Readonly<Record<1 | 2 | 3, readonly number[]>> = {
  1: [587.33, 739.99, 880.0],
  2: [659.25, 880.0, 1108.73],
  3: [739.99, 987.77, 1174.66, 1479.98],
};

const WALTZ_STEP_MS = 460;
const MASTER_VOLUME = 0.22;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as WindowWithWebkitAudio;
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export function createMusicBoxAudio(): MusicBoxAudioController {
  let enabled = false;
  let disposed = false;
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let lowpass: BiquadFilterNode | null = null;
  let loopTimer: number | null = null;
  let melodyIndex = 0;

  const ensureContext = (): boolean => {
    if (disposed) {
      return false;
    }
    if (ctx && masterGain && lowpass) {
      return true;
    }
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) {
      return false;
    }
    try {
      ctx = new AudioCtx();
      lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 3400;
      lowpass.Q.value = 0.6;

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;

      lowpass.connect(masterGain);
      masterGain.connect(ctx.destination);
      return true;
    } catch {
      ctx = null;
      masterGain = null;
      lowpass = null;
      return false;
    }
  };

  const pluckTine = (
    frequency: number,
    delaySeconds = 0,
    peakGain = 0.24,
    decaySeconds = 1.85,
  ): void => {
    if (!enabled || disposed || !ctx || !lowpass) {
      return;
    }

    const startTime = ctx.currentTime + delaySeconds;
    const endTime = startTime + decaySeconds;

    // Fundamental pure music-box bell tone
    const fundamental = ctx.createOscillator();
    fundamental.type = 'sine';
    fundamental.frequency.setValueAtTime(frequency, startTime);

    const fundamentalEnv = ctx.createGain();
    fundamentalEnv.gain.setValueAtTime(0.0001, startTime);
    fundamentalEnv.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
    fundamentalEnv.gain.exponentialRampToValueAtTime(0.0001, endTime);

    fundamental.connect(fundamentalEnv);
    fundamentalEnv.connect(lowpass);

    // Subtle 2nd harmonic warmth
    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(frequency * 2, startTime);

    const overtoneEnv = ctx.createGain();
    overtoneEnv.gain.setValueAtTime(0.0001, startTime);
    overtoneEnv.gain.linearRampToValueAtTime(peakGain * 0.2, startTime + 0.006);
    overtoneEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + decaySeconds * 0.55);

    overtone.connect(overtoneEnv);
    overtoneEnv.connect(lowpass);

    // Delicate metallic tine attack transient
    const tinePing = ctx.createOscillator();
    tinePing.type = 'triangle';
    tinePing.frequency.setValueAtTime(frequency * 4.02, startTime);

    const pingEnv = ctx.createGain();
    pingEnv.gain.setValueAtTime(0.0001, startTime);
    pingEnv.gain.linearRampToValueAtTime(peakGain * 0.08, startTime + 0.003);
    pingEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.065);

    tinePing.connect(pingEnv);
    pingEnv.connect(lowpass);

    fundamental.start(startTime);
    overtone.start(startTime);
    tinePing.start(startTime);

    fundamental.stop(endTime + 0.02);
    overtone.stop(startTime + decaySeconds * 0.58);
    tinePing.stop(startTime + 0.08);
  };

  const stopLoop = (): void => {
    if (loopTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(loopTimer);
      loopTimer = null;
    }
  };

  const startLoop = (): void => {
    stopLoop();
    if (!enabled || disposed || typeof window === 'undefined') {
      return;
    }

    const playNextStep = (): void => {
      if (!enabled || disposed) {
        return;
      }
      const note = WALTZ_NOTES_HZ[melodyIndex % WALTZ_NOTES_HZ.length];
      melodyIndex = (melodyIndex + 1) % WALTZ_NOTES_HZ.length;
      if (note !== null && note !== undefined) {
        pluckTine(note, 0, 0.16, 1.9);
      }
    };

    playNextStep();
    loopTimer = window.setInterval(playNextStep, WALTZ_STEP_MS);
  };

  return {
    isEnabled(): boolean {
      return enabled;
    },

    setEnabled(next: boolean): void {
      if (disposed || enabled === next) {
        return;
      }
      enabled = next;

      if (enabled) {
        if (!ensureContext() || !ctx || !masterGain) {
          return;
        }
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {
            // Browser blocked autoplay until next gesture
          });
        }
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
        masterGain.gain.linearRampToValueAtTime(MASTER_VOLUME, now + 0.22);
        startLoop();
      } else {
        stopLoop();
        if (ctx && masterGain) {
          const now = ctx.currentTime;
          masterGain.gain.cancelScheduledValues(now);
          masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
          masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.16);
        }
      }
    },

    playRevealChime(): void {
      if (!enabled || !ensureContext()) {
        return;
      }
      const chord = [587.33, 739.99, 880.0, 1174.66];
      chord.forEach((hz, idx) => {
        pluckTine(hz, idx * 0.075, 0.22, 2.1);
      });
    },

    playWindupChime(step: 1 | 2 | 3): void {
      if (!enabled || !ensureContext()) {
        return;
      }
      const chord = WINDUP_CHORDS_HZ[step];
      chord.forEach((hz, idx) => {
        pluckTine(hz, idx * 0.09, 0.24, 2.0);
      });
    },

    playStarChime(order: number): void {
      if (!enabled || !ensureContext()) {
        return;
      }
      const idx = Math.max(0, Math.min(STAR_SCALE_HZ.length - 1, order - 1));
      const root = STAR_SCALE_HZ[idx] ?? 880.0;
      pluckTine(root, 0, 0.24, 1.9);
      pluckTine(root * 1.5, 0.06, 0.11, 1.4);
    },

    playFinaleChime(): void {
      if (!enabled || !ensureContext()) {
        return;
      }
      const arpeggio = [587.33, 739.99, 880.0, 1108.73, 1174.66, 1479.98];
      arpeggio.forEach((hz, idx) => {
        pluckTine(hz, idx * 0.09, 0.22, 2.5);
      });
    },

    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      enabled = false;
      stopLoop();
      if (ctx) {
        void ctx.close().catch(() => {
          // Ignore close errors during teardown
        });
        ctx = null;
      }
      masterGain = null;
      lowpass = null;
    },
  };
}
