import { Play, RotateCcw } from "lucide-react";

const themeSamples = [
  "beat-ring",
  "measure-recipe",
  "rest-forest",
  "division-rocket",
  "dynamic-umbrella",
  "major-garden",
  "cadence-boss",
  "chord-relay",
];

export function MotionLab() {
  return (
    <details className="ui-card motion-lab">
      <summary className="ui-eyebrow">Motion Lab</summary>
      <div className="motion-lab__grid">
        <section>
          <h2>Design Tokens</h2>
          <div className="motion-lab__swatches" aria-label="20개 게임 테마 샘플">
            {themeSamples.map((theme) => (
              <span
                aria-label={theme}
                className="motion-lab__swatch"
                data-game-theme={theme}
                key={theme}
              />
            ))}
          </div>
        </section>

        <section>
          <h2>Buttons</h2>
          <div className="l-cluster">
            <button className="ui-button" type="button">
              <Play aria-hidden="true" size={16} />
              재생
            </button>
            <button className="ui-button ui-button--secondary" type="button">
              <RotateCcw aria-hidden="true" size={16} />
              다시
            </button>
            <button className="ui-button" disabled type="button">
              대기
            </button>
          </div>
        </section>

        <section>
          <h2>Materials</h2>
          <div className="motion-lab__material-row">
            <span className="material-chip material-chip--paper">paper</span>
            <span className="material-chip material-chip--wood">wood</span>
            <span className="material-chip material-chip--metal">metal</span>
            <span className="material-chip material-chip--crystal">crystal</span>
            <span className="material-chip">glass-light</span>
            <span className="material-chip">parchment</span>
          </div>
        </section>

        <section>
          <h2>Perfect·Good·Miss</h2>
          <div className="motion-lab__judgements">
            <span className="fx-judgement motion-lab__judgement is-perfect">
              Perfect
            </span>
            <span className="fx-judgement motion-lab__judgement is-good">
              Good
            </span>
            <span className="fx-judgement motion-lab__judgement is-miss">
              Miss
            </span>
          </div>
        </section>

        <section>
          <h2>SVG Path</h2>
          <svg
            aria-labelledby="motion-lab-path-title motion-lab-path-desc"
            className="music-symbol-preview"
            role="img"
            viewBox="0 0 220 72"
          >
            <title id="motion-lab-path-title">박자 고리 경로</title>
            <desc id="motion-lab-path-desc">오선 위에 고리 이동 경로가 선 그리기 효과로 표시됩니다.</desc>
            <path d="M16 50 C 62 8, 122 8, 204 48" fill="none" stroke="currentColor" strokeWidth="6" />
            <path
              className="fx-path-draw"
              d="M16 50 C 62 8, 122 8, 204 48"
              fill="none"
              stroke="var(--theme-accent)"
              strokeLinecap="round"
              strokeWidth="3"
            />
          </svg>
        </section>
      </div>
    </details>
  );
}
