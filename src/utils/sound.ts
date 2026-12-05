class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType, volume: number, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTilePick() {
    this.playTone(460, 0.07, 'triangle', 0.08);
  }

  playTilePlace() {
    this.playTone(620, 0.09, 'sine', 0.1);
  }

  playHintChime() {
    this.playTone(784, 0.14, 'sine', 0.09, 0);
    this.playTone(1046.5, 0.2, 'sine', 0.08, 0.07);
  }

  playValidSolve() {
    this.playTone(523.25, 0.15, 'triangle', 0.1, 0);
    this.playTone(659.25, 0.15, 'triangle', 0.1, 0.08);
    this.playTone(783.99, 0.22, 'triangle', 0.12, 0.16);
    this.playTone(1046.5, 0.35, 'sine', 0.11, 0.25);
  }

  playErrorShake() {
    this.playTone(185, 0.14, 'sawtooth', 0.06, 0);
    this.playTone(150, 0.16, 'sawtooth', 0.05, 0.08);
  }

  playTick() {
    this.playTone(880, 0.04, 'sine', 0.03);
  }
}

export const soundEngine = new SoundEngine();
