import type { Meter } from "../config";

export function describeMeter(meter: Meter) {
  if (meter.beatsPerBar === 2) {
    return "2/4박자는 강-약 두 박이 짧게 반복되는 행진 같은 구조예요.";
  }

  if (meter.beatsPerBar === 3) {
    return "3/4박자는 강-약-약 세 박이 둥글게 돌아가는 구조예요.";
  }

  return "4/4박자는 강-약-중-약 네 박으로 가장 넓게 느껴지는 구조예요.";
}

export function accentPatternText(meter: Meter, accentBeats: number[]) {
  return Array.from({ length: meter.beatsPerBar }, (_, index) => {
    const beat = index + 1;
    if (beat === 1 && accentBeats.includes(beat)) return "큰";
    if (accentBeats.includes(beat)) return "중";
    return "작";
  }).join("-");
}
