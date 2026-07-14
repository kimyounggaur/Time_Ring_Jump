import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  VISUAL_LEAD_SEC,
  type BeatEvent,
  type BeatJumpLevel,
  type JudgementName,
} from "./config";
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

type RingStyle = {
  accent?: boolean;
  alpha?: number;
  result?: JudgementName;
  lowSensory?: boolean;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const lerp = (from: number, to: number, progress: number) => from + (to - from) * progress;

const drawStar = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerRadius: number,
  innerRadius: number,
  rotation = -Math.PI / 2,
) => {
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 === 0 ? outerRadius : innerRadius;
    const angle = rotation + (Math.PI * point) / 5;
    const pointX = x + Math.cos(angle) * radius;
    const pointY = y + Math.sin(angle) * radius;
    if (point === 0) ctx.moveTo(pointX, pointY);
    else ctx.lineTo(pointX, pointY);
  }
  ctx.closePath();
};

export class GameCanvas {
  private context: CanvasRenderingContext2D;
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
    if (!context) throw new Error("Canvas 2D context is not available.");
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
  }

  render(model: GameCanvasModel) {
    const ctx = this.context;
    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    this.drawBackdrop(model);
    this.drawStageFrame();
    this.drawRings(model);
    this.drawPlatforms();
    this.drawRunner(model);
    this.syncDust(model);
    this.drawDust(model);
    this.drawFeedback(model);
    this.drawRail();
  }

  private drawBackdrop(model: GameCanvasModel) {
    const ctx = this.context;
    const backdrop = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    backdrop.addColorStop(0, "#f8edd7");
    backdrop.addColorStop(0.55, "#f4e2bd");
    backdrop.addColorStop(1, "#e7c98d");
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = "#ae8451";
    for (let x = 12; x < LOGICAL_WIDTH; x += 14) {
      for (let y = 16; y < 548; y += 13) {
        const seed = (x * 17 + y * 23) % 7;
        if (seed > 1) ctx.fillRect(x, y, 0.65, 0.65);
      }
    }
    ctx.restore();

    const sun = ctx.createRadialGradient(180, 210, 12, 180, 210, 250);
    sun.addColorStop(0, "rgba(255, 252, 228, 0.85)");
    sun.addColorStop(1, "rgba(255, 250, 226, 0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 70, LOGICAL_WIDTH, 430);

    this.drawCloud(104, 162, 0.78);
    this.drawCloud(257, 150, 0.63);
    this.drawCloud(276, 307, 0.52);
    this.drawCloud(73, 326, 0.6);

    ctx.save();
    ctx.strokeStyle = "rgba(170, 126, 66, 0.28)";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(163, 160);
    ctx.lineTo(92, 516);
    ctx.moveTo(197, 160);
    ctx.lineTo(268, 516);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#bc913a";
    ctx.strokeStyle = "#88621f";
    ctx.lineWidth = 2;
    drawStar(ctx, 75, 214, 13, 5.5);
    ctx.fill();
    ctx.stroke();
    drawStar(ctx, 282, 204, 13, 5.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    this.drawTree(41, 489, 1.06, "#5a7557");
    this.drawTree(74, 501, 0.82, "#78905c");
    this.drawTree(305, 499, 0.94, "#708d63");
    this.drawTree(280, 511, 0.68, "#5d7b58");
    this.drawCastle();
    this.drawCrystal();

    const floor = ctx.createLinearGradient(0, 510, 0, LOGICAL_HEIGHT);
    floor.addColorStop(0, "#efdab2");
    floor.addColorStop(0.12, "#d1a55f");
    floor.addColorStop(0.16, "#9a6d2a");
    floor.addColorStop(1, "#e7c687");
    ctx.fillStyle = floor;
    ctx.fillRect(0, 510, LOGICAL_WIDTH, LOGICAL_HEIGHT - 510);

    ctx.save();
    ctx.strokeStyle = "rgba(130, 89, 28, 0.25)";
    ctx.lineWidth = 1;
    for (let x = -40; x < LOGICAL_WIDTH + 50; x += 72) {
      ctx.beginPath();
      ctx.moveTo(x, 640);
      ctx.lineTo(180 + (x - 180) * 0.33, 522);
      ctx.stroke();
    }
    ctx.restore();

    if (model.phase === "demo" && !model.lowSensory) {
      ctx.save();
      ctx.globalAlpha = 0.26;
      ctx.fillStyle = CANVAS_PALETTE.secondary;
      ctx.beginPath();
      ctx.arc(180, 300, 108, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCloud(x: number, y: number, scale: number) {
    const ctx = this.context;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(255, 248, 222, 0.88)";
    ctx.strokeStyle = "rgba(164, 124, 72, 0.26)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(-24, 3, 13, Math.PI * 0.8, Math.PI * 1.95);
    ctx.arc(-8, -6, 17, Math.PI, Math.PI * 2);
    ctx.arc(12, -4, 15, Math.PI, Math.PI * 2);
    ctx.arc(28, 5, 11, Math.PI * 1.15, Math.PI * 1.95);
    ctx.lineTo(29, 13);
    ctx.lineTo(-25, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawTree(x: number, y: number, scale: number, color: string) {
    const ctx = this.context;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#795424";
    ctx.fillRect(-3, -16, 6, 30);
    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(50, 73, 52, 0.45)";
    ctx.lineWidth = 1;
    for (const [yOffset, width] of [[-56, 24], [-41, 34], [-24, 45]] as const) {
      ctx.beginPath();
      ctx.moveTo(0, yOffset - 16);
      ctx.lineTo(-width / 2, yOffset + 14);
      ctx.quadraticCurveTo(0, yOffset + 8, width / 2, yOffset + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCastle() {
    const ctx = this.context;
    ctx.save();
    ctx.translate(291, 446);
    ctx.fillStyle = "#cfb27c";
    ctx.strokeStyle = "#74552b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-17, 3, 34, 62, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#597873";
    ctx.beginPath();
    ctx.moveTo(-24, 5);
    ctx.lineTo(0, -38);
    ctx.lineTo(24, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#25394c";
    ctx.beginPath();
    ctx.roundRect(-5, 34, 10, 22, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-8, 15, 6, 13, 3);
    ctx.roundRect(3, 15, 6, 13, 3);
    ctx.fill();
    ctx.strokeStyle = "#83642f";
    ctx.beginPath();
    ctx.moveTo(0, -39);
    ctx.lineTo(0, -56);
    ctx.stroke();
    ctx.fillStyle = "#4f877b";
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(14, -51);
    ctx.lineTo(0, -46);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawCrystal() {
    const ctx = this.context;
    ctx.save();
    ctx.translate(326, 511);
    ctx.fillStyle = "#8ed6d7";
    ctx.strokeStyle = "#436f7d";
    ctx.lineWidth = 1.2;
    const shards = [
      [[0, -42], [-10, -2], [2, 8]],
      [[10, -30], [1, 8], [17, 4]],
      [[-13, -23], [-4, 8], [-20, 2]],
      [[-1, -57], [0, -5], [13, -21]],
    ];
    for (const shard of shards) {
      ctx.beginPath();
      ctx.moveTo(shard[0][0], shard[0][1]);
      ctx.lineTo(shard[1][0], shard[1][1]);
      ctx.lineTo(shard[2][0], shard[2][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawStageFrame() {
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = "#bc8830";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(8, 8, 344, 624, 17);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 246, 215, 0.94)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(14, 14, 332, 612, 13);
    ctx.stroke();

    ctx.fillStyle = "#f7e6bd";
    ctx.strokeStyle = "#b88128";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(15, 170);
    ctx.lineTo(15, 112);
    ctx.bezierCurveTo(15, 26, 345, 26, 345, 112);
    ctx.lineTo(345, 170);
    ctx.lineTo(322, 170);
    ctx.lineTo(322, 118);
    ctx.bezierCurveTo(316, 57, 44, 57, 38, 118);
    ctx.lineTo(38, 170);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#223a57";
    ctx.strokeStyle = "#c69641";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 100);
    ctx.bezierCurveTo(87, 78, 118, 91, 145, 113);
    ctx.bezierCurveTo(165, 134, 195, 134, 215, 113);
    ctx.bezierCurveTo(242, 91, 273, 78, 320, 100);
    ctx.lineTo(320, 133);
    ctx.bezierCurveTo(282, 111, 250, 115, 224, 142);
    ctx.bezierCurveTo(199, 167, 161, 167, 136, 142);
    ctx.bezierCurveTo(110, 115, 78, 111, 40, 133);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    this.drawCurtain(false);
    this.drawCurtain(true);

    ctx.fillStyle = "#c69335";
    ctx.strokeStyle = "#7d581c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(180, 95, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff0b8";
    drawStar(ctx, 180, 95, 10, 4.3);
    ctx.fill();
    ctx.restore();
  }

  private drawCurtain(mirrored: boolean) {
    const ctx = this.context;
    ctx.save();
    if (mirrored) {
      ctx.translate(LOGICAL_WIDTH, 0);
      ctx.scale(-1, 1);
    }
    ctx.fillStyle = "#203953";
    ctx.strokeStyle = "#c3953e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 118);
    ctx.bezierCurveTo(48, 113, 70, 123, 87, 139);
    ctx.bezierCurveTo(82, 235, 76, 336, 55, 465);
    ctx.lineTo(25, 497);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(121, 161, 184, 0.42)";
    ctx.lineWidth = 2;
    for (const x of [35, 49, 64, 77]) {
      ctx.beginPath();
      ctx.moveTo(x, 131);
      ctx.bezierCurveTo(x + 8, 230, x + 1, 356, x - 8, 455);
      ctx.stroke();
    }
    ctx.fillStyle = "#c89636";
    ctx.strokeStyle = "#72501a";
    ctx.beginPath();
    ctx.roundRect(25, 399, 37, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawRings(model: GameCanvasModel) {
    if (model.beatEvents.length === 0) {
      this.drawRing(180, 190, 23, { alpha: 0.72, lowSensory: model.lowSensory });
      this.drawRing(180, 286, 29, { alpha: 0.76, lowSensory: model.lowSensory });
      this.drawRing(180, 402, 48, { accent: true, alpha: 0.94, lowSensory: model.lowSensory });
      return;
    }

    const results = new Map(model.beatResults.map((result) => [result.beatId, result]));
    for (const event of model.beatEvents) {
      const timeToBeat = event.time - model.currentTime;
      if (timeToBeat > VISUAL_LEAD_SEC || timeToBeat < -0.45) continue;
      const progress = clamp(1 - timeToBeat / VISUAL_LEAD_SEC, 0, 1);
      const sway = Math.sin((event.bar * 2.1 + event.beatInBar) * 1.4) * 42;
      const x = lerp(180 + sway * 0.35, 180 + sway * 0.06, progress);
      const y = lerp(165, 470, progress);
      const baseRadius = event.accentWeight === "strong" ? 42 : event.accentWeight === "medium" ? 33 : 25;
      const radius = baseRadius + Math.sin(progress * Math.PI) * 4;
      const result = results.get(event.id);
      const hiddenGuide = !event.guideVisible && timeToBeat > 0.42;
      const alpha = hiddenGuide ? 0.14 : result ? 0.26 : 0.96;
      this.drawRing(x, y, radius, {
        accent: event.isAccent,
        alpha: model.lowSensory ? Math.min(alpha, 0.74) : alpha,
        result: result?.judgement,
        lowSensory: model.lowSensory,
      });
    }
  }

  private drawRing(x: number, y: number, radius: number, style: RingStyle) {
    const ctx = this.context;
    const alpha = style.alpha ?? 1;
    const ringColor = style.result === "Miss"
      ? CANVAS_PALETTE.missRing
      : style.result
        ? CANVAS_PALETTE.hit
        : style.accent
          ? "#264969"
          : "#72c6c1";

    ctx.save();
    ctx.globalAlpha = alpha;
    if (!style.lowSensory && !style.result) {
      ctx.shadowColor = "rgba(107, 240, 224, 0.85)";
      ctx.shadowBlur = style.accent ? 16 : 9;
    }
    ctx.fillStyle = style.accent ? "rgba(255, 242, 202, 0.46)" : "rgba(160, 227, 221, 0.22)";
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = style.accent ? 8 : 5;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = style.accent ? "#d6ad54" : "#ecf0db";
    ctx.lineWidth = 1.6;
    ctx.setLineDash(style.accent ? [6, 4] : [4, 5]);
    ctx.beginPath();
    ctx.arc(x, y, Math.max(4, radius - (style.accent ? 5 : 3)), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (style.accent) {
      ctx.strokeStyle = "#e4c66f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, radius + 8, -Math.PI * 0.18, Math.PI * 1.17);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPlatforms() {
    const ctx = this.context;
    const drawPlatform = (x: number, y: number, radius: number, star = false) => {
      ctx.save();
      ctx.fillStyle = "rgba(91, 59, 22, 0.22)";
      ctx.beginPath();
      ctx.ellipse(x, y + 12, radius * 1.05, radius * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d5aa5b";
      ctx.strokeStyle = "#77521d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff1c8";
      ctx.beginPath();
      ctx.ellipse(x, y - 2, radius * 0.76, radius * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (star) {
        ctx.fillStyle = "#b58229";
        drawStar(ctx, x, y - 2, radius * 0.36, radius * 0.15);
        ctx.fill();
      }
      ctx.restore();
    };
    drawPlatform(110, 542, 43);
    drawPlatform(180, 548, 47, true);
  }

  private drawRunner(model: GameCanvasModel) {
    const ctx = this.context;
    const pulseAge = model.currentTime - model.jumpPulse;
    const jump = pulseAge >= 0 && pulseAge < 0.42 ? Math.sin((pulseAge / 0.42) * Math.PI) * 45 : 0;
    const x = 110;
    const y = 520 - jump;

    ctx.save();
    ctx.fillStyle = "rgba(55, 38, 18, 0.2)";
    ctx.beginPath();
    ctx.ellipse(x, 547, Math.max(20, 34 - jump * 0.2), 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(x, y);
    const body = ctx.createLinearGradient(-24, -55, 25, 30);
    body.addColorStop(0, "#fff9df");
    body.addColorStop(0.72, "#ead5a4");
    body.addColorStop(1, "#cda45d");
    ctx.fillStyle = body;
    ctx.strokeStyle = "#6a4e29";
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(0, -13, 28, 37, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#1d3854";
    ctx.beginPath();
    ctx.ellipse(-18, 5, 7, 13, 0.35, 0, Math.PI * 2);
    ctx.ellipse(18, 5, 7, 13, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-12, 27, 9, 5, -0.14, 0, Math.PI * 2);
    ctx.ellipse(12, 27, 9, 5, 0.14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#203a56";
    ctx.strokeStyle = "#16273d";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-3, -48, 23, 9, -0.17, Math.PI * 0.05, Math.PI * 1.08);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(13, -45, 15, 5, 0.26, Math.PI * 0.85, Math.PI * 1.9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#c59430";
    ctx.strokeStyle = "#76521c";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-4, -48, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff1b9";
    drawStar(ctx, -4, -48, 4.4, 1.8);
    ctx.fill();

    ctx.fillStyle = "#1d3a57";
    ctx.beginPath();
    ctx.ellipse(-9, -18, 3.8, 6.5, 0, 0, Math.PI * 2);
    ctx.ellipse(9, -18, 3.8, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#76d4d2";
    ctx.beginPath();
    ctx.arc(-16, -5, 4.3, 0, Math.PI * 2);
    ctx.arc(16, -5, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#72522d";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -7, 7, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();

    ctx.strokeStyle = "#aa7724";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(-41, -10 - jump * 0.07);
    ctx.stroke();
    ctx.fillStyle = "#d3a13d";
    ctx.beginPath();
    ctx.arc(-43, -12 - jump * 0.07, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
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
      const x = 110 + Math.cos(angle) * distance;
      const y = 522 + Math.sin(angle) * 8 - progress * 28;
      ctx.save();
      ctx.globalAlpha = (1 - progress) * 0.72;
      ctx.fillStyle = particle.judgement === "Perfect" ? "#d9af4a" : "#76d4d2";
      ctx.beginPath();
      ctx.arc(x, y, lerp(4, 1, progress), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawFeedback(model: GameCanvasModel) {
    if (!model.latestFeedback) return;
    const ctx = this.context;
    const age = model.currentTime - model.latestFeedback.at;
    if (age > 0.38) return;
    const progress = clamp(age / 0.38, 0, 1);
    const color: Record<JudgementName, string> = {
      Perfect: "#d7a846",
      Good: "#70c9c2",
      Miss: "#b55d58",
    };
    ctx.save();
    ctx.globalAlpha = (1 - progress) * 0.88;
    ctx.strokeStyle = color[model.latestFeedback.judgement];
    ctx.lineWidth = model.latestFeedback.judgement === "Perfect" ? 5 : 3;
    if (model.latestFeedback.judgement === "Miss") {
      ctx.beginPath();
      ctx.moveTo(95, 496);
      ctx.lineTo(125, 518);
      ctx.moveTo(125, 496);
      ctx.lineTo(95, 518);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(110, 507, lerp(12, model.latestFeedback.judgement === "Perfect" ? 40 : 29, progress), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawRail() {
    const ctx = this.context;
    ctx.save();
    ctx.strokeStyle = "#8a601f";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(18, 572);
    ctx.lineTo(342, 572);
    ctx.stroke();
    ctx.strokeStyle = "#e3bb60";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 568);
    ctx.lineTo(342, 568);
    ctx.stroke();
    for (const x of [25, 74, 286, 335]) {
      ctx.fillStyle = "#a97426";
      ctx.strokeStyle = "#6f4c19";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x - 4, 565, 8, 48, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#dfb75a";
      ctx.beginPath();
      ctx.arc(x, 561, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
