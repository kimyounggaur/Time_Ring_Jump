import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  VISUAL_LEAD_SEC,
  type BeatEvent,
  type BeatJumpLevel,
  type JudgementName,
} from "./config";
import { accentPatternText } from "./data/musicTheory";
import { CANVAS_PALETTE } from "./render/palette";

export type RenderBeatResult = {
  beatId: string;
  judgement: JudgementName;
  deltaMs: number;
};

export type CanvasPhase = "boot" | "ready" | "demo" | "playing" | "quiz" | "result";

export type GameCanvasModel = {
  phase: CanvasPhase;
  level: BeatJumpLevel;
  currentTime: number;
  beatEvents: BeatEvent[];
  beatResults: RenderBeatResult[];
  latestFeedback: { judgement: JudgementName; at: number } | null;
  jumpPulse: number;
  combo: number;
  lowSensory: boolean;
  audioReady: boolean;
};

type DustParticle = {
  active: boolean;
  startTime: number;
  seed: number;
  judgement: JudgementName;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const lerp = (from: number, to: number, progress: number) => from + (to - from) * progress;

export class GameCanvas {
  private context: CanvasRenderingContext2D;
  private ratio = 1;
  private readonly dustParticles: DustParticle[] = Array.from({ length: 8 }, (_, seed) => ({
    active: false,
    startTime: 0,
    seed,
    judgement: "Good",
  }));
  private dustCursor = 0;
  private latestDustKey = "";

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D context is not available.");
    }
    this.context = context;
    this.resize();
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = this.canvas.clientWidth || LOGICAL_WIDTH;
    const height = this.canvas.clientHeight || LOGICAL_HEIGHT;
    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.context.setTransform(1, 0, 0, 1, 0, 0);
    this.context.scale((width * dpr) / LOGICAL_WIDTH, (height * dpr) / LOGICAL_HEIGHT);
    this.ratio = dpr;
  }

  render(model: GameCanvasModel) {
    const ctx = this.context;
    ctx.clearRect(0, 0, LOGICAL_WIDTH * this.ratio, LOGICAL_HEIGHT * this.ratio);
    this.drawBackground(model);
    this.drawBeatGrid(model);
    this.drawRings(model);
    this.drawRunner(model);
    this.syncDust(model);
    this.drawDust(model);
    this.drawFeedback(model);
    this.drawForeground(model);
  }

  private syncDust(model: GameCanvasModel) {
    if (!model.latestFeedback) return;
    const key = `${model.latestFeedback.judgement}-${model.latestFeedback.at}`;
    if (key === this.latestDustKey) return;
    this.latestDustKey = key;

    if (model.lowSensory || model.latestFeedback.judgement === "Miss") return;

    const count = model.latestFeedback.judgement === "Perfect" ? 6 : 3;
    for (let index = 0; index < count; index += 1) {
      const particle = this.dustParticles[this.dustCursor];
      particle.active = true;
      particle.startTime = model.latestFeedback.at;
      particle.seed = index + this.dustCursor * 0.31;
      particle.judgement = model.latestFeedback.judgement;
      this.dustCursor = (this.dustCursor + 1) % this.dustParticles.length;
    }
  }

  private drawDust(model: GameCanvasModel) {
    const ctx = this.context;
    const originX = LOGICAL_WIDTH / 2;
    const originY = 512;

    for (const particle of this.dustParticles) {
      if (!particle.active) continue;
      const age = model.currentTime - particle.startTime;
      const duration = particle.judgement === "Perfect" ? 0.42 : 0.3;
      if (age > duration) {
        particle.active = false;
        continue;
      }

      const progress = clamp(age / duration, 0, 1);
      const angle = particle.seed * 2.399;
      const distance = lerp(6, particle.judgement === "Perfect" ? 34 : 22, progress);
      const x = originX + Math.cos(angle) * distance;
      const y = originY + Math.sin(angle) * 8 - progress * 28;
      const radius = lerp(4, 1, progress);

      ctx.save();
      ctx.globalAlpha = (1 - progress) * 0.72;
      ctx.fillStyle = particle.judgement === "Perfect" ? CANVAS_PALETTE.gold : CANVAS_PALETTE.beat;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawBackground(model: GameCanvasModel) {
    const ctx = this.context;
    const gradient = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    gradient.addColorStop(0, CANVAS_PALETTE.backgroundTop);
    gradient.addColorStop(0.55, CANVAS_PALETTE.backgroundMid);
    gradient.addColorStop(1, CANVAS_PALETTE.backgroundBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.save();
    ctx.globalAlpha = model.lowSensory ? 0.16 : 0.28;
    ctx.strokeStyle = CANVAS_PALETTE.staffLine;
    ctx.lineWidth = 1;
    for (let y = 78; y < 310; y += 18) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.quadraticCurveTo(180, y + Math.sin(y) * 7, 336, y);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = CANVAS_PALETTE.white;
    ctx.globalAlpha = 0.22;
    for (let x = 18; x < LOGICAL_WIDTH; x += 36) {
      for (let y = 16; y < LOGICAL_HEIGHT; y += 42) {
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }
    ctx.restore();

    ctx.fillStyle = CANVAS_PALETTE.floorDark;
    ctx.fillRect(0, 552, LOGICAL_WIDTH, 88);
    ctx.fillStyle = CANVAS_PALETTE.floorTop;
    ctx.fillRect(0, 548, LOGICAL_WIDTH, 10);
    ctx.fillStyle = CANVAS_PALETTE.floorLight;
    ctx.fillRect(0, 532, LOGICAL_WIDTH, 18);

    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = CANVAS_PALETTE.floorGrain;
    for (let x = -20; x < LOGICAL_WIDTH; x += 54) {
      ctx.beginPath();
      ctx.roundRect(x, 560, 38, 6, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBeatGrid(model: GameCanvasModel) {
    const ctx = this.context;
    const meter = model.level.meter;
    const dotStartX = LOGICAL_WIDTH / 2 - ((meter.beatsPerBar - 1) * 22) / 2;
    const activeEvent = model.beatEvents.find(
      (event) => model.currentTime >= event.time - 0.12 && model.currentTime < event.time + 0.24,
    );

    ctx.save();
    ctx.font = "700 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let index = 0; index < meter.beatsPerBar; index += 1) {
      const beat = index + 1;
      const x = dotStartX + index * 22;
      const isActive = activeEvent?.beatInBar === beat;
      const isAccent = model.level.accentBeats.includes(beat);
      ctx.fillStyle = isAccent ? CANVAS_PALETTE.accent : CANVAS_PALETTE.beat;
      ctx.globalAlpha = model.level.guideMode === "off" ? 0.25 : isActive ? 1 : 0.5;
      ctx.beginPath();
      ctx.arc(x, 86, isAccent ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.strokeStyle = "rgba(96, 73, 43, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(24, 24, 128, 48, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CANVAS_PALETTE.ink;
    ctx.font = "800 19px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${meter.beatsPerBar}/${meter.beatUnit}`, 64, 48);
    ctx.font = "700 9px system-ui, sans-serif";
    ctx.fillText(accentPatternText(meter, model.level.accentBeats), 108, 60);
    ctx.restore();
  }

  private drawRings(model: GameCanvasModel) {
    const ctx = this.context;
    const results = new Map(model.beatResults.map((result) => [result.beatId, result]));

    for (const event of model.beatEvents) {
      const timeToBeat = event.time - model.currentTime;
      if (timeToBeat > VISUAL_LEAD_SEC || timeToBeat < -0.45) continue;
      const progress = clamp(1 - timeToBeat / VISUAL_LEAD_SEC, 0, 1);
      const sway = Math.sin((event.bar * 2.1 + event.beatInBar) * 1.4) * 54;
      const x = lerp(LOGICAL_WIDTH / 2 + sway * 0.35, LOGICAL_WIDTH / 2 + sway * 0.08, progress);
      const y = lerp(128, 486, progress);
      const baseRadius = event.accentWeight === "strong" ? 33 : event.accentWeight === "medium" ? 28 : 22;
      const radius = baseRadius + Math.sin(progress * Math.PI) * 5;
      const result = results.get(event.id);
      const hiddenGuide = !event.guideVisible && timeToBeat > 0.42;
      const alpha = hiddenGuide ? 0.12 : result ? 0.22 : 0.9;

      ctx.save();
      ctx.globalAlpha = model.lowSensory ? Math.min(alpha, 0.72) : alpha;
      ctx.lineWidth = event.isAccent ? 7 : 5;
      ctx.strokeStyle = result
        ? result.judgement === "Miss"
          ? CANVAS_PALETTE.missRing
          : CANVAS_PALETTE.hit
        : event.isAccent
          ? CANVAS_PALETTE.primary
          : CANVAS_PALETTE.secondary;
      ctx.fillStyle = event.isAccent ? "rgba(255, 224, 150, 0.28)" : "rgba(166, 224, 218, 0.26)";
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (event.isAccent && !hiddenGuide) {
        ctx.strokeStyle = CANVAS_PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, radius + 9, -Math.PI * 0.2, Math.PI * 1.2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawRunner(model: GameCanvasModel) {
    const ctx = this.context;
    const pulseAge = model.currentTime - model.jumpPulse;
    const jump = pulseAge >= 0 && pulseAge < 0.42 ? Math.sin((pulseAge / 0.42) * Math.PI) * 42 : 0;
    const x = LOGICAL_WIDTH / 2;
    const y = 510 - jump;

    ctx.save();
    ctx.fillStyle = "rgba(56, 42, 29, 0.22)";
    ctx.beginPath();
    ctx.ellipse(x, 526, 48 - jump * 0.35, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(x, y);
    ctx.fillStyle = CANVAS_PALETTE.face;
    ctx.strokeStyle = CANVAS_PALETTE.line;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -22, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = CANVAS_PALETTE.eye;
    ctx.beginPath();
    ctx.arc(-8, -28, 4, 0, Math.PI * 2);
    ctx.arc(8, -28, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = CANVAS_PALETTE.line;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -18, 9, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();

    ctx.fillStyle = CANVAS_PALETTE.body;
    ctx.beginPath();
    ctx.roundRect(-22, 3, 44, 34, 12);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = CANVAS_PALETTE.line;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-18, 14);
    ctx.lineTo(-38, 1 - jump * 0.08);
    ctx.moveTo(18, 14);
    ctx.lineTo(38, 1 - jump * 0.08);
    ctx.moveTo(-12, 36);
    ctx.lineTo(-24, 54);
    ctx.moveTo(12, 36);
    ctx.lineTo(24, 54);
    ctx.stroke();
    ctx.restore();
  }

  private drawFeedback(model: GameCanvasModel) {
    if (!model.latestFeedback) return;
    const ctx = this.context;
    const age = model.currentTime - model.latestFeedback.at;
    if (age > 0.38) return;

    const progress = clamp(age / 0.38, 0, 1);
    const x = LOGICAL_WIDTH / 2;
    const y = 500;
    const color: Record<JudgementName, string> = {
      Perfect: CANVAS_PALETTE.accent,
      Good: CANVAS_PALETTE.beat,
      Miss: CANVAS_PALETTE.miss,
    };

    ctx.save();
    ctx.globalAlpha = (1 - progress) * 0.85;
    ctx.strokeStyle = color[model.latestFeedback.judgement];
    ctx.lineWidth = model.latestFeedback.judgement === "Perfect" ? 5 : 3;

    if (model.latestFeedback.judgement === "Miss") {
      ctx.beginPath();
      ctx.moveTo(x - 14, y - 10);
      ctx.lineTo(x + 14, y + 10);
      ctx.moveTo(x + 14, y - 10);
      ctx.lineTo(x - 14, y + 10);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const radius = lerp(12, model.latestFeedback.judgement === "Perfect" ? 38 : 28, progress);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawForeground(model: GameCanvasModel) {
    const ctx = this.context;

    if (model.phase === "demo" || model.phase === "ready" || model.phase === "boot") {
      ctx.save();
      ctx.fillStyle = "rgba(255, 250, 235, 0.86)";
      ctx.strokeStyle = "rgba(102, 76, 45, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(28, 128, 304, 76, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = CANVAS_PALETTE.ink;
      ctx.textAlign = "center";
      ctx.font = "800 18px system-ui, sans-serif";
      const title = model.phase === "demo" ? "시범을 듣는 중" : "첫 박은 가장 편안하게 시작하는 자리";
      ctx.fillText(title, LOGICAL_WIDTH / 2, 162);
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.fillStyle = CANVAS_PALETTE.subtitle;
      ctx.fillText(model.audioReady ? "소리를 듣고 같은 흐름으로 점프해요." : "먼저 오디오를 준비해요.", LOGICAL_WIDTH / 2, 186);
      ctx.restore();
    }

    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.68)";
    ctx.beginPath();
    ctx.roundRect(236, 28, 96, 38, 8);
    ctx.fill();
    ctx.fillStyle = CANVAS_PALETTE.hudInk;
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`Combo ${model.combo}`, 284, 52);
    ctx.restore();
  }
}
