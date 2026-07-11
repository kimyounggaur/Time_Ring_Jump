import type { BeatJumpLevel } from "../game/config";

type MeterQuizProps = {
  level: BeatJumpLevel;
  selectedChoice: string | null;
  onChoose: (choice: string) => void;
};

export function MeterQuiz({ level, selectedChoice, onChoose }: MeterQuizProps) {
  const answered = selectedChoice !== null;
  const correct = selectedChoice === level.question.answer;

  return (
    <section className="ui-card game-sheet" aria-live="polite">
      <p className="ui-eyebrow">마디 끝 질문</p>
      <h2>{level.question.prompt}</h2>
      <div className="ui-choice-grid">
        {level.question.choices.map((choice) => {
          const isAnswer = choice === level.question.answer;
          const isSelected = choice === selectedChoice;
          return (
            <button
              className={`ui-choice-button ${answered && isAnswer ? "is-answer" : ""} ${isSelected ? "is-picked" : ""}`}
              disabled={answered}
              key={choice}
              onClick={() => onChoose(choice)}
              type="button"
            >
              {choice}
            </button>
          );
        })}
      </div>
      {answered ? (
        <p className={`quiz-reason ${correct ? "is-correct" : "is-wrong"}`}>
          {correct ? "정답!" : `정답은 ${level.question.answer}.`} {level.question.explanation}
        </p>
      ) : null}
    </section>
  );
}
