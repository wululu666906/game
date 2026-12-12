/**
 * Playful procedural Web Audio synthesizer for Pinefall Plow.
 * Zero external audio assets — generates warm engine purr, crisp snow crunches,
 * drift whooshes, marimba combo chimes, snowman boings, cocoa sparkles, and shop dings.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private driftNoise: AudioBufferSourceNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private unlocked = false;
  private lastCrunchTime = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.45, this.ctx.currentTime, 0.04);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.45;
      this.masterGain.connect(this.ctx.destination);

      // Pre-build 1.5s white noise buffer for snow scrape & drift whoosh
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 1.5);
      const buffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      this.startContinuousLoops();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.unlocked = true;
  }

  private startContinuousLoops(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    // 1. Cozy warm vintage truck engine purr (low-pass filtered triangle)
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 54;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start();

    this.engineOsc = osc;
    this.engineFilter = filter;
    this.engineGain = gain;

    // 2. Continuous snow drift whoosh (bandpass noise)
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;

    const dFilter = this.ctx.createBiquadFilter();
    dFilter.type = 'bandpass';
    dFilter.frequency.value = 950;
    dFilter.Q.value = 1.1;

    const dGain = this.ctx.createGain();
    dGain.gain.value = 0;

    noise.connect(dFilter);
    dFilter.connect(dGain);
    dGain.connect(this.masterGain);
    noise.start();

    this.driftNoise = noise;
    this.driftFilter = dFilter;
    this.driftGain = dGain;
  }

  public updateDrivingAudio(
    active: boolean,
    speedNorm: number,
    isDrifting: boolean,
    isBoosting: boolean
  ): void {
    if (!this.unlocked || !this.ctx || !this.engineOsc || !this.engineGain || !this.engineFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      if (this.driftGain) this.driftGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    const clampedSpeed = Math.max(0, Math.min(1.5, speedNorm));
    const targetFreq = 48 + clampedSpeed * 68 + (isBoosting ? 24 : 0);
    const targetCutoff = 160 + clampedSpeed * 280 + (isBoosting ? 220 : 0);
    const targetVol = 0.065 + Math.min(1, clampedSpeed) * 0.075 + (isBoosting ? 0.03 : 0);

    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(targetCutoff, now, 0.06);
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.08);

    if (this.driftGain && this.driftFilter) {
      const driftVol = isDrifting ? 0.14 : 0;
      this.driftGain.gain.setTargetAtTime(driftVol, now, 0.05);
      this.driftFilter.frequency.setTargetAtTime(isDrifting ? 1150 + clampedSpeed * 350 : 700, now, 0.06);
    }
  }

  public playSnowCrunch(tilesCleared: number, deepCount: number): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCrunchTime < 0.055) return;
    this.lastCrunchTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const pitchVar = 0.92 + Math.random() * 0.16;
    filter.frequency.value = (deepCount > 0 ? 520 : 880) * pitchVar;
    filter.Q.value = deepCount > 0 ? 1.5 : 0.9;

    const gain = this.ctx.createGain();
    const peak = Math.min(0.24, 0.08 + tilesCleared * 0.03 + deepCount * 0.04);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 0.8, 0.14);
  }

  public playComboStep(multiplier: number): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || this.muted) return;
    // Playful alpine marimba/bell pentatonic scale
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, multiplier - 1))];
    this.playBellTone(freq, 0.16, 0.22, 'triangle');
    this.playBellTone(freq * 1.5, 0.07, 0.14, 'sine', 0.03);
  }

  public playComboBank(): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playBellTone(f, 0.14, 0.28, 'triangle', idx * 0.055);
    });
  }

  public playSnowmanBonk(): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.22);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);

    this.playBellTone(880, 0.1, 0.18, 'triangle', 0.06);
  }

  public playCocoaPickup(): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || this.muted) return;
    this.playBellTone(659.25, 0.14, 0.18, 'sine', 0);
    this.playBellTone(880.0, 0.14, 0.22, 'sine', 0.07);
    this.playBellTone(1318.5, 0.12, 0.28, 'triangle', 0.14);
  }

  public playUpgradeBuy(): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || this.muted) return;
    // Playful brass workshop cash-register ding!
    this.playBellTone(783.99, 0.16, 0.18, 'triangle', 0);
    this.playBellTone(1174.66, 0.18, 0.38, 'sine', 0.075);
    this.playBellTone(1567.98, 0.12, 0.35, 'triangle', 0.11);
  }

  public playHeavyThud(): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playShiftFanfare(victory: boolean): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || this.muted) return;
    const melody = victory
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [440, 392, 349.23, 293.66];
    melody.forEach((f, idx) => {
      this.playBellTone(f, 0.17, 0.36, 'triangle', idx * 0.09);
    });
  }

  private playBellTone(
    freq: number,
    volume: number,
    duration: number,
    type: OscillatorType,
    delaySec = 0
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  public dispose(): void {
    try {
      this.engineOsc?.stop();
      this.driftNoise?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore already-closed audio context
    }
    this.ctx = null;
  }
}
