import { ANCHORS, DOORWAY, PALETTE } from './config';
import type { LeafTex } from './layers';
import { TAU, rgba } from './math';

const [GR, GG, GB] = PALETTE.gold;
const [HR, HG, HB] = PALETTE.hot;
const [AR, AG, AB] = PALETTE.amber;

/** Força da perspectiva: quanto a borda livre da folha "afunda" ao abrir. */
const ZK = 0.0055;
const STEP = 2; // px de camada por faixa (porta estreita → faixas finas)

export interface LeafGeom { freeX: number; freeS: number }

/**
 * Folha girando em torno da dobradiça (jamba) com perspectiva: cada coluna da textura é projetada
 * por (ângulo, profundidade) e desenhada como uma faixa. θ em radianos (0 = fechada).
 */
export function drawLeaf(
  ctx: CanvasRenderingContext2D,
  tex: HTMLCanvasElement,
  leaf: LeafTex,
  side: 'L' | 'R',
  theta: number,
): LeafGeom {
  const ts = tex.width / leaf.w;
  const dir = side === 'L' ? 1 : -1;
  const hingeX = side === 'L' ? leaf.x : leaf.x + leaf.w;
  const { x: vx, y: vy } = ANCHORS.door;
  const cos = Math.cos(theta), sin = Math.sin(theta);

  if (theta < 0.002) {
    ctx.drawImage(tex, leaf.x, leaf.y, leaf.w, leaf.h);
    return { freeX: hingeX + dir * leaf.w, freeS: 1 };
  }
  const n = Math.ceil(tex.width / STEP);
  const proj = (u: number) => {
    const s = 1 / (1 + ZK * u * sin);
    return { X: vx + (hingeX + dir * u * cos - vx) * s, s };
  };
  for (let i = 0; i < n; i++) {
    const tx0 = i * STEP;
    const tx1 = Math.min(tex.width, tx0 + STEP);
    const u0 = side === 'L' ? tx0 / ts : (tex.width - tx1) / ts;
    const u1 = side === 'L' ? tx1 / ts : (tex.width - tx0) / ts;
    const a = proj(u0), b = proj(u1);
    const s = (a.s + b.s) / 2;
    const top = vy + (leaf.y - vy) * s;
    ctx.drawImage(tex, tx0, 0, tx1 - tx0, tex.height, Math.min(a.X, b.X) - 0.3, top, Math.abs(b.X - a.X) + 0.6, leaf.h * s);
  }
  const f = proj(leaf.w);
  return { freeX: f.X, freeS: f.s };
}

/** Câmara interior atrás da porta: luz âmbar/dourada, coluna de luz, raios, piso e poeira. */
export function drawInterior(ctx: CanvasRenderingContext2D, t: number, amt: number, pulse: number): void {
  if (amt <= 0.003) return;
  const { x0, y0, x1, y1 } = DOORWAY;
  const cx = ANCHORS.door.x, cy = ANCHORS.door.y + 40;
  const W = x1 - x0, H = y1 - y0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, W, H);
  ctx.clip();

  const bg = ctx.createLinearGradient(0, y0, 0, y1);
  bg.addColorStop(0, rgba(50, 22, 4, amt));
  bg.addColorStop(1, rgba(150, 66, 8, amt));
  ctx.fillStyle = bg;
  ctx.fillRect(x0, y0, W, H);

  ctx.globalCompositeOperation = 'lighter';
  const r = 150 + pulse * 10;
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  g.addColorStop(0, rgba(255, 248, 215, 0.98 * amt));
  g.addColorStop(0.25, rgba(HR, HG, HB, 0.85 * amt));
  g.addColorStop(0.6, rgba(GR, GG, GB, 0.5 * amt));
  g.addColorStop(1, rgba(AR, AG, AB, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x0, y0, W, H);

  // coluna de luz vertical (como na arte)
  const col = ctx.createLinearGradient(cx - 26, 0, cx + 26, 0);
  col.addColorStop(0, rgba(GR, GG, GB, 0));
  col.addColorStop(0.5, rgba(255, 244, 205, (0.55 + 0.1 * pulse) * amt));
  col.addColorStop(1, rgba(GR, GG, GB, 0));
  ctx.fillStyle = col;
  ctx.fillRect(cx - 26, y0, 52, H);

  // raios girando
  const N = 10;
  for (let set = 0; set < 2; set++) {
    const rot = t * 0.14 * (set ? -1 : 1) + set * 0.25;
    const len = 190 - set * 50;
    const half = 0.06 - set * 0.02;
    const rg = ctx.createRadialGradient(cx, cy, 6, cx, cy, len);
    rg.addColorStop(0, rgba(255, 244, 200, (0.3 - set * 0.08) * amt));
    rg.addColorStop(1, rgba(GR, GG, GB, 0));
    ctx.fillStyle = rg;
    for (let i = 0; i < N; i++) {
      const a = rot + (i * TAU) / N;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - half) * len, cy + Math.sin(a - half) * len);
      ctx.lineTo(cx + Math.cos(a + half) * len, cy + Math.sin(a + half) * len);
      ctx.closePath();
      ctx.fill();
    }
  }

  const fl = ctx.createLinearGradient(0, y1 - 70, 0, y1);
  fl.addColorStop(0, rgba(GR, GG, GB, 0));
  fl.addColorStop(1, rgba(255, 224, 140, 0.7 * amt));
  ctx.fillStyle = fl;
  ctx.fillRect(x0, y1 - 70, W, 70);

  // poeira de luz subindo (as partículas douradas da arte)
  for (let i = 0; i < 18; i++) {
    const px = x0 + 8 + ((i * 53.7) % (W - 16)) + Math.sin(t * 0.7 + i) * 5;
    const py = y1 - ((t * (14 + (i % 5) * 6) + i * 37) % H);
    const tw = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7);
    const rr = 0.9 + (i % 4) * 0.45;
    ctx.fillStyle = rgba(HR, HG, HB, 0.8 * amt * tw);
    ctx.beginPath(); ctx.arc(px, py, rr, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(GR, GG, GB, 0.22 * amt * tw);
    ctx.beginPath(); ctx.arc(px, py, rr * 3, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
