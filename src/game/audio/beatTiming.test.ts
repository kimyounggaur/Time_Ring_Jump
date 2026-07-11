import { describe, expect, it } from "vitest";
import { createBeatSchedule, secondsPerBeat } from "../config";
import { levels } from "../data/levels";

describe("beat timing", () => {
  it("calculates seconds per beat from BPM", () => {
    expect(secondsPerBeat(60)).toBe(1);
    expect(secondsPerBeat(120)).toBe(0.5);
  });

  it("creates beat events with audio-time spacing", () => {
    const level = levels[0];
    const events = createBeatSchedule(level, 10, 1);

    expect(events).toHaveLength(4);
    expect(events[0].time).toBe(10);
    expect(events[1].time).toBeCloseTo(10 + 60 / level.bpm, 6);
  });
});
