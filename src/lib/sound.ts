/**
 * Lightweight Web Audio API sound synthesizer for UMK Spin.
 * Zero external audio assets — works offline and instantly in modern browsers.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private lastTickTime = 0;

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Crisp wooden/mechanical peg click when a slice boundary crosses the pointer.
   * @param speedNormalized 0 (slow) to 1 (fast) for subtle pitch variation
   */
  playTick(speedNormalized = 0.5) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Prevent audio flooding on ultra-fast spins
    if (now - this.lastTickTime < 0.028) return;
    this.lastTickTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "triangle";
    const baseFreq = 580 + Math.min(1, Math.max(0, speedNormalized)) * 340;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.032);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.setValueAtTime(1.4, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.042);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.048);
  }

  /**
   * Celebratory brass/chime fanfare chord when a winner is revealed.
   */
  playWinFanfare() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Uplifting C major arpeggio + warm chord: C5, E5, G5, C6
    const notes = [
      { freq: 523.25, delay: 0, dur: 0.45, vol: 0.16 },
      { freq: 659.25, delay: 0.09, dur: 0.45, vol: 0.16 },
      { freq: 783.99, delay: 0.18, dur: 0.55, vol: 0.18 },
      { freq: 1046.5, delay: 0.28, dur: 0.95, vol: 0.22 },
      // Warm harmony support
      { freq: 523.25, delay: 0.28, dur: 0.9, vol: 0.1 },
      { freq: 659.25, delay: 0.28, dur: 0.9, vol: 0.1 },
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      harmonic.type = "sine";
      osc.frequency.setValueAtTime(note.freq, now + note.delay);
      harmonic.frequency.setValueAtTime(note.freq * 2, now + note.delay);

      const harmonicGain = ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.25, now + note.delay);

      gain.gain.setValueAtTime(0.0001, now + note.delay);
      gain.gain.linearRampToValueAtTime(note.vol, now + note.delay + 0.025);
      gain.gain.exponentialRampToValueAtTime(
        0.0008,
        now + note.delay + note.dur
      );

      osc.connect(gain);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + note.delay);
      harmonic.start(now + note.delay);
      osc.stop(now + note.delay + note.dur + 0.02);
      harmonic.stop(now + note.delay + note.dur + 0.02);
    }
  }
}

export const soundEngine = new SoundEngine();
