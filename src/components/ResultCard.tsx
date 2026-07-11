import { ChevronRight, RotateCcw, Star } from "lucide-react";
import type { BeatJumpLevel } from "../game/config";
import { describeMeter } from "../game/data/musicTheory";
import type { ResultSummary } from "../game/systems/ProgressSystem";

type ResultCardProps = {
  level: BeatJumpLevel;
  summary: ResultSummary;
  quizCorrect: boolean;
  onRetry: () => void;
  onNext: () => void;
};

export function ResultCard({ level, summary, quizCorrect, onRetry, onNext }: ResultCardProps) {
  return (
    <section className="ui-card game-sheet" aria-live="polite">
      <div className="result-stars" aria-label={`별 ${summary.stars}개`}>
        {[0, 1, 2].map((index) => (
          <Star
            aria-hidden="true"
            className={index < summary.stars ? "is-filled" : ""}
            fill={index < summary.stars ? "currentColor" : "none"}
            key={index}
            size={30}
          />
        ))}
      </div>
      <h2 className="result-title">{summary.stars === 3 ? "박자 고리 완전 통과" : "다시 들으면 더 선명해져요"}</h2>
      <div className="ui-score-grid">
        <div className="score-cell">
          <span>{summary.accuracy}%</span>
          <small>연주 정확도</small>
        </div>
        <div className="score-cell">
          <span>{summary.theoryScore}</span>
          <small>이론 점수</small>
        </div>
        <div className="score-cell">
          <span>{summary.applicationScore}</span>
          <small>응용 점수</small>
        </div>
      </div>
      <div className="timing-bars" aria-label="타이밍 분포">
        <span style={{ "--size": summary.perfect } as React.CSSProperties}>Perfect {summary.perfect}</span>
        <span style={{ "--size": summary.good } as React.CSSProperties}>Good {summary.good}</span>
        <span style={{ "--size": summary.miss } as React.CSSProperties}>Miss {summary.miss}</span>
      </div>
      <p className="result-learned">
        {describeMeter(level.meter)} {quizCorrect ? "질문도 정확히 들었어요." : level.question.explanation}
      </p>
      <div className="ui-result-actions">
        <button className="ui-button ui-button--secondary" onClick={onRetry} type="button">
          <RotateCcw aria-hidden="true" size={18} />
          다시 하기
        </button>
        <button className="ui-button" onClick={onNext} type="button">
          다음 레벨
          <ChevronRight aria-hidden="true" size={18} />
        </button>
      </div>
    </section>
  );
}
