import { describe, expect, it } from "vitest";
import { createBeatSchedule } from "../config";
import { levels } from "./levels";

describe("level data", () => {
  it("keeps accent beats inside each meter", () => {
    for (const level of levels) {
      expect(level.accentBeats.length).toBeGreaterThan(0);
      for (const beat of level.accentBeats) {
        expect(beat).toBeGreaterThanOrEqual(1);
        expect(beat).toBeLessThanOrEqual(level.meter.beatsPerBar);
      }
    }
  });

  it("matches ring count to bars and meter", () => {
    for (const level of levels) {
      const events = createBeatSchedule(level, 0);
      expect(events).toHaveLength(level.bars * level.meter.beatsPerBar);
    }
  });

  it("removes visual guide after first bar in first-bar mode", () => {
    const level = levels.find((item) => item.guideMode === "first-bar");
    expect(level).toBeDefined();
    const events = createBeatSchedule(level!, 0);
    expect(events.filter((event) => event.bar === 1).every((event) => event.guideVisible)).toBe(true);
    expect(events.filter((event) => event.bar === 2).every((event) => !event.guideVisible)).toBe(true);
  });
});
