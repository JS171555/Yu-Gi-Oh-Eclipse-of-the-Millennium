import { ANCHORS, DOORWAY, PAD, REF_H, REF_W, TIMING, TORCHES } from './config';
import { drawInterior, drawLeaf } from './door';
import {
  drawBloom, drawEdgeLight, drawEmblem, drawSeam, drawSparkles, drawSpillShape, sweepStops,
} from './effects';
import { drawFlame, drawFlameGlow } from './fire';
import { LeafTex, TempleLayers, makeCanvas } from './layers';
import { TAU, clamp, mulberry32, rgba, smoothstep } from './math';
import { ParticleSystem } from './particles';

export interface RendererOptions {
  /** Acessibilidade: sem partículas/raios/varredura; transições curtas. */
  reducedMotion?: boolean;
  /** 0..1 — escala o custo dos efeitos. */
  quality?: number;
}

export const VIEW_W = REF_W + PAD * 2;
export const VIEW_H = REF_H + PAD * 2;

const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

interface Scratch { c: HTMLCanvasElement; x: CanvasRenderingContext2D }
const scratch = (w: number, h: number): Scratch => {
  const c = makeCanvas(w, h);
  return { c, x: c.getContext('2d')! };
};

/**
 * Núcleo de renderização (sem DOM, sem rAF): `update(dt)` + `draw(ctx, pxPorUnidade)`.
 * Canvas esperado: VIEW_W × VIEW_H unidades (arte + margem de luz).
 */
export class TempleRenderer {
  reducedMotion: boolean;
  quality: number;

  private power = 0;
  private target = 0;
  private dir = 0;
  private clock = 0;
  private readonly particles = new ParticleSystem(150, mulberry32(0x7e3b1e));
  private readonly leafSL: Scratch;
  private readonly leafSR: Scratch;
  private readonly wash: Scratch;
  private readonly sheen: Scratch;
  private readonly spill: Scratch;
  private readonly rimA: Scratch;
  private readonly rimB: Scratch;
  private readonly torchAmt = [0, 0];

  constructor(private readonly L: TempleLayers, opts: RendererOptions = {}) {
    this.reducedMotion = !!opts.reducedMotion;
    this.quality = opts.quality ?? 1;
    this.leafSL = scratch(L.leafL.off.width, L.leafL.off.height);
    this.leafSR = scratch(L.leafR.off.width, L.leafR.off.height);
    this.wash = scratch(L.w, L.h);
    this.sheen = scratch(L.w, L.h);
    this.spill = scratch(L.w, L.h);
    this.rimA = scratch(L.rim.width, L.rim.height);
    this.rimB = scratch(L.rim.width, L.rim.height);
  }

  get progress(): number { return this.power; }
  get active(): boolean { return this.target > 0; }
  get idle(): boolean { return this.target === 0 && this.power === 0; }

  setActive(on: boolean): void { this.target = on ? 1 : 0; this.dir = on ? 1 : -1; }

  snap(on: boolean): void {
    this.target = on ? 1 : 0;
    this.power = this.target;
    this.dir = 0;
    if (!on) this.particles.clear();
    else this.clock = 3;
  }

  private torch(i: number, p: number): number {
    const s = TORCHES[i].start;
    return smoothstep(s, s + 0.26, p);
  }

  update(dt: number): void {
    const ms = this.reducedMotion ? 700 : this.target ? TIMING.activateMs : TIMING.deactivateMs;
    const step = dt / (ms / 1000);
    if (this.power < this.target) this.power = Math.min(1, this.power + step);
    else if (this.power > this.target) this.power = Math.max(0, this.power - step);
    if (this.power > 0 || this.target > 0) this.clock += dt;
    const light = smoothstep(0.48, 0.85, this.power);
    this.torchAmt[0] = this.torch(0, this.power);
    this.torchAmt[1] = this.torch(1, this.power);
    this.particles.update(dt, light, this.torchAmt, this.quality, !this.reducedMotion && this.target > 0);
  }

  draw(ctx: CanvasRenderingContext2D, px: number): void {
    const L = this.L;
    const p = this.power;
    const t = this.clock;
    const rm = this.reducedMotion;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, VIEW_W * px, VIEW_H * px);
    ctx.setTransform(px, 0, 0, px, PAD * px, PAD * px);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // ---- envelopes da sequência ----
    const lit = smoothstep(0.04, 0.45, p);
    const rimFront = smoothstep(0.1, 0.6, p);
    const rimAmt = smoothstep(0.05, 0.25, p);
    const emblem = smoothstep(0.25, 0.5, p);
    const seam = smoothstep(0.34, 0.5, p);
    const openT = easeInOutCubic(smoothstep(0.5, 0.92, p));
    const light = smoothstep(0.48, 0.85, p);
    const theta = (openT * TIMING.openDeg * Math.PI) / 180;
    const pulse = 0.5 + 0.5 * Math.sin((t * TAU) / TIMING.pulse);
    const flash = this.dir > 0 && p > 0.46 && p < 0.62 ? Math.pow(Math.sin(Math.PI * clamp((p - 0.46) / 0.16)), 2) : 0;
    const lh = L.h / L.k;

    // ---- 1) fachada: apagada → acesa ----
    ctx.drawImage(L.frameOff, 0, 0, REF_W, lh);
    if (lit > 0.003) {
      ctx.globalAlpha = lit;
      ctx.drawImage(L.frameLit, 0, 0, REF_W, lh);
      ctx.globalAlpha = 1;
    }

    // ---- 2) câmara interior + 3) folhas ----
    drawInterior(ctx, t, light, pulse);
    const gl = this.leaf(ctx, L.leafL, this.leafSL, 'L', theta, lit);
    const gr = this.leaf(ctx, L.leafR, this.leafSR, 'R', theta, lit);
    const edge = smoothstep(0.02, 0.2, openT) * (0.8 + 0.2 * pulse);
    drawEdgeLight(ctx, gl.freeX, gl.freeS, edge);
    drawEdgeLight(ctx, gr.freeX, gr.freeS, edge);

    if (p <= 0) return;

    // ---- 4) luz sobre as pedras (porta + tochas com flicker) ----
    this.drawWash(ctx, light, t, pulse);

    // ---- 5) contorno mágico + varredura de brilho ----
    this.drawRim(ctx, rimFront, rimAmt, t, pulse);
    if (!rm && this.quality > 0.5) this.drawSheen(ctx, t, smoothstep(0.7, 1, p));

    // ---- 6) emblema, friso, flash ----
    drawEmblem(ctx, t, lit * (0.5 + 0.5 * emblem), pulse);
    drawSeam(ctx, seam * (1 - smoothstep(0.1, 0.5, openT)), flash);

    // ---- 7) luz nos degraus + bloom da fachada ----
    this.drawSpill(ctx, t, light, pulse);
    drawBloom(ctx, light, pulse);

    // ---- 8) chamas ----
    for (let i = 0; i < TORCHES.length; i++) {
      const a = this.torchAmt[i];
      const burst = this.dir > 0 && a > 0 && a < 1 ? Math.pow(Math.sin(Math.PI * a), 2) : 0;
      drawFlameGlow(ctx, TORCHES[i], t, a, burst);
      drawFlame(ctx, TORCHES[i], t, a);
    }

    // ---- 9) brilhos e partículas ----
    drawSparkles(ctx, t, lit);
    if (!rm) this.particles.draw(ctx, 0.95);
  }

  private leaf(ctx: CanvasRenderingContext2D, leaf: LeafTex, s: Scratch, side: 'L' | 'R', theta: number, lit: number) {
    const c = s.x;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.clearRect(0, 0, s.c.width, s.c.height);
    c.drawImage(leaf.off, 0, 0);
    if (lit > 0.003) {
      c.globalAlpha = lit;
      c.drawImage(leaf.lit, 0, 0);
      c.globalAlpha = 1;
    }
    if (theta > 0.002) {
      const w = s.c.width;
      const g = c.createLinearGradient(side === 'L' ? 0 : w, 0, side === 'L' ? w : 0, 0);
      g.addColorStop(0, 'rgba(12,5,0,0)');
      g.addColorStop(1, rgba(12, 5, 0, 0.6 * Math.sin(theta)));
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = g;
      c.fillRect(0, 0, w, s.c.height);
      c.globalCompositeOperation = 'source-over';
    }
    return drawLeaf(ctx, s.c, leaf, side, theta);
  }

  /** Luz âmbar sobre a estrutura: de dentro da porta e das duas chamas (cintilando). */
  private drawWash(ctx: CanvasRenderingContext2D, light: number, t: number, pulse: number): void {
    const ta = this.torchAmt[0] + this.torchAmt[1];
    if (light + ta <= 0.01) return;
    const { k, w, h } = this.L;
    const c = this.wash.x;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, w, h);
    const d = ANCHORS.door;
    let g = c.createRadialGradient(d.x * k, (d.y + 50) * k, 8 * k, d.x * k, (d.y + 50) * k, 330 * k);
    g.addColorStop(0, rgba(255, 210, 120, (0.8 + 0.1 * pulse) * light));
    g.addColorStop(0.5, rgba(255, 150, 40, 0.35 * light));
    g.addColorStop(1, rgba(200, 90, 10, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < TORCHES.length; i++) {
      const T = TORCHES[i];
      const fl = 0.85 + 0.1 * Math.sin(t * 7.1 + T.seed) + 0.05 * Math.sin(t * 13.7 + T.seed * 3);
      g = c.createRadialGradient(T.x * k, (T.y - 60) * k, 6 * k, T.x * k, (T.y - 60) * k, 240 * k);
      g.addColorStop(0, rgba(255, 180, 70, 0.85 * this.torchAmt[i] * fl));
      g.addColorStop(1, rgba(255, 90, 10, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(this.L.mask, 0, 0);
    c.globalCompositeOperation = 'source-over';
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.3;
    ctx.drawImage(this.wash.c, 0, 0, REF_W, h / k);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawSpill(ctx: CanvasRenderingContext2D, t: number, amt: number, pulse: number): void {
    if (amt <= 0.01) return;
    const { k, w, h } = this.L;
    const c = this.spill.x;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, w, h);
    c.setTransform(k, 0, 0, k, 0, 0);
    drawSpillShape(c, t, amt, pulse);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(this.L.mask, 0, 0);
    c.globalCompositeOperation = 'source-over';
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.spill.c, 0, 0, REF_W, h / k);
    // a poça de luz também vaza levemente para fora da estrutura
    ctx.globalAlpha = 0.35;
    ctx.save();
    ctx.translate(ANCHORS.door.x, DOORWAY.y1 + 36);
    ctx.scale(1, 0.14);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 230);
    g.addColorStop(0, rgba(255, 220, 140, 0.7 * amt));
    g.addColorStop(1, rgba(255, 140, 30, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-230, -230, 460, 460);
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawSheen(ctx: CanvasRenderingContext2D, t: number, amt: number): void {
    if (amt <= 0.01) return;
    const { k, w, h } = this.L;
    const ph = (t % TIMING.sheenPeriod) / TIMING.sheenPeriod;
    const cx = (-260 + ph * (REF_W + 520)) * k;
    const c = this.sheen.x;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, w, h);
    const bw = 170 * k;
    const g = c.createLinearGradient(cx - bw, 0, cx + bw, bw * 0.5);
    g.addColorStop(0, 'rgba(255,215,120,0)');
    g.addColorStop(0.5, 'rgba(255,238,175,0.95)');
    g.addColorStop(1, 'rgba(255,215,120,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(this.L.mask, 0, 0);
    c.globalCompositeOperation = 'source-over';
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.28 * amt;
    ctx.drawImage(this.sheen.c, 0, 0, REF_W, h / k);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawRim(ctx: CanvasRenderingContext2D, front: number, amt: number, t: number, pulse: number): void {
    if (amt <= 0.01) return;
    const { rim, k, rimMargin } = this.L;
    const rw = rim.width, rh = rim.height;
    const mRef = rimMargin / k;
    const yBottom = (700 + mRef) * k;
    const yTop = (40 + mRef) * k;
    const yFront = yBottom + (yTop - yBottom) * front;
    const soft = 60 * k;

    const reveal = (c: CanvasRenderingContext2D) => {
      c.globalCompositeOperation = 'destination-in';
      const g = c.createLinearGradient(0, yFront - soft, 0, yFront + soft);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      c.fillStyle = g;
      c.fillRect(0, 0, rw, rh);
      c.globalCompositeOperation = 'source-over';
    };

    const a = this.rimA.x;
    a.globalCompositeOperation = 'source-over';
    a.clearRect(0, 0, rw, rh);
    a.drawImage(rim, 0, 0);
    a.globalCompositeOperation = 'source-in';
    a.fillStyle = rgba(255, 190, 70, 0.5 + 0.2 * pulse);
    a.fillRect(0, 0, rw, rh);
    reveal(a);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = amt;
    ctx.drawImage(this.rimA.c, -mRef, -mRef, rw / k, rh / k);

    const b = this.rimB.x;
    if (this.quality > 0.5 && typeof b.createConicGradient === 'function' && !this.reducedMotion) {
      b.globalCompositeOperation = 'source-over';
      b.clearRect(0, 0, rw, rh);
      b.drawImage(rim, 0, 0);
      b.globalCompositeOperation = 'source-in';
      const gr = b.createConicGradient(t * 1.1, (ANCHORS.door.x + mRef) * k, (340 + mRef) * k);
      sweepStops(gr);
      b.fillStyle = gr;
      b.fillRect(0, 0, rw, rh);
      reveal(b);
      ctx.globalAlpha = amt * 0.85;
      ctx.drawImage(this.rimB.c, -mRef, -mRef, rw / k, rh / k);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
