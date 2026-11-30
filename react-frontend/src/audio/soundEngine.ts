class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(value: boolean) {
    this.enabled = value;
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.14,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.tone(540, 0.07, 'triangle', 0.11, 0, 740);
  }

  playPickup() {
    this.tone(420, 0.08, 'sine', 0.11, 0, 620);
  }

  playPlace() {
    this.tone(210, 0.09, 'triangle', 0.16, 0, 120);
    this.tone(520, 0.06, 'sine', 0.07, 0.015, 640);
  }

  playClear(combo = 1) {
    const base = 440 * Math.pow(1.06, Math.min(combo - 1, 6));
    const ratios = [1, 1.25, 1.5, 2];
    ratios.forEach((ratio, idx) => {
      this.tone(base * ratio, 0.22, 'triangle', 0.14, idx * 0.045);
    });
  }

  playHammer() {
    this.tone(160, 0.16, 'sawtooth', 0.16, 0, 55);
    this.tone(720, 0.14, 'triangle', 0.12, 0.03, 280);
  }

  playReward() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.tone(freq, 0.24, 'triangle', 0.13, i * 0.06);
    });
  }

  playLevelUp() {
    [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
      this.tone(freq, 0.28, 'sine', 0.14, i * 0.07);
    });
  }

  playGameOver() {
    [392, 349.23, 311.13, 261.63].forEach((freq, i) => {
      this.tone(freq, 0.24, 'triangle', 0.12, i * 0.1);
    });
  }
}

export const soundEngine = new SoundEngine();

