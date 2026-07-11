import { describe, expect, it } from "vitest";
import { createBeatSchedule } from "../config";
import { levels } from "../data/levels";
import { JudgementSystem, classifyDelta } from "./JudgementSystem";

describe("JudgementSystem", () => {
  it("keeps perfect and good boundaries stable", () => {
    expect(classifyDelta(70)).toBe("Perfect");
    expect(classifyDelta(-70)).toBe("Perfect");
    expect(classifyDelta(130)).toBe("Good");
    expect(classifyDelta(-130)).toBe("Good");
    expect(classifyDelta(131)).toBe("Miss");
  });

  it("consumes one beat only once", () => {
    const events = createBeatSchedule(levels[0], 4, 1);
    const judgement = new JudgementSystem(events);

    const first = judgement.judge(4.02, 0);
    const second = judgement.judge(4.03, 0);

    expect(first.event?.id).toBe(events[0].id);
    expect(first.judgement).toBe("Perfect");
    expect(second.event?.id).toBe(events[1].id);
  });

  it("marks expired beats as misses", () => {
    const events = createBeatSchedule(levels[0], 2, 1);
    const judgement = new JudgementSystem(events);
    const misses = judgement.collectExpiredMisses(2.2);

    expect(misses).toHaveLength(1);
    expect(misses[0].judgement).toBe("Miss");
  });
});
