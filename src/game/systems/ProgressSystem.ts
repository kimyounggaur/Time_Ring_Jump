import type { BeatJumpLevel, JudgementName } from "../config";
import { meterLabel } from "../config";

export type StoredLevelProgress = {
  bestAccuracy: number;
  bestStars: number;
};

export type ProgressState = {
  levels: Record<string, StoredLevelProgress>;
  meterMastery: Record<string, number>;
  latencyOffsetMs: number;
  muted: boolean;
  vibration: boolean;
  lowSensory: boolean;
};

export type ResultSummary = {
  total: number;
  perfect: number;
  good: number;
  miss: number;
  accuracy: number;
  rhythmScore: number;
  theoryScore: number;
  applicationScore: number;
  stars: number;
  lastBarPassed: boolean;
};

const STORAGE_KEY = "beat-ring-jump-progress-v1";

export const defaultProgress: ProgressState = {
  levels: {},
  meterMastery: {},
  latencyOffsetMs: 0,
  muted: false,
  vibration: true,
  lowSensory: false,
};

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress;
    return { ...defaultProgress, ...JSON.parse(raw) };
  } catch {
    return defaultProgress;
  }
}

export function saveProgress(progress: ProgressState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function summarizeResult(
  level: BeatJumpLevel,
  judgements: Array<{ beatId: string; bar: number; judgement: JudgementName }>,
  quizCorrect: boolean,
): ResultSummary {
  const total = judgements.length;
  const perfect = judgements.filter((item) => item.judgement === "Perfect").length;
  const good = judgements.filter((item) => item.judgement === "Good").length;
  const miss = judgements.filter((item) => item.judgement === "Miss").length;
  const hit = perfect + good;
  const accuracy = total > 0 ? Math.round((hit / total) * 100) : 0;
  const rhythmScore = total > 0 ? Math.round(((perfect + good * 0.7) / total) * 100) : 0;
  const lastBarJudgements = judgements.filter((item) => item.bar === level.bars);
  const lastBarPassed =
    lastBarJudgements.length === level.meter.beatsPerBar &&
    lastBarJudgements.every((item) => item.judgement !== "Miss");
  const theoryScore = quizCorrect ? 100 : 0;
  const applicationScore = lastBarPassed ? 100 : 0;
  const stars = [accuracy >= 85, quizCorrect, lastBarPassed].filter(Boolean).length;

  return {
    total,
    perfect,
    good,
    miss,
    accuracy,
    rhythmScore,
    theoryScore,
    applicationScore,
    stars,
    lastBarPassed,
  };
}

export function mergeProgress(
  progress: ProgressState,
  level: BeatJumpLevel,
  summary: ResultSummary,
): ProgressState {
  const existing = progress.levels[level.id] ?? { bestAccuracy: 0, bestStars: 0 };
  const meter = meterLabel(level.meter);
  const masteryGain = summary.stars >= 2 ? 1 : 0;

  return {
    ...progress,
    levels: {
      ...progress.levels,
      [level.id]: {
        bestAccuracy: Math.max(existing.bestAccuracy, summary.accuracy),
        bestStars: Math.max(existing.bestStars, summary.stars),
      },
    },
    meterMastery: {
      ...progress.meterMastery,
      [meter]: Math.max(progress.meterMastery[meter] ?? 0, masteryGain),
    },
  };
}
