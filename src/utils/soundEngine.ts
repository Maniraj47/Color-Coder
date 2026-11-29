import { ColorId, CONSOLE_COLORS } from '../types/game';

class HardwareAudioSynth {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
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

  /**
   * Plays a crisp physical plastic button tactile click + optional pitched LED pip.
   */
  public playColorButtonPress(colorId: ColorId) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const spec = CONSOLE_COLORS[colorId] || CONSOLE_COLORS[0];

    // 1. Short mechanical switch transient (high-pitched click)
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1400, now);
    clickOsc.frequency.exponentialRampToValueAtTime(180, now + 0.025);
    clickGain.gain.setValueAtTime(0.18, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.026);

    // 2. Clean electronic piezo tone corresponding to the color button
    const toneOsc = ctx.createOscillator();
    const toneGain = ctx.createGain();
    toneOsc.type = 'sine';
    toneOsc.frequency.setValueAtTime(spec.freqHz, now + 0.01);
    toneGain.gain.setValueAtTime(0.12, now + 0.01);
    toneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    toneOsc.connect(toneGain);
    toneGain.connect(ctx.destination);
    toneOsc.start(now + 0.01);
    toneOsc.stop(now + 0.1);
  }

  /**
   * Subtle mechanical click for rocker switches, slot navigation, or clearing.
   */
  public playSwitchClick(high = true) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(high ? 920 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.035);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  /**
   * Sequential feedback reveal chime when a guess row is evaluated.
   */
  public playFeedbackReveal(feedback: ('EXACT' | 'MISPLACED' | 'NONE')[]) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    feedback.forEach((f, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (f === 'EXACT') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, start);
        osc.frequency.setValueAtTime(1174.66, start + 0.035);
        gain.gain.setValueAtTime(0.14, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.08);
      } else if (f === 'MISPLACED') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.33, start);
        gain.gain.setValueAtTime(0.11, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.075);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, start);
        gain.gain.setValueAtTime(0.06, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.05);
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.085);
    });
  }

  /**
   * Startup boot sequence arpeggio chime.
   */
  public playBootChime() {
    const ctx = this.getContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.07;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  /**
   * Victory electronic fanfare.
   */
  public playVictoryFanfare() {
    const ctx = this.getContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const timings = [0, 0.09, 0.18, 0.27, 0.42, 0.54];
    const durations = [0.08, 0.08, 0.08, 0.13, 0.1, 0.32];
    const now = ctx.currentTime;

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + timings[i];
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.16, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + durations[i]);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + durations[i] + 0.01);
    });
  }

  /**
   * Defeat descending dual-tone buzzer.
   */
  public playDefeatBuzzer() {
    const ctx = this.getContext();
    if (!ctx) return;

    const notes = [392.0, 349.23, 311.13, 261.63];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.14;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.14);
    });
  }
}

export const hardwareAudio = new HardwareAudioSynth();
