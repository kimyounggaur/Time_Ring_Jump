import {
  GOOD_WINDOW_MS,
  PERFECT_WINDOW_MS,
  type BeatEvent,
  type JudgementName,
} from "../config";

export type JudgementResult = {
  event: BeatEvent | null;
  judgement: JudgementName;
  deltaMs: number;
  duplicate: boolean;
};

export class JudgementSystem {
  private readonly consumed = new Set<string>();

  constructor(private events: BeatEvent[]) {}

  judge(inputTime: number, latencyOffsetMs: number): JudgementResult {
    const adjustedTime = inputTime - latencyOffsetMs / 1000;
    const event = this.findNearestUnconsumed(adjustedTime);

    if (!event) {
      return { event: null, judgement: "Miss", deltaMs: 0, duplicate: true };
    }

    const deltaMs = Math.round((adjustedTime - event.time) * 1000);
    const judgement = classifyDelta(deltaMs);
    this.consumed.add(event.id);

    return {
      event,
      judgement,
      deltaMs,
      duplicate: false,
    };
  }

  collectExpiredMisses(currentTime: number): JudgementResult[] {
    const threshold = GOOD_WINDOW_MS / 1000;
    const misses: JudgementResult[] = [];

    for (const event of this.events) {
      if (this.consumed.has(event.id)) continue;
      if (currentTime > event.time + threshold) {
        this.consumed.add(event.id);
        misses.push({
          event,
          judgement: "Miss",
          deltaMs: Math.round((currentTime - event.time) * 1000),
          duplicate: false,
        });
      }
    }

    return misses;
  }

  isComplete() {
    return this.consumed.size >= this.events.length;
  }

  reset(events = this.events) {
    this.events = events;
    this.consumed.clear();
  }

  private findNearestUnconsumed(inputTime: number) {
    let nearest: BeatEvent | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const event of this.events) {
      if (this.consumed.has(event.id)) continue;
      const distance = Math.abs(event.time - inputTime);
      if (distance < nearestDistance) {
        nearest = event;
        nearestDistance = distance;
      }
    }

    return nearest;
  }
}

export function classifyDelta(deltaMs: number): JudgementName {
  const distance = Math.abs(deltaMs);
  if (distance <= PERFECT_WINDOW_MS) return "Perfect";
  if (distance <= GOOD_WINDOW_MS) return "Good";
  return "Miss";
}
