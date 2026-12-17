// Raio do Raigeki desenhado em canvas (traçado fractal, clarão, faíscas e anéis de impacto).

export const STRIKE_DELAY_MS = 300;
export const STRIKE_INTERVAL_MS = 380;
export const STRIKE_DURATION_MS = 560;
/** Distância entre alvos no desenho original; serve de referência para a escala. */
export const DESIGN_TARGET_SPACING = 124.5;

type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
interface Branch { pts: Point[]; w: number; from: number; subs: Branch[] }
interface Target { x: number; y: number }
interface Strike { t: Target; i: number; t0: number; hit: boolean; gen: number; pulse: number; base: Point[] | null; main: Point[] | null; br: Branch[] }
interface Particle { x: number; y: number; vx: number; vy: number; t0: number; life: number }
interface Ring { x: number; y: number; t0: number }
interface Glow extends Ring { rot: number }
/** Desenho já pronto de um raio, recortado na área que ele ocupa (em pixels do canvas). */
interface Layer { canvas: HTMLCanvasElement; ctx: Ctx; owner: Strike | null; gen: number; prog: number; x: number; y: number; w: number; h: number }

/** Folga em volta do traçado para caber a espessura e o brilho desfocado. */
const BOLT_MARGIN = 70;

export interface RaigekiOptions {
  width: number;
  height: number;
  scale: number;
  targets: Target[];
  onStrike?: (index: number) => void;
}

type Options = RaigekiOptions & { startY: number; interval: number; growTime: number; duration: number; flash: number; dim: number };

export class RaigekiLightning {
  private o: Options;
  private blur: number;
  private ctx: Ctx;
  private canvas: HTMLCanvasElement;
  // Dois raios no máximo aparecem juntos (intervalo 380 ms, duração 560 ms).
  private layers: Layer[] = [];
  private strikes: Strike[] = [];
  private parts: Particle[] = [];
  private rings: Ring[] = [];
  private glows: Glow[] = [];
  private flashA = 0;
  private last = 0;
  private raf = 0;

  /** `scale` converte as unidades do desenho original em pixels CSS. */
  constructor(canvas: HTMLCanvasElement, o: RaigekiOptions) {
    this.o = { startY: -80, interval: STRIKE_INTERVAL_MS, growTime: 80, duration: STRIKE_DURATION_MS, flash: .5, dim: .35, ...o };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const k = dpr * o.scale;
    // shadowBlur não acompanha a transformação do canvas, por isso é escalado à parte.
    this.blur = k;
    canvas.width = Math.round(o.width * k); canvas.height = Math.round(o.height * k);
    this.ctx = canvas.getContext('2d')!; this.ctx.setTransform(k, 0, 0, k, 0, 0);
    this.canvas = canvas;
  }
  private reset() { this.strikes = []; this.parts = []; this.rings = []; this.glows = []; this.flashA = 0; this.layers = []; }
  stop() { cancelAnimationFrame(this.raf); this.reset(); this.ctx.clearRect(0, 0, this.o.width, this.o.height); }
  private R(a: number, b: number) { return a + Math.random() * (b - a); }

  /* deslocamento do ponto médio: traçado fractal */
  private disp(x0: number, y0: number, x1: number, y1: number, d: number, lvl: number, ratio: number): Point[] {
    let P: Point[] = [[x0, y0], [x1, y1]];
    for (let l = 0; l < lvl; l++) {
      const N: Point[] = [P[0]];
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1];
        N.push([(a[0] + b[0]) / 2 + (Math.random() - .5) * d, (a[1] + b[1]) / 2 + (Math.random() - .5) * d * .2], b);
      }
      P = N; d *= ratio;
    }
    return P;
  }
  /* ramo que sai de um ponto do raio e volta a se unir a outro ponto dele */
  private loop(P: Point[], a: number, b: number): Branch {
    const p = P[a], q = P[b], dir = Math.random() < .5 ? -1 : 1, bulge = this.R(28, 60);
    const pts = this.disp(p[0], p[1], q[0], q[1], (q[1] - p[1]) * .5, 5, .55), m = pts.length - 1;
    pts.forEach((pt, i) => { if (i > 0 && i < m) pt[0] = Math.max(10, Math.min(this.o.width - 10, pt[0] + dir * bulge * Math.sin(Math.PI * i / m))); });
    return { pts, w: .95, from: b, subs: [] };
  }
  private build(s: Strike) {
    const { x, y } = s.t, sy = this.o.startY;
    if (!s.base) s.base = this.disp(x, sy, x, y, 150, 7, .55);
    const L = s.base.length - 1;
    s.main = s.base.map((p, i): Point => (i === 0 || i === L) ? p : [p[0] + this.R(-3, 3), p[1] + this.R(-1.5, 1.5)]);
    s.br = [];
    const k = 3 + Math.floor(this.R(0, 2));
    for (let i = 0; i < k; i++) {
      const a = Math.floor(this.R(.2, .7) * L), b = Math.min(L - 4, a + Math.floor(this.R(12, 30)));
      s.br.push(this.loop(s.main, a, b));
    }
  }
  private sub(P: Point[], end: number) {
    const f = Math.floor(end), out = P.slice(0, f + 1);
    if (f < P.length - 1) {
      const a = P[f], b = P[f + 1], r = end - f;
      out.push([a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r]);
    }
    return out;
  }
  private path(c: Ctx, P: Point[]) { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
  private taper(c: Ctx, P: Point[], n: number, w0: number, w1: number, col: string) {
    c.strokeStyle = col;
    for (let i = 0; i < P.length - 1; i += 4) {
      c.lineWidth = w0 + (w1 - w0) * (i / n);
      c.beginPath(); c.moveTo(P[i][0], P[i][1]);
      for (let j = i + 1; j <= Math.min(i + 4, P.length - 1); j++) c.lineTo(P[j][0], P[j][1]);
      c.stroke();
    }
  }
  private drawFork(c: Ctx, b: Branch, end: number, layer: number) {
    if (end < b.from) return;
    const P = b.pts, wb = 7 * b.w;
    if (layer === 0) { c.shadowBlur = 14 * this.blur; c.strokeStyle = 'rgba(205,40,15,.55)'; c.lineWidth = wb * 1.8; this.path(c, P); c.shadowBlur = 0; }
    else if (layer === 1) { c.strokeStyle = '#ffb52e'; c.lineWidth = wb; this.path(c, P); }
    else { c.strokeStyle = '#fff4d2'; c.lineWidth = Math.max(1.2, wb * .42); this.path(c, P); }

  }
  private layerFor(s: Strike): Layer {
    const i = s.i % 2;
    let l = this.layers[i];
    if (!l) {
      const canvas = document.createElement('canvas');
      l = this.layers[i] = { canvas, ctx: canvas.getContext('2d')!, owner: null, gen: 0, prog: 0, x: 0, y: 0, w: 0, h: 0 };
    }
    return l;
  }
  /* redesenha o raio somente quando o traçado muda */
  private renderBolt(l: Layer, s: Strike, prog: number) {
    l.owner = s; l.gen = s.gen; l.prog = prog;
    const main = s.main!, k = this.blur;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const P of [main, ...s.br.map(b => b.pts)]) for (const [x, y] of P) {
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    l.x = Math.max(0, Math.floor((x0 - BOLT_MARGIN) * k));
    l.y = Math.max(0, Math.floor((y0 - BOLT_MARGIN) * k));
    l.w = Math.max(0, Math.min(this.canvas.width, Math.ceil((x1 + BOLT_MARGIN) * k)) - l.x);
    l.h = Math.max(0, Math.min(this.canvas.height, Math.ceil((y1 + BOLT_MARGIN) * k)) - l.y);
    // o canvas só cresce, para não realocar memória a cada tremida do raio
    if (l.canvas.width < l.w) l.canvas.width = l.w;
    if (l.canvas.height < l.h) l.canvas.height = l.h;
    const c = l.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, l.canvas.width, l.canvas.height);
    c.setTransform(k, 0, 0, k, -l.x, -l.y);
    c.lineCap = 'round'; c.lineJoin = 'round'; c.shadowColor = '#ff5a00';
    const n = main.length - 1, end = prog * n, M = this.sub(main, end);
    // brilho
    c.shadowBlur = 40 * this.blur; c.strokeStyle = 'rgba(205,35,20,.75)'; c.lineWidth = 28; this.path(c, M);
    c.shadowBlur = 0;
    for (const b of s.br) this.drawFork(c, b, end, 0);
    c.shadowColor = '#ff8a00'; c.shadowBlur = 18 * this.blur; c.strokeStyle = 'rgba(255,140,25,.95)'; c.lineWidth = 19; this.path(c, M);
    c.shadowBlur = 0;
    // corpo e núcleo
    this.taper(c, M, n, 18, 8.5, '#ffd23f');
    for (const b of s.br) this.drawFork(c, b, end, 1);
    this.taper(c, M, n, 11, 4.5, '#fff6dc');
    for (const b of s.br) this.drawFork(c, b, end, 2);
  }
  private drawBolt(s: Strike, prog: number, alpha: number) {
    const l = this.layerFor(s);
    if (l.owner !== s || l.gen !== s.gen || l.prog !== prog) this.renderBolt(l, s, prog);
    if (alpha <= 0 || !l.w || !l.h) return;
    const g = this.ctx;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha;
    g.drawImage(l.canvas, 0, 0, l.w, l.h, l.x, l.y, l.w, l.h);
    g.restore();
  }
  private impact(s: Strike, now: number) {
    const { x, y } = s.t;
    this.glows.push({ x, y, t0: now, rot: Math.random() * 6 });
    this.rings.push({ x, y, t0: now });
    for (let i = 0; i < 32; i++) {
      const a = -Math.PI * this.R(.02, .98), v = this.R(200, 520);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: now, life: this.R(300, 650) });
    }
    this.flashA = Math.max(this.flashA, this.o.flash);
    this.o.onStrike?.(s.i);
  }

  play() {
    this.reset();
    const now = performance.now();
    this.strikes = this.o.targets.map((t, i) => ({ t, i, t0: now + STRIKE_DELAY_MS + i * this.o.interval, hit: false, gen: 0, pulse: 1, base: null, main: null, br: [] }));
    this.last = now;
    this.raf = requestAnimationFrame(n => this.frame(n));
  }

  private frame(now: number) {
    const c = this.ctx, o = this.o, W = o.width, H = o.height;
    const dt = Math.max(0, Math.min(.05, (now - this.last) / 1000)); this.last = now;
    c.clearRect(0, 0, W, H);
    const first = this.strikes[0].t0, end = this.strikes[this.strikes.length - 1].t0 + o.duration;

    const dimA = o.dim * Math.min(1, Math.max(0, (now - first + 200) / 200)) * Math.min(1, Math.max(0, (end + 300 - now) / 300));
    if (dimA > 0) { c.fillStyle = `rgba(4,8,38,${dimA})`; c.fillRect(0, 0, W, H); }

    for (const s of this.strikes) {
      const t = now - s.t0;
      if (t < 0 || t > o.duration) continue;
      const prog = Math.min(1, t / o.growTime);
      if (!s.main) { this.build(s); s.gen = now; }
      else if (prog >= 1 && now - s.gen > 55) {
        this.build(s); s.gen = now;
        s.pulse = (t < 320 && Math.random() < .35) ? this.R(.35, .6) : 1;
      }
      if (!s.hit && prog >= 1) { s.hit = true; this.impact(s, now); }
      const fade = Math.max(0, 1 - t / o.duration);
      c.globalCompositeOperation = 'lighter';
      const x = s.t.x;
      // brilho na origem
      const og = c.createRadialGradient(x, o.startY, 0, x, o.startY, 110);
      og.addColorStop(0, 'rgba(255,245,220,.9)'); og.addColorStop(1, 'rgba(255,110,20,0)');
      c.fillStyle = og; c.globalAlpha = fade; c.beginPath(); c.arc(x, o.startY, 110, 0, 7); c.fill();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      const fs = 300, a = (t < fs ? 1 : 1 - (t - fs) / (o.duration - fs)) * (t < 320 ? s.pulse : 1);
      this.drawBolt(s, prog, Math.max(0, a));
    }

    c.globalCompositeOperation = 'lighter';
    this.glows = this.glows.filter(g => now - g.t0 < 420);
    for (const g of this.glows) {
      const k = (now - g.t0) / 420, r = 50 + 130 * k, a = 1 - k;
      const gr = c.createRadialGradient(g.x, g.y, 0, g.x, g.y, r);
      gr.addColorStop(0, `rgba(255,255,245,${a})`); gr.addColorStop(.3, `rgba(255,215,100,${a * .85})`); gr.addColorStop(.6, `rgba(255,110,20,${a * .5})`); gr.addColorStop(1, 'rgba(220,40,0,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(g.x, g.y, r, 0, 7); c.fill();
      c.strokeStyle = `rgba(255,220,120,${a})`; c.lineCap = 'round';
      const L = 150 * (1 - Math.pow(1 - k, 3));
      for (let i = 0; i < 10; i++) {
        const ang = g.rot + i * Math.PI / 5 + (i % 2 ? .12 : 0), l = L * (i % 2 ? .6 : 1);
        c.lineWidth = 5 * a + 1;
        c.beginPath(); c.moveTo(g.x, g.y); c.lineTo(g.x + Math.cos(ang) * l, g.y + Math.sin(ang) * l * .75); c.stroke();
      }
    }
    this.rings = this.rings.filter(r => now - r.t0 < 480);
    for (const r of this.rings) {
      const k = (now - r.t0) / 480, rad = 14 + 120 * k;
      c.strokeStyle = `rgba(255,150,40,${1 - k})`; c.lineWidth = 1 + 5 * (1 - k);
      c.beginPath(); c.ellipse(r.x, r.y + 14, rad, rad * .32, 0, 0, 7); c.stroke();
    }
    this.parts = this.parts.filter(p => now - p.t0 < p.life);
    c.lineCap = 'round';
    for (const p of this.parts) {
      const k = (now - p.t0) / p.life;
      p.vy += 950 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      c.strokeStyle = `rgba(255,190,70,${1 - k})`; c.lineWidth = 2.6 * (1 - k) + .6;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke();
    }
    if (this.flashA > 0) {
      c.fillStyle = `rgba(255,250,205,${this.flashA})`; c.fillRect(0, 0, W, H);
      this.flashA = Math.max(0, this.flashA - dt * 2.4);
    }
    c.globalCompositeOperation = 'source-over';

    if (now > end + 300 && !this.parts.length && !this.glows.length && !this.rings.length && this.flashA <= 0) {
      c.clearRect(0, 0, W, H); return;
    }
    this.raf = requestAnimationFrame(n => this.frame(n));
  }
}

