import { Pause, Star } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LevelPicker } from "../components/LevelPicker";
import { MeterQuiz } from "../components/MeterQuiz";
import { MotionLab } from "../components/MotionLab";
import { ResultCard } from "../components/ResultCard";
import { SettingsPanel } from "../components/SettingsPanel";
import { AudioClock } from "../game/audio/AudioClock";
import { Sfx } from "../game/audio/Sfx";
import {
  PLAY_LEAD_IN_SEC,
  createBeatSchedule,
  meterLabel,
  type BeatEvent,
  type JudgementName,
} from "../game/config";
import { GameCanvas, type CanvasPhase, type RenderBeatResult } from "../game/GameCanvas";
import { getLevelById, levels } from "../game/data/levels";
import { InputRouter } from "../game/input/InputRouter";
import { JudgementSystem, type JudgementResult } from "../game/systems/JudgementSystem";
import {
  mergeProgress,
  summarizeResult,
  type ResultSummary,
} from "../game/systems/ProgressSystem";
import { useProgressStore } from "../store/progressStore";

type RecordedJudgement = {
  beatId: string;
  bar: number;
  judgement: JudgementName;
  deltaMs: number;
};

const sfx = new Sfx();
type MotionMode = "full" | "reduced" | "minimal";

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<GameCanvas | null>(null);
  const audioClockRef = useRef<AudioClock | null>(null);
  const judgementRef = useRef<JudgementSystem | null>(null);
  const inputRouterRef = useRef(new InputRouter());
  const latestModelRef = useRef({ currentTime: 0 });
  const [progress, setProgress] = useProgressStore();
  const [selectedLevelId, setSelectedLevelId] = useState(levels[0].id);
  const level = useMemo(() => getLevelById(selectedLevelId), [selectedLevelId]);
  const [phase, setPhase] = useState<CanvasPhase>("boot");
  const [audioReady, setAudioReady] = useState(false);
  const [beatEvents, setBeatEvents] = useState<BeatEvent[]>([]);
  const [beatResults, setBeatResults] = useState<RenderBeatResult[]>([]);
  const [recordedJudgements, setRecordedJudgements] = useState<RecordedJudgement[]>([]);
  const [latestFeedback, setLatestFeedback] = useState<{ judgement: JudgementName; at: number } | null>(null);
  const [jumpPulse, setJumpPulse] = useState(0);
  const [combo, setCombo] = useState(0);
  const [quizChoice, setQuizChoice] = useState<string | null>(null);
  const [summary, setSummary] = useState<ResultSummary | null>(null);
  const [motionMode, setMotionMode] = useState<MotionMode>(() =>
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "minimal" : "full",
  );

  const muted = progress.muted;
  const vibration = progress.vibration;
  const lowSensory = progress.lowSensory;
  const latencyOffsetMs = progress.latencyOffsetMs;

  const updateProgressSetting = useCallback(
    <Key extends keyof typeof progress>(key: Key, value: (typeof progress)[Key]) => {
      setProgress((current) => ({ ...current, [key]: value }));
    },
    [setProgress],
  );

  const stopClock = useCallback(() => {
    audioClockRef.current?.stop();
    audioClockRef.current = null;
  }, []);

  const resetRoundState = useCallback(() => {
    stopClock();
    judgementRef.current = null;
    setBeatEvents([]);
    setBeatResults([]);
    setRecordedJudgements([]);
    setLatestFeedback(null);
    setJumpPulse(0);
    setCombo(0);
    setQuizChoice(null);
    setSummary(null);
  }, [stopClock]);

  const unlockAudio = useCallback(async () => {
    const context = await sfx.unlock();
    audioClockRef.current = new AudioClock(context, sfx);
    setAudioReady(true);
    setPhase("ready");
  }, []);

  const finishToQuiz = useCallback(() => {
    stopClock();
    setPhase("quiz");
  }, [stopClock]);

  const appendJudgement = useCallback((result: JudgementResult) => {
    if (!result.event || result.duplicate) return;
    const event = result.event;

    setBeatResults((current) => [
      ...current,
      { beatId: event.id, judgement: result.judgement, deltaMs: result.deltaMs },
    ]);
    setRecordedJudgements((current) => [
      ...current,
      {
        beatId: event.id,
        bar: event.bar,
        judgement: result.judgement,
        deltaMs: result.deltaMs,
      },
    ]);
    setLatestFeedback({ judgement: result.judgement, at: sfx.currentTime });
    setCombo((current) => (result.judgement === "Miss" ? 0 : current + 1));
  }, []);

  const startPlay = useCallback(() => {
    const context = sfx.getContext();
    if (!context || !audioReady) return;

    const startAt = context.currentTime + PLAY_LEAD_IN_SEC;
    const events = createBeatSchedule(level, startAt);
    setBeatEvents(events);
    judgementRef.current = new JudgementSystem(events);
    setPhase("playing");
    audioClockRef.current = new AudioClock(context, sfx);
    audioClockRef.current.start(events, {
      getMuted: () => muted,
      onComplete: finishToQuiz,
    });
  }, [audioReady, finishToQuiz, level, muted]);

  const startDemoThenPlay = useCallback(() => {
    const context = sfx.getContext();
    if (!context || !audioReady) return;

    resetRoundState();
    setPhase("demo");
    const demoStartAt = context.currentTime + 0.35;
    const demoEvents = createBeatSchedule(level, demoStartAt, 1);
    setBeatEvents(demoEvents);
    audioClockRef.current = new AudioClock(context, sfx);
    audioClockRef.current.start(demoEvents, {
      getMuted: () => muted,
      onComplete: startPlay,
    });
  }, [audioReady, level, muted, resetRoundState, startPlay]);

  const handleJump = useCallback(() => {
    const now = sfx.currentTime;
    setJumpPulse(now);

    if (phase !== "playing") return;
    const result = judgementRef.current?.judge(now, latencyOffsetMs);
    if (!result) return;
    appendJudgement(result);
    sfx.playJump(result.judgement, now, muted);

    if (vibration && "vibrate" in navigator) {
      const pattern = result.judgement === "Perfect" ? 18 : result.judgement === "Good" ? 10 : 36;
      navigator.vibrate(pattern);
    }
  }, [appendJudgement, latencyOffsetMs, muted, phase, vibration]);

  const answerQuiz = useCallback(
    (choice: string) => {
      if (quizChoice) return;
      setQuizChoice(choice);
      const quizCorrect = choice === level.question.answer;
      const roundSummary = summarizeResult(level, recordedJudgements, quizCorrect);
      setSummary(roundSummary);
      setProgress((current) => mergeProgress(current, level, roundSummary));
      window.setTimeout(() => setPhase("result"), 850);
    },
    [level, quizChoice, recordedJudgements, setProgress],
  );

  const chooseNextLevel = useCallback(() => {
    const currentIndex = levels.findIndex((item) => item.id === selectedLevelId);
    const next = levels[(currentIndex + 1) % levels.length];
    setSelectedLevelId(next.id);
    resetRoundState();
    setPhase(audioReady ? "ready" : "boot");
  }, [audioReady, resetRoundState, selectedLevelId]);

  useEffect(() => {
    inputRouterRef.current.bind(handleJump);
    return () => inputRouterRef.current.unbind();
  }, [handleJump]);

  useEffect(() => {
    if (!canvasRef.current) return;
    rendererRef.current = new GameCanvas(canvasRef.current);
    const resize = () => rendererRef.current?.resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    let frame = 0;
    const render = () => {
      const currentTime = sfx.currentTime;
      latestModelRef.current.currentTime = currentTime;
      rendererRef.current?.render({
        phase,
        level,
        currentTime,
        beatEvents,
        beatResults,
        latestFeedback,
        jumpPulse,
        combo,
        lowSensory: lowSensory || motionMode === "minimal",
        audioReady,
      });
      frame = window.requestAnimationFrame(render);
    };
    render();
    return () => window.cancelAnimationFrame(frame);
  }, [audioReady, beatEvents, beatResults, combo, jumpPulse, latestFeedback, level, lowSensory, phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    const timer = window.setInterval(() => {
      const misses = judgementRef.current?.collectExpiredMisses(sfx.currentTime) ?? [];
      misses.forEach(appendJudgement);
      if (judgementRef.current?.isComplete()) {
        finishToQuiz();
      }
    }, 35);
    return () => window.clearInterval(timer);
  }, [appendJudgement, finishToQuiz, phase]);

  useEffect(() => {
    resetRoundState();
    setPhase(audioReady ? "ready" : "boot");
  }, [audioReady, resetRoundState, selectedLevelId]);

  useEffect(() => {
    return () => {
      stopClock();
      inputRouterRef.current.unbind();
    };
  }, [stopClock]);

  const canStart = audioReady && (phase === "ready" || phase === "result" || phase === "quiz");
  const actionLabel = !audioReady
    ? "오디오 준비"
    : phase === "demo"
      ? "시범 듣는 중"
      : phase === "playing"
        ? "점프"
        : phase === "quiz"
          ? "문제 확인 중"
          : phase === "result"
            ? "다시 듣기"
            : "시범 후 시작";
  const actionGlyph = !audioReady ? "♪" : phase === "playing" ? "✦" : "▶";
  const actionDisabled = phase === "demo" || phase === "quiz";
  const handleMainAction = () => {
    if (!audioReady) {
      void unlockAudio();
      return;
    }
    if (phase === "playing") {
      handleJump();
      return;
    }
    if (canStart) startDemoThenPlay();
  };
  const feedbackClass = latestFeedback
    ? `fx-judgement is-${latestFeedback.judgement.toLowerCase()}`
    : "";

  return (
    <main className="l-app-shell page-game-shell" data-game-theme="beat-ring" data-motion={lowSensory ? "minimal" : motionMode}>
      <section className="ui-card game-frame" aria-label="박자 고리 점프 게임">
        <header className="game-topbar">
          <h1 className="sr-only">박자 고리 점프</h1>
          <div className="game-progress" aria-label={`${level.title}, ${meterLabel(level.meter)}, ${level.bpm} BPM`}>
            <span className="game-progress__crest" aria-hidden="true">
              <Star fill="currentColor" size={23} strokeWidth={1.7} />
            </span>
            <span className="game-progress__track" aria-hidden="true"><i /></span>
          </div>
          <button
            aria-label="일시정지"
            className="ui-icon-button game-pause-button"
            disabled={phase !== "playing" && phase !== "demo"}
            onClick={() => {
              stopClock();
              setPhase("ready");
            }}
            title="일시정지"
            type="button"
          >
            <Pause aria-hidden="true" size={19} />
          </button>
        </header>

        <div className="game-hud" aria-label={`${meterLabel(level.meter)} 박자 안내`}>
          <div className="music-plate" aria-hidden="true">
            <span>♫</span><b /><span>♪</span><b /><span>♫</span><b /><span>♪</span>
          </div>
          <div className="beat-plate" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => <i key={index} />)}
          </div>
        </div>

        <div className="game-canvas-wrap">
          <canvas className="game-canvas" aria-label="달리는 주인공과 박자 고리 장면" ref={canvasRef} />
          {latestFeedback ? (
            <div aria-hidden="true" className={feedbackClass} key={`${latestFeedback.judgement}-${latestFeedback.at}`}>
              {latestFeedback.judgement}
            </div>
          ) : null}
        </div>

        <div className="game-control-deck fx-enter-up">
          <button
            aria-label={actionLabel}
            className="game-action-button"
            data-state={phase}
            disabled={actionDisabled}
            onKeyDown={(event) => {
              if (event.code === "Space" || event.code === "Enter") {
                event.preventDefault();
                event.stopPropagation();
                handleMainAction();
              }
            }}
            onPointerDown={handleMainAction}
            type="button"
          >
            <span aria-hidden="true">{actionGlyph}</span>
            <span className="sr-only">{actionLabel}</span>
          </button>
          <p className="game-action-hint" aria-live="polite">{actionLabel}</p>
        </div>

        {phase === "quiz" ? (
          <MeterQuiz level={level} onChoose={answerQuiz} selectedChoice={quizChoice} />
        ) : null}

        {phase === "result" && summary ? (
          <ResultCard
            level={level}
            onNext={chooseNextLevel}
            onRetry={startDemoThenPlay}
            quizCorrect={quizChoice === level.question.answer}
            summary={summary}
          />
        ) : null}
      </section>

      <aside className="l-side-panel" aria-label="레벨과 설정">
        <div className="ui-card concept-card fx-enter-up">
          <p className="ui-eyebrow">오늘의 개념</p>
          <h2>{level.learningGoal}</h2>
          <p>소리를 먼저 듣고, 몸으로 맞춘 뒤, 마디 끝 질문에서 규칙을 확인해요.</p>
        </div>
        <LevelPicker levels={levels} onSelect={setSelectedLevelId} progress={progress} selectedId={selectedLevelId} />
        <SettingsPanel
          latencyOffsetMs={latencyOffsetMs}
          lowSensory={lowSensory}
          motionMode={motionMode}
          muted={muted}
          onLatencyChange={(value) => updateProgressSetting("latencyOffsetMs", value)}
          onLowSensoryChange={(value) => updateProgressSetting("lowSensory", value)}
          onMotionModeChange={setMotionMode}
          onMutedChange={(value) => updateProgressSetting("muted", value)}
          onVibrationChange={(value) => updateProgressSetting("vibration", value)}
          vibration={vibration}
        />
        {import.meta.env.DEV ? <MotionLab /> : null}
      </aside>
    </main>
  );
}
