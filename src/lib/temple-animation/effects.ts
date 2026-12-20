import { ANCHORS, DOORWAY, PALETTE, STARS } from './config';
import { TAU, rgba } from './math';

const [GR, GG, GB] = PALETTE.gold;
const [HR, HG, HB] = PALETTE.hot;
const [AR, AG, AB] = PALETTE.amber;

function radial(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stops: ReadonlyArray<readonly [number, string]>): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, alpha: number): void {
  if (alpha <= 0.01) return;
  radial(ctx, x, y, r * 1.6, [[0, rgba(GR, GG, GB, alpha * 0.5)], [1, rgba(GR, GG, GB, 0)]]);
  ctx.fillStyle = rgba(255, 250, 225, alpha * 0.95);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * Math.PI) / 4;
    const rr = i & 1 ? r * 0.2 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawSparkles(ctx: CanvasRenderingContext2D, t: number, amt: number): void {
  if (amt <= 0.01) return;
  ctx.globalCompositeOperation = 'lighter';
  for (const s of STARS) {
    const tw = Math.pow(0.5 + 0.5 * Math.sin(t * s.speed + s.phase), 2.4);
    drawStar(ctx, s.x, s.y, s.size * (0.7 + 0.5 * tw), tw * 0.3, amt * (0.2 + 0.8 * tw));
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Emblema alado sobre a porta: bloom pulsante + coroa de raios. */
export function drawEmblem(ctx: CanvasRenderingContext2D, t: number, amt: number, pulse: number): void {
  if (amt <= 0.01) return;
  const { x, y, r } = ANCHORS.emblem;
  ctx.globalCompositeOperation = 'lighter';
  radial(ctx, x, y, r * 4.2, [
    [0, rgba(HR, HG, HB, (0.38 + 0.14 * pulse) * amt)],
    [0.35, rgba(GR, GG, GB, 0.2 * amt)],
    [1, rgba(AR, AG, AB, 0)],
  ]);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.2);
  const g = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 3);
  g.addColorStop(0, rgba(HR, HG, HB, 0.45 * amt));
  g.addColorStop(1, rgba(GR, GG, GB, 0));
  ctx.fillStyle = g;
  for (let i = 0; i < 14; i++) {
    const a = (i * TAU) / 14;
    const l = r * (i & 1 ? 2.1 : 3);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.07) * r * 0.5, Math.sin(a - 0.07) * r * 0.5);
    ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l);
    ctx.lineTo(Math.cos(a + 0.07) * r * 0.5, Math.sin(a + 0.07) * r * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}

/** Friso de luz central + flash horizontal na ignição da abertura. */
export function drawSeam(ctx: CanvasRenderingContext2D, amt: number, flash: number): void {
  if (amt <= 0.01 && flash <= 0.01) return;
  const x = ANCHORS.door.x;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x - 8, 0, x + 8, 0);
  g.addColorStop(0, rgba(GR, GG, GB, 0));
  g.addColorStop(0.5, rgba(255, 245, 210, 0.95 * amt));
  g.addColorStop(1, rgba(GR, GG, GB, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - 8, DOORWAY.y0, 16, DOORWAY.y1 - DOORWAY.y0);
  if (flash > 0.01) {
    ctx.save();
    ctx.translate(x, ANCHORS.door.y);
    ctx.scale(1, 0.1);
    radial(ctx, 0, 0, 230, [[0, rgba(255, 250, 225, 0.95 * flash)], [1, rgba(GR, GG, GB, 0)]]);
    ctx.restore();
    radial(ctx, x, ANCHORS.door.y, 90 + 80 * flash, [[0, rgba(255, 245, 210, 0.6 * flash)], [1, rgba(GR, GG, GB, 0)]]);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Luz escorrendo da porta para os degraus (o chamador recorta pela estrutura). Em coords de arte. */
export function drawSpillShape(c: CanvasRenderingContext2D, t: number, amt: number, pulse: number): void {
  const fy = ANCHORS.floorY;
  const cx = ANCHORS.door.x;
  const g = c.createLinearGradient(0, fy - 4, 0, fy + 115);
  g.addColorStop(0, rgba(255, 228, 150, 0.75 * amt));
  g.addColorStop(0.5, rgba(GR, GG, GB, 0.32 * amt));
  g.addColorStop(1, rgba(AR, AG, AB, 0));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(DOORWAY.x0, fy - 4);
  c.lineTo(DOORWAY.x1, fy - 4);
  c.lineTo(cx + 250, fy + 115);
  c.lineTo(cx - 250, fy + 115);
  c.closePath();
  c.fill();
  for (let i = 0; i < 5; i++) {
    const f = i / 4 - 0.5;
    const sh = 0.6 + 0.4 * Math.sin(t * 1.6 + i * 1.9);
    const bg = c.createLinearGradient(0, fy, 0, fy + 115);
    bg.addColorStop(0, rgba(255, 238, 180, 0.4 * amt * sh));
    bg.addColorStop(1, rgba(GR, GG, GB, 0));
    c.fillStyle = bg;
    c.beginPath();
    c.moveTo(cx + f * 90, fy);
    c.lineTo(cx + f * 90 + 14, fy);
    c.lineTo(cx + f * 400 + 30, fy + 115);
    c.lineTo(cx + f * 400 - 20, fy + 115);
    c.closePath();
    c.fill();
  }
  c.save();
  c.translate(cx, fy + 10);
  c.scale(1, 0.2);
  radial(c, 0, 0, 190 + pulse * 12, [[0, rgba(255, 238, 180, 0.8 * amt)], [0.5, rgba(GR, GG, GB, 0.3 * amt)], [1, rgba(AR, AG, AB, 0)]]);
  c.restore();
}

/** Bloom que ilumina a fachada com a luz de dentro. */
export function drawBloom(ctx: CanvasRenderingContext2D, amt: number, pulse: number): void {
  if (amt <= 0.01) return;
  ctx.globalCompositeOperation = 'lighter';
  radial(ctx, ANCHORS.door.x, ANCHORS.door.y + 50, 300 + pulse * 20, [
    [0, rgba(255, 220, 140, 0.3 * amt)],
    [0.5, rgba(AR, AG, AB, 0.1 * amt)],
    [1, rgba(AR, AG, AB, 0)],
  ]);
  ctx.globalCompositeOperation = 'source-over';
}

/** Luz na borda livre da folha (contra-luz da câmara). */
export function drawEdgeLight(ctx: CanvasRenderingContext2D, x: number, s: number, amt: number): void {
  if (amt <= 0.01) return;
  const cy = ANCHORS.door.y;
  const top = cy + (DOORWAY.y0 - cy) * s, bot = cy + (DOORWAY.y1 - cy) * s;
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x - 6, 0, x + 6, 0);
  g.addColorStop(0, rgba(GR, GG, GB, 0));
  g.addColorStop(0.5, rgba(255, 244, 205, 0.95 * amt));
  g.addColorStop(1, rgba(GR, GG, GB, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - 6, top, 12, bot - top);
  ctx.globalCompositeOperation = 'source-over';
}

export function sweepStops(g: CanvasGradient): void {
  g.addColorStop(0.0, 'rgba(255,246,215,1)');
  g.addColorStop(0.03, 'rgba(255,205,100,0.75)');
  g.addColorStop(0.11, 'rgba(230,140,30,0)');
  g.addColorStop(0.44, 'rgba(230,140,30,0)');
  g.addColorStop(0.5, 'rgba(255,246,215,1)');
  g.addColorStop(0.53, 'rgba(255,205,100,0.75)');
  g.addColorStop(0.61, 'rgba(230,140,30,0)');
  g.addColorStop(0.94, 'rgba(230,140,30,0)');
  g.addColorStop(1.0, 'rgba(255,246,215,1)');
}
