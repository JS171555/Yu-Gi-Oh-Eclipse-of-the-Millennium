import { PALETTE } from './config';
import { clamp, rgba } from './math';

type RGB = readonly [number, number, number];

function ramp(t: number): RGB {
  const stops = PALETTE.crystalRamp;
  const x = clamp(t);
  for (let i = 1; i < stops.length; i++) {
    const [p1, c1] = stops[i];
    if (x <= p1) {
      const [p0, c0] = stops[i - 1];
      const f = (x - p0) / (p1 - p0);
      return [c0[0] + (c1[0] - c0[0]) * f, c0[1] + (c1[1] - c0[1]) * f, c0[2] + (c1[2] - c0[2]) * f];
    }
  }
  return stops[stops.length - 1][1];
}

// vetor de luz normalizado (vem de cima/esquerda/frente)
const LX = -0.35, LY = -0.65, LZ = 0.68;
const LL = Math.hypot(LX, LY, LZ);
const lx = LX / LL, ly = LY / LL, lz = LZ / LL;

interface Face {
  z: number;
  a: number; // índice do vértice i
  b: number; // índice do vértice j
  half: 0 | 1; // 0 = pirâmide de cima, 1 = de baixo
  shade: number;
  spec: number;
  back: boolean;
}

const vx = new Float32Array(4);
const vy = new Float32Array(4);
const vz = new Float32Array(4);
const faces: Face[] = Array.from({ length: 8 }, () => ({ z: 0, a: 0, b: 0, half: 0 as 0 | 1, shade: 0, spec: 0, back: false }));

const R = 11; // meia-largura do cristal (unid. de referência)
const TOP = -20;
const BOT = 20;
const EQ = -1;
const TILT = 0.17;

/**
 * Cristal 3D (bipirâmide de base quadrada) projetado em 2D e girando em torno do eixo vertical.
 * Cores seguem a rampa roxa da arte original; faces traseiras ficam translúcidas (efeito de vidro).
 *
 * @param energy 0..1 — intensidade (clareia as facetas e acentua o brilho do núcleo)
 */
export function drawCrystal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  angle: number,
  time: number,
  energy: number,
): void {
  if (scale <= 0.001) return;

  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2;
    vx[i] = R * Math.cos(a);
    vz[i] = Math.sin(a);
    vy[i] = EQ + vz[i] * R * TILT;
  }

  let n = 0;
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) & 3;
    const m = angle + ((i + 0.5) * Math.PI) / 2;
    const zc = (vz[i] + vz[j]) / 2;
    for (let half = 0 as 0 | 1; half < 2; half = (half + 1) as 0 | 1) {
      const nx = Math.cos(m) * 0.78;
      const nz = Math.sin(m) * 0.78;
      const ny = half ? 0.62 : -0.62;
      const dot = nx * lx + ny * ly + nz * lz;
      // meio-vetor para o brilho especular (observador em +z)
      const hx = lx, hy = ly, hz = lz + 1;
      const hl = Math.hypot(hx, hy, hz);
      const sd = (nx * hx + ny * hy + nz * hz) / hl;
      const f = faces[n++];
      f.a = i; f.b = j; f.half = half;
      f.z = zc;
      f.back = nz < 0;
      f.shade = clamp(dot * 0.9 + 0.38);
      f.spec = Math.pow(clamp(sd), 22);
    }
  }
  // ordena de trás para frente (8 itens: inserção)
  for (let i = 1; i < 8; i++) {
    const f = faces[i];
    let j = i - 1;
    while (j >= 0 && faces[j].z > f.z) { faces[j + 1] = faces[j]; j--; }
    faces[j + 1] = f;
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';

  for (let i = 0; i < 8; i++) {
    const f = faces[i];
    const ay = f.half ? BOT : TOP;
    const shimmer = 0.07 * Math.sin(time * 3.1 + i * 1.7);
    const t = clamp(f.shade * (f.back ? 0.62 : 1) + energy * 0.14 + f.spec * 0.55 + shimmer + (f.half ? 0.2 : 0));
    const [r, g, b] = ramp(t);
    ctx.globalAlpha = f.back ? 0.6 : 1;
    ctx.beginPath();
    ctx.moveTo(0, ay);
    ctx.lineTo(vx[f.a], vy[f.a]);
    ctx.lineTo(vx[f.b], vy[f.b]);
    ctx.closePath();
    ctx.fillStyle = rgba(r, g, b, 1);
    ctx.fill();
    ctx.lineWidth = 0.55;
    ctx.strokeStyle = rgba(250, 226, 255, f.back ? 0.35 : 0.8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // núcleo incandescente
  ctx.globalCompositeOperation = 'lighter';
  const core = ctx.createRadialGradient(0, EQ, 0, 0, EQ, 13);
  core.addColorStop(0, rgba(255, 240, 255, 0.55 * energy));
  core.addColorStop(0.5, rgba(200, 120, 255, 0.28 * energy));
  core.addColorStop(1, rgba(150, 70, 235, 0));
  ctx.fillStyle = core;
  ctx.fillRect(-14, -16, 28, 30);
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}
