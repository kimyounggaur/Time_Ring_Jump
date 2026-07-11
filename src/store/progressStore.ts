import { useEffect, useState } from "react";
import {
  defaultProgress,
  loadProgress,
  saveProgress,
  type ProgressState,
} from "../game/systems/ProgressSystem";

export function useProgressStore() {
  const [progress, setProgress] = useState<ProgressState>(() => {
    if (typeof localStorage === "undefined") return defaultProgress;
    return loadProgress();
  });

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  return [progress, setProgress] as const;
}
