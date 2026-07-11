import { Gauge, Settings, Volume2, VolumeX, Waves } from "lucide-react";

type SettingsPanelProps = {
  muted: boolean;
  vibration: boolean;
  lowSensory: boolean;
  motionMode: "full" | "reduced" | "minimal";
  latencyOffsetMs: number;
  onMutedChange: (value: boolean) => void;
  onVibrationChange: (value: boolean) => void;
  onLowSensoryChange: (value: boolean) => void;
  onMotionModeChange: (value: "full" | "reduced" | "minimal") => void;
  onLatencyChange: (value: number) => void;
};

export function SettingsPanel({
  muted,
  vibration,
  lowSensory,
  motionMode,
  latencyOffsetMs,
  onMutedChange,
  onVibrationChange,
  onLowSensoryChange,
  onMotionModeChange,
  onLatencyChange,
}: SettingsPanelProps) {
  return (
    <details className="ui-card settings-panel">
      <summary>
        <Settings aria-hidden="true" size={18} />
        설정
      </summary>
      <div className="settings-panel__body">
        <label className="settings-row">
          <span>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />} 소리</span>
          <input checked={!muted} onChange={(event) => onMutedChange(!event.target.checked)} type="checkbox" />
        </label>
        <label className="settings-row">
          <span><Waves size={18} /> 진동</span>
          <input checked={vibration} onChange={(event) => onVibrationChange(event.target.checked)} type="checkbox" />
        </label>
        <label className="settings-row">
          <span><Gauge size={18} /> 저감각</span>
          <input checked={lowSensory} onChange={(event) => onLowSensoryChange(event.target.checked)} type="checkbox" />
        </label>
        <div className="settings-latency">
          <span>모션 단계</span>
          <div className="motion-segments" role="group" aria-label="모션 단계">
            {[
              ["full", "전체"],
              ["reduced", "줄임"],
              ["minimal", "최소"],
            ].map(([value, label]) => (
              <button
                aria-pressed={motionMode === value}
                key={value}
                onClick={() => onMotionModeChange(value as "full" | "reduced" | "minimal")}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <label className="settings-latency">
          <span>오디오 지연 보정 {latencyOffsetMs}ms</span>
          <input
            max="200"
            min="-200"
            onChange={(event) => onLatencyChange(Number(event.target.value))}
            step="5"
            type="range"
            value={latencyOffsetMs}
          />
        </label>
      </div>
    </details>
  );
}
