import { Check, LockKeyhole, Star } from "lucide-react";
import { meterLabel, type BeatJumpLevel } from "../game/config";
import type { ProgressState } from "../game/systems/ProgressSystem";

type LevelPickerProps = {
  levels: BeatJumpLevel[];
  selectedId: string;
  progress: ProgressState;
  onSelect: (id: string) => void;
};

export function LevelPicker({ levels, selectedId, progress, onSelect }: LevelPickerProps) {
  return (
    <section className="level-list" aria-label="레벨 선택">
      {levels.map((level, index) => {
        const saved = progress.levels[level.id];
        const isSelected = selectedId === level.id;
        const previous = index === 0 ? true : (progress.levels[levels[index - 1].id]?.bestStars ?? 0) > 0;
        const disabled = !previous;

        return (
          <button
            className={`ui-card level-chip ${isSelected ? "is-selected" : ""}`}
            disabled={disabled}
            key={level.id}
            onClick={() => onSelect(level.id)}
            type="button"
          >
            <span className="level-chip__number">{index + 1}</span>
            <span className="level-chip__copy">
              <strong>{level.title}</strong>
              <small>{meterLabel(level.meter)} · {level.bpm} BPM</small>
            </span>
            <span className="level-chip__status" aria-label={disabled ? "잠김" : "진행 가능"}>
              {disabled ? (
                <LockKeyhole size={16} />
              ) : saved?.bestStars ? (
                <>
                  <Star size={15} />
                  {saved.bestStars}
                </>
              ) : (
                <Check size={16} />
              )}
            </span>
          </button>
        );
      })}
    </section>
  );
}
