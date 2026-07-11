import type { JudgementName } from "../config";

type AudioContextLike = AudioContext;

export class Sfx {
  private context: AudioContextLike | null = null;

  get currentTime() {
    return this.context?.currentTime ?? performance.now() / 1000;
  }

  get ready() {
    return this.context?.state === "running";
  }

  async unlock() {
    if (!this.context) {
      this.context = new AudioContext();
    }

    if (this.context.state !== "running") {
      await this.context.resume();
    }

    this.playUnlockTone();
    return this.context;
  }

  getContext() {
    return this.context;
  }

  playBeat(time: number, accent: boolean, muted: boolean) {
    if (!this.context || muted) return;
    const frequency = accent ? 740 : 430;
    const duration = accent ? 0.075 : 0.045;
    this.playTone(frequency, time, duration, accent ? 0.08 : 0.045, "sine");
  }

  playJump(judgement: JudgementName, time: number, muted: boolean) {
    if (!this.context || muted) return;
    const frequencies: Record<JudgementName, number> = {
      Perfect: 880,
      Good: 660,
      Miss: 180,
    };
    this.playTone(frequencies[judgement], time, 0.085, judgement === "Miss" ? 0.05 : 0.08, "triangle");
  }

  stop() {
    this.context?.close();
    this.context = null;
  }

  private playUnlockTone() {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.playTone(560, now, 0.04, 0.035, "sine");
    this.playTone(760, now + 0.045, 0.04, 0.03, "sine");
  }

  private playTone(
    frequency: number,
    time: number,
    duration: number,
    peakGain: number,
    type: OscillatorType,
  ) {
    if (!this.context) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peakGain, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  }
}
