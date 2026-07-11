import {
  SCHEDULER_INTERVAL_MS,
  SCHEDULER_LOOKAHEAD_SEC,
  type BeatEvent,
} from "../config";
import { Sfx } from "./Sfx";

type AudioClockOptions = {
  getMuted: () => boolean;
  onBeatScheduled?: (event: BeatEvent) => void;
  onBeatReached?: (event: BeatEvent) => void;
  onComplete?: () => void;
};

export class AudioClock {
  private timer: number | null = null;
  private reachTimers: number[] = [];
  private scheduledIndex = 0;
  private completed = false;

  constructor(
    private readonly context: AudioContext,
    private readonly sfx: Sfx,
  ) {}

  start(events: BeatEvent[], options: AudioClockOptions) {
    this.stop();
    this.scheduledIndex = 0;
    this.completed = false;

    const tick = () => {
      const now = this.context.currentTime;

      while (
        this.scheduledIndex < events.length &&
        events[this.scheduledIndex].time <= now + SCHEDULER_LOOKAHEAD_SEC
      ) {
        const event = events[this.scheduledIndex];
        this.sfx.playBeat(event.time, event.isAccent, options.getMuted());
        options.onBeatScheduled?.(event);

        const delay = Math.max(0, (event.time - now) * 1000);
        const reachTimer = window.setTimeout(() => options.onBeatReached?.(event), delay);
        this.reachTimers.push(reachTimer);
        this.scheduledIndex += 1;
      }

      if (!this.completed && events.length > 0) {
        const lastEvent = events[events.length - 1];
        if (now > lastEvent.time + 0.45) {
          this.completed = true;
          options.onComplete?.();
        }
      }
    };

    tick();
    this.timer = window.setInterval(tick, SCHEDULER_INTERVAL_MS);
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.reachTimers.forEach((timer) => window.clearTimeout(timer));
    this.reachTimers = [];
  }
}
