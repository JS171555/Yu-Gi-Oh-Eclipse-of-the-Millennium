import { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { PlayerId } from '../types/player';

interface Strike {
  x: number;
  y: number;
  centerY: number;
  beamHeight: number;
  beamWidth: number;
  radius: number;
  delay: number;
}
interface Props {
  targetOwner: PlayerId;
  onComplete: () => void;
}

const STRIKE_ORDER = [4, 3, 2, 1, 0] as const;
const STRIKE_INTERVAL_MS = 175;
const BOLT_DURATION_MS = 310;
const SEQUENCE_DURATION_MS = 1_150;
const SHEET_COLUMNS = 8;
const SHEET_ROWS = 8;
const SHEET_FRAMES = SHEET_COLUMNS * SHEET_ROWS;
const SHEET_FPS = 30;
const SOURCE_START = 0.21;
const SOURCE_END = 0.79;
const BOLT_TOP = -48;

function eased(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return 1 - (1 - t) ** 3;
}

function makeStrike(slot: number, rect: DOMRect): Strike {
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const beamHeight = Math.max(1, (y - BOLT_TOP) / (SOURCE_END - SOURCE_START));
  return {
    x,
    y,
    centerY: y - (SOURCE_END - 0.5) * beamHeight,
    beamHeight,
    beamWidth: rect.width * 1.45,
    radius: Math.max(rect.width, rect.height) * 0.52,
    delay: (4 - slot) * STRIKE_INTERVAL_MS,
  };
}

function drawSpriteBolt(
  context: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  strike: Strike,
  progress: number,
) {
  const frameSize = sheet.naturalWidth / SHEET_COLUMNS;
  const frame = Math.floor((progress * BOLT_DURATION_MS / 1_000) * SHEET_FPS * 1.5) % SHEET_FRAMES;
  const sourceX = (frame % SHEET_COLUMNS) * frameSize;
  const sourceY = Math.floor(frame / SHEET_COLUMNS) * frameSize;
  const reveal = eased(Math.min(1, progress / 0.58));
  const visibleHeadY = BOLT_TOP + (strike.y - BOLT_TOP) * reveal;
  const fadeIn = eased(progress / 0.09);
  const fadeOut = 1 - eased(Math.max(0, (progress - 0.74) / 0.26));

  context.save();
  context.beginPath();
  context.rect(
    strike.x - strike.beamWidth / 2 - 4,
    BOLT_TOP,
    strike.beamWidth + 8,
    Math.max(0, visibleHeadY - BOLT_TOP + 2),
  );
  context.clip();
  context.globalCompositeOperation = 'lighter';
  context.globalAlpha = fadeIn * fadeOut * 0.94;
  context.filter = 'sepia(0.82) saturate(1.45) hue-rotate(344deg) brightness(1.14)';
  context.translate(strike.x, strike.centerY);
  context.rotate(Math.PI / 2);
  context.drawImage(
    sheet,
    sourceX,
    sourceY,
    frameSize,
    frameSize,
    -strike.beamHeight / 2,
    -strike.beamWidth / 2,
    strike.beamHeight,
    strike.beamWidth,
  );
  context.restore();
}

function drawImpact(context: CanvasRenderingContext2D, strike: Strike, progress: number) {
  const arrival = Math.max(0, Math.min(1, (progress - 0.56) / 0.44));
  if (arrival <= 0) return;
  const fade = 1 - eased(Math.max(0, (arrival - 0.3) / 0.7));
  const pulse = eased(Math.min(1, arrival * 1.6));
  const radius = strike.radius * (0.12 + pulse * 0.88);

  context.save();
  context.globalCompositeOperation = 'lighter';
  context.globalAlpha = fade;
  context.translate(strike.x, strike.y);

  const flare = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  flare.addColorStop(0, 'rgba(255,255,242,0.82)');
  flare.addColorStop(0.14, 'rgba(255,229,157,0.4)');
  flare.addColorStop(0.46, 'rgba(231,166,73,0.12)');
  flare.addColorStop(1, 'rgba(231,166,73,0)');
  context.fillStyle = flare;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();

  context.globalAlpha = fade * 0.72;
  context.strokeStyle = 'rgba(255,239,194,0.9)';
  context.lineWidth = 1.3;
  context.shadowColor = '#e5b65d';
  context.shadowBlur = 8;
  context.beginPath();
  context.arc(0, 0, radius * (0.32 + pulse * 0.2), 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

function drawStrike(
  context: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  strike: Strike,
  progress: number,
) {
  drawSpriteBolt(context, sheet, strike, progress);
  drawImpact(context, strike, progress);
}

/** Sprite sheet vertical de Raigeki, com ponta inferior alinhada ao centro da carta. */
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
    let timeout = 0;
    let started = false;
    let disposed = false;
    let strikes: Strike[] = [];
    const sheet = new Image();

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
        return element ? [makeStrike(slot, element.getBoundingClientRect())] : [];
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
        drawStrike(context, sheet, strike, local / BOLT_DURATION_MS);
      });
      frame = window.requestAnimationFrame(draw);
    };

    let startedAt = 0;
    const start = () => {
      if (started || disposed) return;
      started = true;
      resizeAndMeasure();
      startedAt = performance.now();
      frame = window.requestAnimationFrame(draw);
      timeout = window.setTimeout(() => onCompleteRef.current(), SEQUENCE_DURATION_MS);
    };

    const onSheetError = () => onCompleteRef.current();
    sheet.onload = start;
    sheet.onerror = onSheetError;
    sheet.src = '/assets/effects/electric_arc_loop_sheet_1024.png';
    if (sheet.complete && sheet.naturalWidth > 0) start();

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resizeAndMeasure);
    STRIKE_ORDER.forEach((slot) => {
      const element = document.querySelector<HTMLElement>(`[data-testid="${targetOwner}-monster-${slot}"]`);
      if (element) observer?.observe(element);
    });
    window.addEventListener('resize', resizeAndMeasure);
    window.addEventListener('scroll', resizeAndMeasure, true);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      observer?.disconnect();
      window.removeEventListener('resize', resizeAndMeasure);
      window.removeEventListener('scroll', resizeAndMeasure, true);
      sheet.onload = null;
      sheet.onerror = null;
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
