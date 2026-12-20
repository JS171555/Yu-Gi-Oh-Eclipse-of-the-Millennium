import { drawCrystal } from './crystal';
import { ANCHORS, PAD, REF_H, REF_W, TIMING } from './config';
import {
  drawCrystalBloom, drawDoor, drawDoorBeam, drawDoorInterior, doorFlicker, drawFlash, drawOrbit, drawRays, drawShockwaves, drawSky, sweepStops,
} from './effects';
import { PyramidLayers, makeCanvas } from './layers';
import { TAU, clamp, easeOutBack, mulberry32, rgba, smoothstep } from './math';
import { ParticleSystem } from './particles';

export interface RendererOptions {
  /** Reduz movimento (acessibilidade): sem partículas/raios/ondas, giro lento, transições curtas. */
  reducedMotion?: boolean;
  /** 0..1 — escala o custo dos efeitos. */
  quality?: number;
}

/** Tamanho lógico do canvas (arte + margem de brilho), em unidades de referência. */
export const VIEW_W = REF_W + PAD * 2;
export const VIEW_H = REF_H + PAD * 2;

/**
 * Núcleo de renderização — sem DOM, sem requestAnimationFrame.
 * Recebe `update(dt)` e `draw(ctx, pxPerUnit)`: fácil de testar e de plugar em qualquer loop
 * (inclusive no loop do próprio mapa/engine do jogo).
 */
export class PyramidRenderer {
  reducedMotion: boolean;
  quality: number;

  private power = 0;
  private target = 0;
  private dir = 0;
  private clock = 0;
  private spin = 0;

  private readonly particles = new ParticleSystem(110, mulberry32(0xec11b5e));
  private readonly sRim: CanvasRenderingContext2D;
  private readonly sSweep: CanvasRenderingContext2D;
  private readonly sWash: CanvasRenderingContext2D;
  private readonly sDoor: CanvasRenderingContext2D;
  private readonly sBeam: CanvasRenderingContext2D;
  private readonly cDoor: HTMLCanvasElement;
  private readonly cBeam: HTMLCanvasElement;
  private readonly cRim: HTMLCanvasElement;
  private readonly cSweep: HTMLCanvasElement;
  private readonly cWash: HTMLCanvasElement;

  constructor(private readonly L: PyramidLayers, opts: RendererOptions = {}) {
    this.reducedMotion = !!opts.reducedMotion;
    this.quality = opts.quality ?? 1;
    this.cRim = makeCanvas(L.rim.width, L.rim.height);
    this.cSweep = makeCanvas(L.rim.width, L.rim.height);
    this.cWash = makeCanvas(L.w, L.h);
    this.cDoor = makeCanvas(L.w, L.h);
    this.cBeam = makeCanvas(L.w, L.h);
    this.sDoor = this.cDoor.getContext('2d')!;
    this.sBeam = this.cBeam.getContext('2d')!;
    this.sRim = this.cRim.getContext('2d')!;
    this.sSweep = this.cSweep.getContext('2d')!;
    this.sWash = this.cWash.getContext('2d')!;
  }

  /** 0 = apagada, 1 = totalmente acesa (contínuo durante as transições). */
  get progress(): number { return this.power; }
  get active(): boolean { return this.target > 0; }
  /** true quando não há nada a animar (loop pode parar). */
  get idle(): boolean { return this.target === 0 && this.power === 0; }

  setActive(on: boolean): void {
    this.target = on ? 1 : 0;
    this.dir = on ? 1 : -1;
  }

  /** Salta direto para o estado final (sem transição). */
  snap(on: boolean): void {
    this.target = on ? 1 : 0;
    this.power = this.target;
    this.dir = 0;
    if (!on) this.particles.clear();
  }

  update(dt: number): void {
    const dur = (this.reducedMotion ? 0.4 : (this.target ? TIMING.activateMs : TIMING.deactivateMs) / 1000);
    if (this.power < this.target) this.power = Math.min(1, this.power + dt / dur);
    else if (this.power > this.target) this.power = Math.max(0, this.power - dt / dur);

    if (this.power > 0 || this.target > 0) {
      this.clock += dt;
      const e = smoothstep(0.55, 0.92, this.power);
      const speed = this.reducedMotion ? 0.3 : TIMING.spin * (1 + 5 * (1 - e));
      this.spin += speed * dt * (0.25 + 0.75 * Math.max(e, 0.1));
    }
    const door = smoothstep(0, 0.28, this.power);
    const cry = smoothstep(0.55, 0.92, this.power);
    const emit = !this.reducedMotion && this.target > 0 && this.power > 0.1;
    this.particles.update(dt, door, cry, this.quality, emit);
  }

  /**
   * Desenha um frame. `px` = pixels de canvas por unidade de referência.
   * Espera um ctx com transform identidade; o canvas deve medir VIEW_W×VIEW_H unidades.
   */
  draw(ctx: CanvasRenderingContext2D, px: number): void {
    const L = this.L;
    const p = this.power;
    const t = this.clock;
    const q = this.quality;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, VIEW_W * px, VIEW_H * px);
    ctx.setTransform(px, 0, 0, px, PAD * px, PAD * px);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const lw = REF_W;
    const lh = L.h / L.k;

    // ---- envelopes (sub-fases da ignição) ----
    const door = smoothstep(0, 0.28, p);
    const lit = smoothstep(0.08, 0.7, p);
    const rimFront = smoothstep(0.16, 0.74, p);
    const rimAmt = smoothstep(0.1, 0.3, p);
    const cE = smoothstep(0.55, 0.92, p);
    const cScale = cE > 0 ? Math.max(0, easeOutBack(cE)) : 0;
    const pulse = 0.5 + 0.5 * Math.sin((t * TAU) / TIMING.pulse);
    const rm = this.reducedMotion;
    const flash = this.dir > 0 && p > 0.58 && p < 0.9 ? Math.pow(Math.sin(Math.PI * clamp((p - 0.58) / 0.3)), 2) : 0;

    // ---- 1) base apagada + arte acesa em fade ----
    ctx.drawImage(L.off, 0, 0, lw, lh);
    if (lit > 0.003) {
      ctx.globalAlpha = lit;
      ctx.drawImage(L.lit, 0, 0, lw, lh);
      ctx.globalAlpha = 1;
    }
    if (p <= 0) return;

    // ---- 2) luz roxa varrendo as pedras (do cristal e da porta) ----
    this.drawWash(ctx, lw, lh, door, cE, pulse);

    // ---- 3) contorno mágico ----
    this.drawRim(ctx, rimFront, rimAmt, t, pulse);

    // ---- 4) céu: lua + estrelas ----
    drawSky(ctx, t, lit);

    // ---- 5) entrada ----
    this.drawDoorLight(ctx, lw, lh, t, door);
    drawDoor(ctx, t, door);

    // ---- 6) cristal ----
    const bob = rm ? 0 : Math.sin(t * 1.6) * 1.5;
    const cx = ANCHORS.crystal.x;
    const cy = ANCHORS.crystal.y + bob + (1 - cE) * 10; // sobe do ápice ao surgir
    drawCrystalBloom(ctx, cx, cy, cE, pulse);
    if (!rm) drawRays(ctx, cx, cy, t, cE, Math.round(9 * Math.max(0.5, q)));
    drawCrystal(ctx, cx, cy, cScale, this.spin, t, cE);
    if (!rm) drawShockwaves(ctx, cx, cy, t, TIMING.shockwave, cE);
    drawFlash(ctx, cx, cy, flash);

    // ---- 7) partículas e wisps ----
    if (!rm) {
      drawOrbit(ctx, cx, cy, t, cE, Math.round(6 * q));
      this.particles.draw(ctx, 0.9);
    }
  }

  private drawDoorLight(ctx: CanvasRenderingContext2D, lw: number, lh: number, t: number, amt: number): void {
    if (amt <= 0.01) return;
    const { k, w, h } = this.L;
    const a = amt * doorFlicker(t);

    // interior: recortado pela forma exata da porta
    const c = this.sDoor;
    c.globalCompositeOperation = 'source-over';
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    c.setTransform(k, 0, 0, k, 0, 0);
    drawDoorInterior(c, t, a);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(this.L.door, 0, 0);
    c.globalCompositeOperation = 'source-over';

    // feixe sobre a escada: recortado pela estrutura
    const b = this.sBeam;
    b.globalCompositeOperation = 'source-over';
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.clearRect(0, 0, w, h);
    b.setTransform(k, 0, 0, k, 0, 0);
    drawDoorBeam(b, a);
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'destination-in';
    b.drawImage(this.L.mask, 0, 0);
    b.globalCompositeOperation = 'source-over';

    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.cDoor, 0, 0, lw, lh);
    ctx.drawImage(this.cBeam, 0, 0, lw, lh);
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawWash(ctx: CanvasRenderingContext2D, lw: number, lh: number, door: number, cE: number, pulse: number): void {
    const { k, w, h } = this.L;
    const c = this.sWash;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, w, h);
    const ap = ANCHORS.apex;
    const ca = (0.4 + 0.6 * cE) * (0.8 + 0.2 * pulse);
    let g = c.createRadialGradient(ap.x * k, (ap.y - 6) * k, 2 * k, ap.x * k, (ap.y + 10) * k, 125 * k);
    g.addColorStop(0, rgba(190, 110, 255, 0.9 * ca));
    g.addColorStop(0.35, rgba(150, 70, 235, 0.55 * ca));
    g.addColorStop(1, rgba(90, 30, 170, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const d = ANCHORS.door;
    g = c.createRadialGradient(d.x * k, (d.y + 6) * k, 2 * k, d.x * k, (d.y + 6) * k, 58 * k);
    g.addColorStop(0, rgba(170, 90, 255, 0.55 * door));
    g.addColorStop(1, rgba(120, 50, 200, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(this.L.mask, 0, 0);
    c.globalCompositeOperation = 'source-over';

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.2;
    ctx.drawImage(this.cWash, 0, 0, lw, lh);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawRim(ctx: CanvasRenderingContext2D, front: number, amt: number, t: number, pulse: number): void {
    if (amt <= 0.01) return;
    const { rim, k, rimMargin } = this.L;
    const rw = rim.width;
    const rh = rim.height;
    const mRef = rimMargin / k;

    // altura da "frente" de ignição (de baixo para cima), em px de rim
    const yBottom = (210 + mRef) * k;
    const yTop = (80 + mRef) * k;
    const yFront = yBottom + (yTop - yBottom) * front;
    const soft = 22 * k;

    const reveal = (c: CanvasRenderingContext2D) => {
      c.globalCompositeOperation = 'destination-in';
      const g = c.createLinearGradient(0, yFront - soft, 0, yFront + soft);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      c.fillStyle = g;
      c.fillRect(0, 0, rw, rh);
      c.globalCompositeOperation = 'source-over';
    };

    // base estável (roxo pulsante)
    const a = this.sRim;
    a.globalCompositeOperation = 'source-over';
    a.clearRect(0, 0, rw, rh);
    a.drawImage(rim, 0, 0);
    a.globalCompositeOperation = 'source-in';
    a.fillStyle = rgba(176, 96, 255, 0.45 + 0.2 * pulse);
    a.fillRect(0, 0, rw, rh);
    reveal(a);

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = amt;
    ctx.drawImage(this.cRim, -mRef, -mRef, rw / k, rh / k);

    // faixa de luz correndo pelo contorno (conic gradient; sem suporte → só a base)
    const b = this.sSweep;
    if (this.quality > 0.5 && typeof b.createConicGradient === 'function' && !this.reducedMotion) {
      b.globalCompositeOperation = 'source-over';
      b.clearRect(0, 0, rw, rh);
      b.drawImage(rim, 0, 0);
      b.globalCompositeOperation = 'source-in';
      const c = ANCHORS.center;
      const gr = b.createConicGradient(t * 1.25, (c.x + mRef) * k, (c.y + mRef) * k);
      sweepStops(gr);
      b.fillStyle = gr;
      b.fillRect(0, 0, rw, rh);
      reveal(b);
      ctx.globalAlpha = amt * 0.6;
      ctx.drawImage(this.cSweep, -mRef, -mRef, rw / k, rh / k);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
