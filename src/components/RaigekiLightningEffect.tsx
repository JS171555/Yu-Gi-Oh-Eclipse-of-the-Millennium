import { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { PlayerId } from '../types/player';

interface Point { x: number; y: number }
interface Bolt { points: Point[]; width: number; branch: boolean }
interface Spark { angle: number; speed: number; size: number; drift: number }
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
const STRIKE_INTERVAL_MS = 128;
const BOLT_DURATION_MS = 410;
const SEQUENCE_DURATION_MS = 1_060;

function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function makeBolt(start: Point, end: Point, random: () => number, branch = false): Point[] {
  let points = [start, end];
  const roughness = Math.max(14, Math.abs(end.y - start.y) * (branch ? 0.06 : 0.075));
  for (let level = 0; level < 5; level += 1) {
    const refined: Point[] = [points[0]];
    for (let index = 0; index < points.length - 1; index += 1) {
      const a = points[index];
      const b = points[index + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy) || 1;
      const offset = (random() * 2 - 1) * roughness * (0.58 ** level);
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
  const start = { x: x + (random() - 0.5) * Math.min(80, rect.width), y: -80 };
  const end = { x, y };
  const main = makeBolt(start, end, random);
  const bolts: Bolt[] = [{ points: main, width: 18, branch: false }];

  // A fine offset arc adds a second hot filament without obscuring the main bolt.
  const arcEnd = { x: x + (random() - 0.5) * 13, y: y - 3 };
  bolts.push({
    points: makeBolt({ x: start.x + 14, y: start.y - 12 }, arcEnd, random, true),
    width: 5,
    branch: true,
  });

  for (let index = 0; index < 5; index += 1) {
    const forkIndex = 4 + Math.floor(random() * (main.length - 10));
    const fork = main[Math.max(3, Math.min(main.length - 4, forkIndex))];
    const direction = index % 2 === 0 ? -1 : 1;
    const branchEnd = {
      x: Math.max(12, Math.min(viewportWidth - 12, fork.x + direction * (42 + random() * 105))),
      y: Math.min(y + 100, fork.y + 38 + random() * 105),
    };
    bolts.push({ points: makeBolt(fork, branchEnd, random, true), width: 7 + random() * 3, branch: true });
  }

  const sparks = Array.from({ length: 18 }, () => ({
    angle: random() * Math.PI * 2,
    speed: 70 + random() * 240,
    size: 1 + random() * 2.8,
    drift: random() * 0.35 + 0.1,
  }));
  return {
    x,
    y,
    radius: Math.max(rect.width, rect.height) * 0.88,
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
  const arrival = Math.max(0, Math.min(1, (progress - 0.42) / 0.58));
  if (arrival <= 0) return;
  const fade = 1 - eased(Math.max(0, (arrival - 0.24) / 0.76));
  const radius = strike.radius * (0.12 + eased(arrival) * 0.88);
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.globalAlpha = fade;
  context.translate(strike.x, strike.y);

  const flare = context.createRadialGradient(0, 0, 1, 0, 0, radius);
  flare.addColorStop(0, 'rgba(255,255,239,0.96)');
  flare.addColorStop(0.12, 'rgba(255,230,132,0.76)');
  flare.addColorStop(0.42, 'rgba(255,119,21,0.28)');
  flare.addColorStop(1, 'rgba(255,71,8,0)');
  context.fillStyle = flare;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = 'rgba(255,247,204,0.96)';
  context.lineWidth = 2.2;
  context.shadowColor = '#ffad24';
  context.shadowBlur = 20;
  context.beginPath();
  context.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  context.stroke();

  context.lineWidth = 1.5;
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2;
    const inner = radius * (0.22 + (index % 3) * 0.06);
    const outer = radius * (0.72 + (index % 2) * 0.22);
    context.beginPath();
    context.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
    context.lineTo(Math.cos(angle + 0.045) * outer, Math.sin(angle + 0.045) * outer);
    context.stroke();
  }
  context.restore();

  const sparkProgress = Math.max(0, Math.min(1, arrival * 1.35));
  context.save();
  context.globalCompositeOperation = 'lighter';
  strike.sparks.forEach((spark) => {
    const distance = spark.speed * sparkProgress * spark.drift;
    const sx = strike.x + Math.cos(spark.angle) * distance;
    const sy = strike.y + Math.sin(spark.angle) * distance - 25 * sparkProgress * spark.drift;
    context.globalAlpha = fade * (1 - sparkProgress * 0.72);
    context.fillStyle = sparkProgress < 0.42 ? '#fffbd5' : '#ffad35';
    context.shadowColor = '#ff7b18';
    context.shadowBlur = 9;
    context.beginPath();
    context.arc(sx, sy, spark.size * (1 - sparkProgress * 0.55), 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}

function drawStrike(context: CanvasRenderingContext2D, strike: Strike, progress: number) {
  const reveal = eased(Math.min(1, progress / 0.57));
  const fade = 1 - eased(Math.max(0, (progress - 0.58) / 0.42));
  context.globalCompositeOperation = 'lighter';

  strike.bolts.forEach((bolt) => {
    const branchReveal = bolt.branch ? Math.max(0, (reveal - 0.22) / 0.78) : reveal;
    if (branchReveal <= 0) return;
    strokeBolt(context, bolt.points, branchReveal, bolt.width * 2.8, 'rgba(255,79,12,0.9)', 28, fade * 0.78);
    strokeBolt(context, bolt.points, branchReveal, bolt.width * 1.12, '#ff9d19', 16, fade * 0.95);
    strokeBolt(context, bolt.points, branchReveal, Math.max(1.35, bolt.width * 0.25), '#fffde9', 9, fade);
  });

  if (progress > 0.38 && progress < 0.88) {
    const flash = (1 - Math.abs(progress - 0.52) / 0.36) * 0.085;
    context.save();
    context.globalCompositeOperation = 'screen';
    context.globalAlpha = Math.max(0, flash);
    context.fillStyle = '#ffd77b';
    context.fillRect(0, 0, context.canvas.clientWidth, context.canvas.clientHeight);
    context.restore();
  }
  drawImpact(context, strike, progress);
}

/** Efeito procedural em canvas: arcos ramificados, núcleo incandescente e descarga de impacto. */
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
    const startedAt = performance.now();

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
