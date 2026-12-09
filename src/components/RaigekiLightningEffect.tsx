import { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { PlayerId } from '../types/player';

interface Point { x: number; y: number }
interface Bolt { points: Point[]; width: number; branch: boolean }
interface Spark { angle: number; speed: number; length: number; size: number }
interface Strike {
  x: number;
  y: number;
  radius: number;
  delay: number;
  bolts: Bolt[];
  sparks: Spark[];
}
interface Props {
  targetOwner: PlayerId;
  onComplete: () => void;
}

const STRIKE_ORDER = [4, 3, 2, 1, 0] as const;
const STRIKE_INTERVAL_MS = 142;
const BOLT_DURATION_MS = 260;
const SEQUENCE_DURATION_MS = 1_050;

function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function makeBolt(start: Point, end: Point, random: () => number, branch = false): Point[] {
  let points = [start, end];
  const roughness = Math.max(12, Math.abs(end.y - start.y) * (branch ? 0.045 : 0.065));
  for (let level = 0; level < 4; level += 1) {
    const refined: Point[] = [points[0]];
    for (let index = 0; index < points.length - 1; index += 1) {
      const a = points[index];
      const b = points[index + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy) || 1;
      const offset = (random() * 2 - 1) * roughness * (0.57 ** level);
      refined.push({
        x: (a.x + b.x) / 2 - (dy / length) * offset,
        y: (a.y + b.y) / 2 + (dx / length) * offset,
      }, b);
    }
    points = refined;
  }
  return points;
}

function makeStrike(slot: number, rect: DOMRect, viewportWidth: number): Strike {
  const random = seededRandom(337_000 + slot * 7_919);
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const start = { x: x + (random() - 0.5) * Math.min(100, rect.width * 1.3), y: -48 };
  const main = makeBolt(start, { x, y }, random);
  const bolts: Bolt[] = [{ points: main, width: 5.2, branch: false }];

  // Dois ramos curtos mantêm o raio legível sem preencher a tela de ruído.
  for (let index = 0; index < 2; index += 1) {
    const forkIndex = Math.floor(main.length * (0.34 + index * 0.25 + random() * 0.08));
    const fork = main[Math.min(main.length - 4, forkIndex)];
    const direction = index === 0 ? -1 : 1;
    const branchEnd = {
      x: Math.max(12, Math.min(viewportWidth - 12, fork.x + direction * (38 + random() * 38))),
      y: Math.min(y - 24, fork.y + 48 + random() * 44),
    };
    bolts.push({ points: makeBolt(fork, branchEnd, random, true), width: 2.6, branch: true });
  }

  const sparks = Array.from({ length: 7 }, () => ({
    angle: random() * Math.PI * 2,
    speed: 46 + random() * 104,
    length: 4 + random() * 8,
    size: 0.8 + random() * 1.1,
  }));
  return {
    x,
    y,
    radius: Math.max(rect.width, rect.height) * 0.58,
    delay: (4 - slot) * STRIKE_INTERVAL_MS,
    bolts,
    sparks,
  };
}

function eased(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return 1 - (1 - t) ** 3;
}

function strokeBolt(
  context: CanvasRenderingContext2D,
  points: Point[],
  reveal: number,
  width: number,
  color: string,
  blur: number,
  alpha: number,
) {
  if (reveal <= 0 || points.length < 2) return;
  const last = Math.min(points.length - 1, Math.max(1, Math.floor(reveal * (points.length - 1))));
  const fraction = reveal >= 1 ? 1 : reveal * (points.length - 1) - (last - 1);
  const from = points[last - 1];
  const to = points[last];
  context.save();
  context.globalAlpha = alpha;
  context.strokeStyle = color;
  context.lineWidth = width;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.shadowColor = color;
  context.shadowBlur = blur;
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < last; index += 1) context.lineTo(points[index].x, points[index].y);
  context.lineTo(from.x + (to.x - from.x) * fraction, from.y + (to.y - from.y) * fraction);
  context.stroke();
  context.restore();
}

function drawImpact(context: CanvasRenderingContext2D, strike: Strike, progress: number) {
  const arrival = Math.max(0, Math.min(1, (progress - 0.48) / 0.52));
  if (arrival <= 0) return;
  const fade = 1 - eased(Math.max(0, (arrival - 0.28) / 0.72));
  const pulse = eased(Math.min(1, arrival * 1.65));
  const radius = strike.radius * (0.14 + pulse * 0.86);

  context.save();
  context.globalCompositeOperation = 'lighter';
  context.globalAlpha = fade;
  context.translate(strike.x, strike.y);

  const flare = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  flare.addColorStop(0, 'rgba(255,255,242,0.88)');
  flare.addColorStop(0.12, 'rgba(255,229,157,0.46)');
  flare.addColorStop(0.42, 'rgba(231,166,73,0.14)');
  flare.addColorStop(1, 'rgba(231,166,73,0)');
  context.fillStyle = flare;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();

  context.globalAlpha = fade * 0.74;
  context.strokeStyle = 'rgba(255,239,194,0.9)';
  context.lineWidth = 1.3;
  context.shadowColor = '#e5b65d';
  context.shadowBlur = 8;
  context.beginPath();
  context.arc(0, 0, radius * (0.34 + pulse * 0.22), 0, Math.PI * 2);
  context.stroke();
  context.restore();

  const sparkProgress = Math.min(1, arrival * 1.5);
  context.save();
  context.globalCompositeOperation = 'lighter';
  strike.sparks.forEach((spark) => {
    const distance = spark.speed * sparkProgress;
    const sx = strike.x + Math.cos(spark.angle) * distance;
    const sy = strike.y + Math.sin(spark.angle) * distance - 10 * sparkProgress;
    context.globalAlpha = fade * (1 - sparkProgress * 0.62);
    context.strokeStyle = sparkProgress < 0.48 ? '#fff3cb' : '#e8b55b';
    context.lineWidth = spark.size;
    context.lineCap = 'round';
    context.shadowColor = '#efbd69';
    context.shadowBlur = 4;
    context.beginPath();
    context.moveTo(sx, sy);
    context.lineTo(sx - Math.cos(spark.angle) * spark.length, sy - Math.sin(spark.angle) * spark.length);
    context.stroke();
  });
  context.restore();
}

function drawStrike(context: CanvasRenderingContext2D, strike: Strike, progress: number) {
  const reveal = eased(Math.min(1, progress / 0.62));
  const fade = 1 - eased(Math.max(0, (progress - 0.72) / 0.28));
  context.globalCompositeOperation = 'lighter';

  strike.bolts.forEach((bolt) => {
    const branchReveal = bolt.branch ? Math.max(0, (reveal - 0.24) / 0.76) : reveal;
    if (branchReveal <= 0) return;
    strokeBolt(context, bolt.points, branchReveal, bolt.width * 1.9, 'rgba(218,157,67,0.24)', 12, fade);
    strokeBolt(context, bolt.points, branchReveal, bolt.width * 0.76, '#f1c36c', 5, fade * 0.92);
    strokeBolt(context, bolt.points, branchReveal, Math.max(1, bolt.width * 0.22), '#fffdf1', 2, fade);
  });

  drawImpact(context, strike, progress);
}

/** Descarga em canvas com ramificações contidas e impacto alinhado ao centro de cada carta. */
export function RaigekiLightningEffect({ targetOwner, onComplete }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    let frame = 0;
    let strikes: Strike[] = [];

    const resizeAndMeasure = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      strikes = STRIKE_ORDER.flatMap((slot) => {
        const element = document.querySelector<HTMLElement>(`[data-testid="${targetOwner}-monster-${slot}"]`);
        return element ? [makeStrike(slot, element.getBoundingClientRect(), width)] : [];
      });
    };

    const startedAt = performance.now();
    const draw = (now: number) => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      context.clearRect(0, 0, width, height);
      const elapsed = now - startedAt;
      strikes.forEach((strike) => {
        const local = elapsed - strike.delay;
        if (local < 0 || local > BOLT_DURATION_MS) return;
        drawStrike(context, strike, local / BOLT_DURATION_MS);
      });
      frame = window.requestAnimationFrame(draw);
    };

    resizeAndMeasure();
    frame = window.requestAnimationFrame(draw);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resizeAndMeasure);
    STRIKE_ORDER.forEach((slot) => {
      const element = document.querySelector<HTMLElement>(`[data-testid="${targetOwner}-monster-${slot}"]`);
      if (element) observer?.observe(element);
    });
    window.addEventListener('resize', resizeAndMeasure);
    window.addEventListener('scroll', resizeAndMeasure, true);
    const timeout = window.setTimeout(() => onCompleteRef.current(), SEQUENCE_DURATION_MS);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      observer?.disconnect();
      window.removeEventListener('resize', resizeAndMeasure);
      window.removeEventListener('scroll', resizeAndMeasure, true);
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };
  }, [targetOwner]);

  return createPortal(
    <canvas
      ref={canvasRef}
      className="raigeki-lightning-canvas"
      aria-hidden="true"
      data-testid="raigeki-lightning-effect"
      data-target-owner={targetOwner}
    />,
    document.body,
  );
}
