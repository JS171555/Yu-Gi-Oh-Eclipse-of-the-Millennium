import { ANCHORS, BEAM, PALETTE, STARS } from './config';
import { TAU, rgba } from './math';

const [GR, GG, GB] = PALETTE.glow;
const [SR, SG, SB] = PALETTE.glowSoft;
const [HR, HG, HB] = PALETTE.glowHot;

/** Estrela de 4 pontas (como as da arte), aditiva. */
export function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: readonly [number, number, number],
  alpha: number,
): void {
  if (alpha <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.5);
  g.addColorStop(0, rgba(color[0], color[1], color[2], alpha * 0.45));
  g.addColorStop(1, rgba(color[0], color[1], color[2], 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3);

  ctx.fillStyle = rgba(255, 255, 255, alpha * 0.9);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * Math.PI) / 4;
    const rr = i & 1 ? r * 0.2 : r;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** Cintilação de estrelinhas mágicas ao redor do cristal. */
export function drawSky(ctx: CanvasRenderingContext2D, t: number, amt: number): void {
  if (amt <= 0.01) return;
  ctx.globalCompositeOperation = 'lighter';
  for (const s of STARS) {
    const tw = Math.pow(0.5 + 0.5 * Math.sin(t * s.speed + s.phase), 2.2);
    drawStar(ctx, s.x, s.y, s.size * (0.75 + 0.45 * tw), tw * 0.25, s.color, amt * (0.25 + 0.75 * tw));
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Halo grande + médio ao redor do cristal. */
export function drawCrystalBloom(ctx: CanvasRenderingContext2D, cx: number, cy: number, amt: number, pulse: number): void {
  if (amt <= 0.01) return;
  ctx.globalCompositeOperation = 'lighter';
  const big = 52 + pulse * 5;
  let g = ctx.createRadialGradient(cx, cy, 2, cx, cy, big);
  g.addColorStop(0, rgba(GR, GG, GB, 0.5 * amt));
  g.addColorStop(0.35, rgba(SR, SG, SB, 0.24 * amt));
  g.addColorStop(1, rgba(SR, SG, SB, 0));
  ctx.fillStyle = g;
  ctx.fillRect(cx - big, cy - big, big * 2, big * 2);

  const mid = 22 + pulse * 2;
  g = ctx.createRadialGradient(cx, cy, 0, cx, cy, mid);
  g.addColorStop(0, rgba(HR, HG, HB, 0.7 * amt));
  g.addColorStop(1, rgba(GR, GG, GB, 0));
  ctx.fillStyle = g;
  ctx.fillRect(cx - mid, cy - mid, mid * 2, mid * 2);
  ctx.globalCompositeOperation = 'source-over';
}

/** Raios de luz girando lentamente (dois conjuntos em sentidos opostos) + faixa de flare horizontal. */
export function drawRays(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  amt: number,
  count: number,
): void {
  if (amt <= 0.02 || count <= 0) return;
  ctx.globalCompositeOperation = 'lighter';
  ctx.save();
  ctx.translate(cx, cy);
  for (let set = 0; set < 2; set++) {
    const dir = set ? -1 : 1;
    const len = set ? 38 : 56;
    const rot = t * 0.22 * dir + set * 0.4;
    const half = set ? 0.045 : 0.032;
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, len);
    const a = (set ? 0.16 : 0.22) * amt * (0.75 + 0.25 * Math.sin(t * 1.9 + set * 2));
    g.addColorStop(0, rgba(HR, HG, HB, a));
    g.addColorStop(1, rgba(GR, GG, GB, 0));
    ctx.fillStyle = g;
    for (let i = 0; i < count; i++) {
      const ang = rot + (i * TAU) / count;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang - half) * len, Math.sin(ang - half) * len);
      ctx.lineTo(Math.cos(ang + half) * len, Math.sin(ang + half) * len);
      ctx.closePath();
      ctx.fill();
    }
  }
  // flare horizontal
  const fl = 46 * (0.9 + 0.1 * Math.sin(t * 2.4));
  ctx.scale(1, 0.07);
  const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, fl);
  fg.addColorStop(0, rgba(255, 235, 255, 0.5 * amt));
  fg.addColorStop(1, rgba(GR, GG, GB, 0));
  ctx.fillStyle = fg;
  ctx.fillRect(-fl, -fl, fl * 2, fl * 2);
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}

/** Anéis de energia que partem do cristal. */
export function drawShockwaves(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  period: number,
  amt: number,
): void {
  if (amt <= 0.02) return;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) {
    const u = (((t / period) - i * 0.5) % 1 + 1) % 1;
    const r = 8 + 40 * (1 - Math.pow(1 - u, 2));
    const a = Math.pow(1 - u, 2) * 0.34 * amt;
    ctx.lineWidth = 1.5 * (1 - u) + 0.3;
    ctx.strokeStyle = rgba(HR, HG, HB, a);
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.9, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Flash de ignição (pico quando o cristal surge). */
export function drawFlash(ctx: CanvasRenderingContext2D, cx: number, cy: number, amt: number): void {
  if (amt <= 0.01) return;
  ctx.globalCompositeOperation = 'lighter';
  const r = 30 + 40 * amt;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(255, 245, 255, 0.85 * amt));
  g.addColorStop(0.4, rgba(HR, HG, HB, 0.4 * amt));
  g.addColorStop(1, rgba(GR, GG, GB, 0));
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.globalCompositeOperation = 'source-over';
}

/** Wisps luminosos orbitando o cristal em espiral, com rastro. */
export function drawOrbit(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  amt: number,
  count: number,
): void {
  if (amt <= 0.02 || count <= 0) return;
  ctx.globalCompositeOperation = 'lighter';
  ctx.save();
  ctx.translate(cx, cy + 3);
  ctx.rotate(-0.32);
  for (let i = 0; i < count; i++) {
    const rx = 17 + (i % 3) * 7.5;
    const ry = rx * 0.3;
    const sp = 0.85 + (i % 3) * 0.22;
    const base = t * sp + (i * TAU) / count;
    for (let k = 7; k >= 0; k--) {
      const a = base - k * 0.11;
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry + Math.sin(t * 1.4 + i) * 1.2;
      const front = Math.sin(a) > 0 ? 1 : 0.55;
      const f = (1 - k / 8) * amt * front;
      const s = (k === 0 ? 1.5 : 1.0 * (1 - k / 10)) * (front > 0.9 ? 1.2 : 0.9);
      ctx.fillStyle = rgba(k === 0 ? HR : GR, k === 0 ? HG : GG, k === 0 ? HB : GB, f * (k === 0 ? 0.95 : 0.5));
      ctx.beginPath();
      ctx.arc(px, py, s, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}

export const doorFlicker = (t: number): number =>
  0.84 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.04 * Math.sin(t * 17.9);

/** Interior da porta (desenhado em coordenadas de referência; o chamador recorta pela forma real da porta). */
export function drawDoorInterior(c: CanvasRenderingContext2D, t: number, a: number): void {
  const g = c.createLinearGradient(0, 140, 0, 172);
  g.addColorStop(0, rgba(130, 50, 225, 0.4 * a));
  g.addColorStop(0.55, rgba(190, 100, 255, 0.5 * a));
  g.addColorStop(1, rgba(235, 190, 255, 0.55 * a));
  c.fillStyle = g;
  c.fillRect(86, 138, 36, 38);
  c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const sx = 97 + i * 4.4 + Math.sin(t * 1.7 + i * 2.1) * 1.2;
    const sy = 172 - ((t * 13 + i * 8.5) % 30);
    const lg = c.createLinearGradient(0, sy + 7, 0, sy - 7);
    lg.addColorStop(0, rgba(HR, HG, HB, 0));
    lg.addColorStop(0.5, rgba(255, 245, 255, 0.7 * a));
    lg.addColorStop(1, rgba(HR, HG, HB, 0));
    c.strokeStyle = lg;
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(sx, sy + 7);
    c.lineTo(sx + Math.sin(t * 2 + i) * 1.1, sy - 7);
    c.stroke();
  }
}

/** Feixe de luz da porta descendo pela escada (o chamador recorta pela estrutura). */
export function drawDoorBeam(c: CanvasRenderingContext2D, a: number): void {
  const g = c.createLinearGradient(104, 171, 82, 200);
  g.addColorStop(0, rgba(GR, GG, GB, 0.55 * a));
  g.addColorStop(0.6, rgba(SR, SG, SB, 0.22 * a));
  g.addColorStop(1, rgba(SR, SG, SB, 0));
  c.fillStyle = g;
  c.beginPath();
  BEAM.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.closePath();
  c.fill();
}

/** Bloom ao redor da porta (aditivo, sem recorte). */
export function drawDoor(ctx: CanvasRenderingContext2D, t: number, amt: number): void {
  if (amt <= 0.01) return;
  const a = amt * doorFlicker(t);
  const { x, y } = ANCHORS.door;
  ctx.globalCompositeOperation = 'lighter';
  ctx.save();
  ctx.translate(x, y + 2);
  ctx.scale(1, 1.35);
  const bl = ctx.createRadialGradient(0, 0, 2, 0, 0, 27);
  bl.addColorStop(0, rgba(GR, GG, GB, 0.4 * a));
  bl.addColorStop(0.5, rgba(SR, SG, SB, 0.15 * a));
  bl.addColorStop(1, rgba(SR, SG, SB, 0));
  ctx.fillStyle = bl;
  ctx.fillRect(-27, -27, 54, 54);
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}

/** Contorno mágico: ignição de baixo para cima + faixa de luz percorrendo a silhueta. */
export function sweepStops(g: CanvasGradient): void {
  g.addColorStop(0.0, 'rgba(255,235,255,1)');
  g.addColorStop(0.03, 'rgba(205,130,255,0.75)');
  g.addColorStop(0.11, 'rgba(150,70,230,0)');
  g.addColorStop(0.44, 'rgba(150,70,230,0)');
  g.addColorStop(0.5, 'rgba(255,235,255,1)');
  g.addColorStop(0.53, 'rgba(205,130,255,0.75)');
  g.addColorStop(0.61, 'rgba(150,70,230,0)');
  g.addColorStop(0.94, 'rgba(150,70,230,0)');
  g.addColorStop(1.0, 'rgba(255,235,255,1)');
}


