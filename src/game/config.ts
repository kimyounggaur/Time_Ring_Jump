export const LOGICAL_WIDTH = 360;
export const LOGICAL_HEIGHT = 640;

export const PERFECT_WINDOW_MS = 70;
export const GOOD_WINDOW_MS = 130;
export const SCHEDULER_INTERVAL_MS = 25;
export const SCHEDULER_LOOKAHEAD_SEC = 0.1;
export const VISUAL_LEAD_SEC = 2.35;
export const PLAY_LEAD_IN_SEC = 0.85;

export type JudgementName = "Perfect" | "Good" | "Miss";

export type Meter = {
  beatsPerBar: 2 | 3 | 4;
  beatUnit: 4;
};

export type BeatJumpLevel = {
  id: string;
  title: string;
  subtitle: string;
  meter: Meter;
  bpm: number;
  bars: number;
  guideMode: "full" | "first-bar" | "off";
  accentBeats: number[];
  learningGoal: string;
  question: {
    type: "identify-meter" | "identify-accent";
    prompt: string;
    choices: string[];
    answer: string;
    explanation: string;
  };
};

export type BeatEvent = {
  id: string;
  index: number;
  bar: number;
  beatInBar: number;
  time: number;
  isAccent: boolean;
  accentWeight: "strong" | "medium" | "light";
  guideVisible: boolean;
};

export const secondsPerBeat = (bpm: number) => 60 / bpm;

export function meterLabel(meter: Meter) {
  return `${meter.beatsPerBar}/${meter.beatUnit}`;
}

export function createBeatSchedule(
  level: BeatJumpLevel,
  startTime: number,
  bars = level.bars,
): BeatEvent[] {
  const step = secondsPerBeat(level.bpm);
  const events: BeatEvent[] = [];

  for (let barIndex = 0; barIndex < bars; barIndex += 1) {
    for (let beatIndex = 0; beatIndex < level.meter.beatsPerBar; beatIndex += 1) {
      const beatInBar = (beatIndex + 1) as BeatEvent["beatInBar"];
      const isAccent = level.accentBeats.includes(beatInBar);
      const totalIndex = barIndex * level.meter.beatsPerBar + beatIndex;
      const guideVisible =
        level.guideMode === "full" ||
        (level.guideMode === "first-bar" && barIndex === 0);

      events.push({
        id: `${level.id}-${barIndex + 1}-${beatInBar}`,
        index: totalIndex,
        bar: barIndex + 1,
        beatInBar,
        time: startTime + totalIndex * step,
        isAccent,
        accentWeight: isAccent ? (beatInBar === 1 ? "strong" : "medium") : "light",
        guideVisible,
      });
    }
  }

  return events;
}
