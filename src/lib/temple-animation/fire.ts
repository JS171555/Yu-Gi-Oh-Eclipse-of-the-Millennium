import type { TorchDef } from './config';
import { easeOutBack, clamp, rgba } from './math';

interface Layer { w: number; h: number; c: readonly [number, number, number, number] }
const LAYERS: ReadonlyArray<Layer> = [
  { w: 1.0, h: 1.0, c: [255, 70, 10, 0.5] },
  { w: 0.74, h: 0.86, c: [255, 140, 20, 0.7] },
  { w: 0.5, h: 0.7, c: [255, 205, 70, 0.82] },
  { w: 0.28, h: 0.5, c: [255, 248, 210, 0.92] },
];
const N = 6;

/**
 * Chama procedural: línguas de fogo (gota com ponta oscilante) em 4 camadas de cor
 * (vermelho → laranja → amarelo → núcleo branco), com flicker independente por língua.
 * `amt` 0..1 = crescimento (nasce da boca do braseiro, com leve estouro).
 */
export function drawFlame(ctx: CanvasRenderingContext2D, torch: TorchDef, t: number, amt: number): void {
  if (amt <= 0.005) return;
  const grow = Math.max(0, easeOutBack(clamp(amt)));
  const { x, y, w: W, h: H0, seed } = torch;
  const H = H0 * grow;
  ctx.globalCompositeOperation = 'lighter';

  for (const L of LAYERS) {
    ctx.fillStyle = rgba(L.c[0], L.c[1], L.c[2], L.c[3] * Math.min(1, amt * 1.6));
    for (let i = 0; i < N; i++) {
      const fx = (i / (N - 1) - 0.5) * 2; // -1..1
      const center = 1 - Math.abs(fx) * 0.55;
      const fl = 0.8 + 0.12 * Math.sin(t * (5.2 + i * 1.3) + seed + i * 2.1) + 0.08 * Math.sin(t * (11 + i) + seed * 2);
      const h = H * L.h * (0.5 + 0.5 * center) * fl;
      const w = W * L.w * 0.44 * (0.65 + 0.35 * center);
      const bx = x + fx * W * 0.78 * (0.55 + 0.45 * L.w);
      const sway = Math.sin(t * (2.4 + i * 0.4) + seed * 1.7 + i) * W * 0.32 + fx * W * 0.1;
      const tipX = bx + sway * (0.6 + 0.4 * center);
      const tipY = y - h;
      ctx.beginPath();
      ctx.moveTo(bx - w, y);
      ctx.bezierCurveTo(bx - w * 1.15, y - h * 0.4, tipX - w * 0.35 + sway * 0.2, y - h * 0.72, tipX, tipY);
      ctx.bezierCurveTo(tipX + w * 0.35 + sway * 0.2, y - h * 0.72, bx + w * 1.15, y - h * 0.4, bx + w, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Brilho que a chama lança no ar e nas pedras (flicker). */
export function drawFlameGlow(ctx: CanvasRenderingContext2D, torch: TorchDef, t: number, amt: number, burst: number): void {
  if (amt <= 0.005 && burst <= 0.005) return;
  const { x, y, h, seed } = torch;
  const fl = 0.85 + 0.1 * Math.sin(t * 7.1 + seed) + 0.05 * Math.sin(t * 13.7 + seed * 3);
  ctx.globalCompositeOperation = 'lighter';
  const r = 190 * (0.6 + 0.4 * amt);
  const cy = y - h * 0.4;
  const g = ctx.createRadialGradient(x, cy, 6, x, cy, r);
  g.addColorStop(0, rgba(255, 190, 80, 0.55 * amt * fl));
  g.addColorStop(0.4, rgba(255, 110, 20, 0.22 * amt * fl));
  g.addColorStop(1, rgba(255, 70, 10, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, cy - r, r * 2, r * 2);
  if (burst > 0.01) {
    const br = 70 + 80 * burst;
    const b = ctx.createRadialGradient(x, y - 14, 0, x, y - 14, br);
    b.addColorStop(0, rgba(255, 250, 220, 0.85 * burst));
    b.addColorStop(0.5, rgba(255, 190, 80, 0.4 * burst));
    b.addColorStop(1, rgba(255, 120, 30, 0));
    ctx.fillStyle = b;
    ctx.fillRect(x - br, y - 14 - br, br * 2, br * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}
