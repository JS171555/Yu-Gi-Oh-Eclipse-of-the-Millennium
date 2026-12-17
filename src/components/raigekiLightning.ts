// Adaptação directa da animação "Raigeki – Raio realista" fornecida em Raigekinovo.html.
// Mantém o renderer Canvas transparente, cinco impactos sequenciais e a mesma
// construção de zigue-zague, ramificações, núcleo, clarão, faíscas e tremor.

export const STRIKE_DELAY_MS = 300;
export const STRIKE_INTERVAL_MS = 380;
export const STRIKE_DURATION_MS = 560;
export const DESIGN_TARGET_SPACING = 124.5;

type Context = CanvasRenderingContext2D;
type Point = [number, number];

interface Target { x: number; y: number }
interface Branch { pts: Point[]; w: number; from: number }
interface Strike {
  t: Target;
  i: number;
  t0: number;
  hit: boolean;
  gen: number;
  pulse: number;
  base?: Point[];
  main?: Point[];
  branches: Branch[];
}
interface Particle { x: number; y: number; vx: number; vy: number; t0: number; life: number }
interface Ring { x: number; y: number; t0: number }
interface Glow extends Ring { rot: number }

export interface RaigekiOptions {
  width: number;
  height: number;
  scale: number;
  targets: Target[];
  onStrike?: (index: number) => void;
}

interface InternalOptions extends RaigekiOptions {
  startY: number;
  interval: number;
  growTime: number;
  duration: number;
  flash: number;
  dim: number;
}

export class RaigekiLightning {
  private readonly options: InternalOptions;
  private readonly blurScale: number;
  private readonly context: Context;
  private readonly offscreen: HTMLCanvasElement;
  private readonly offscreenContext: Context;
  private strikes: Strike[] = [];
  private particles: Particle[] = [];
  private rings: Ring[] = [];
  private glows: Glow[] = [];
  private flashAlpha = 0;
  private lastTime = 0;
  private animationFrame = 0;

  constructor(canvas: HTMLCanvasElement, options: RaigekiOptions) {
    this.options = {
      startY: -300,
      interval: STRIKE_INTERVAL_MS,
      growTime: 80,
      duration: STRIKE_DURATION_MS,
      flash: 0.75,
      dim: 0.35,
      ...options,
    };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const transformScale = dpr * options.scale;
    this.blurScale = transformScale;

    canvas.width = Math.round(options.width * transformScale);
    canvas.height = Math.round(options.height * transformScale);
    this.context = canvas.getContext('2d') as Context;
    this.context.setTransform(transformScale, 0, 0, transformScale, 0, 0);

    this.offscreen = document.createElement('canvas');
    this.offscreen.width = canvas.width;
    this.offscreen.height = canvas.height;
    this.offscreenContext = this.offscreen.getContext('2d') as Context;
    this.offscreenContext.setTransform(transformScale, 0, 0, transformScale, 0, 0);
  }

  private randomBetween(min: number, max: number) {
    return min + Math.random() * (max - min);
  }

  private reset() {
    this.strikes = [];
    this.particles = [];
    this.rings = [];
    this.glows = [];
    this.flashAlpha = 0;
  }

  stop() {
    cancelAnimationFrame(this.animationFrame);
    this.reset();
    this.context.clearRect(0, 0, this.options.width, this.options.height);
  }

  private interpolate(a: Point, b: Point, amount: number): Point {
    return [a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount];
  }

  /** Zigue-zague arredondado exactamente como o renderer do HTML fornecido. */
  private zigzag(x0: number, y0: number, x1: number, y1: number): Point[] {
    const count = Math.max(6, Math.round((y1 - y0) / 70));
    const vertices: Point[] = [[x0, y0]];
    let sign = Math.random() < 0.5 ? -1 : 1;

    for (let index = 1; index < count; index += 1) {
      vertices.push([
        x0 + sign * this.randomBetween(24, 40),
        y0 + (y1 - y0) * (index / count) + this.randomBetween(-9, 9),
      ]);
      sign = -sign;
    }
    vertices.push([x1, y1]);

    const points: Point[] = [vertices[0]];
    const segment = (a: Point, b: Point) => {
      for (let index = 1; index <= 14; index += 1) points.push(this.interpolate(a, b, index / 14));
    };
    const toward = (a: Point, b: Point) => this.interpolate(
      a,
      b,
      Math.min(0.45, 16 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)),
    );

    let start = vertices[0];
    for (let index = 1; index < vertices.length - 1; index += 1) {
      const before = toward(vertices[index], vertices[index - 1]);
      const after = toward(vertices[index], vertices[index + 1]);
      segment(start, before);
      for (let step = 1; step <= 10; step += 1) {
        const t = step / 10;
        const inverse = 1 - t;
        points.push([
          inverse * inverse * before[0] + 2 * inverse * t * vertices[index][0] + t * t * after[0],
          inverse * inverse * before[1] + 2 * inverse * t * vertices[index][1] + t * t * after[1],
        ]);
      }
      start = after;
    }
    segment(start, vertices[vertices.length - 1]);
    return points;
  }

  private branch(points: Point[], from: number, to: number, direction: number, bulge: number, width: number): Branch {
    const start = points[from];
    const end = points[to];
    const branchPath = this.zigzag(start[0], start[1], end[0], end[1]);
    const last = branchPath.length - 1;
    const bounded = branchPath.map((point, index): Point => [
      Math.max(10, Math.min(this.options.width - 10, point[0] + direction * bulge * Math.sin(Math.PI * index / last))),
      point[1],
    ]);
    bounded[0] = [start[0], start[1]];
    bounded[last] = [end[0], end[1]];
    return { pts: bounded, w: width, from: to };
  }

  private buildStrike(strike: Strike) {
    const { x, y } = strike.t;
    if (!strike.base) strike.base = this.zigzag(x, this.options.startY, x, y);
    const last = strike.base.length - 1;
    strike.main = strike.base;
    strike.branches = [];
    const first = Math.max(0, strike.main.findIndex((point) => point[1] >= 30));
    const side = Math.random() < 0.5 ? -1 : 1;
    strike.branches.push(this.branch(strike.main, first, last, side, this.randomBetween(34, 52), 1.1));
    strike.branches.push(this.branch(strike.main, first, last, -side, this.randomBetween(30, 46), 0.55));
  }

  private partialPath(points: Point[], end: number): Point[] {
    const whole = Math.floor(end);
    const result = points.slice(0, whole + 1);
    if (whole < points.length - 1) {
      const a = points[whole];
      const b = points[whole + 1];
      const remainder = end - whole;
      result.push([a[0] + (b[0] - a[0]) * remainder, a[1] + (b[1] - a[1]) * remainder]);
    }
    return result;
  }

  private strokePath(context: Context, points: Point[]) {
    context.beginPath();
    points.forEach((point, index) => index === 0 ? context.moveTo(point[0], point[1]) : context.lineTo(point[0], point[1]));
    context.stroke();
  }

  private taperedStroke(context: Context, points: Point[], length: number, startWidth: number, endWidth: number, color: string) {
    context.strokeStyle = color;
    for (let index = 0; index < points.length - 1; index += 4) {
      context.lineWidth = startWidth + (endWidth - startWidth) * (index / length);
      context.beginPath();
      context.moveTo(points[index][0], points[index][1]);
      for (let next = index + 1; next <= Math.min(index + 4, points.length - 1); next += 1) {
        context.lineTo(points[next][0], points[next][1]);
      }
      context.stroke();
    }
  }

  private drawBranch(context: Context, branch: Branch, end: number, layer: number) {
    if (end < branch.from) return;
    const width = 7 * branch.w;
    if (layer === 0) {
      context.shadowBlur = 14 * this.blurScale;
      context.strokeStyle = 'rgba(205,40,15,.55)';
      context.lineWidth = width * 1.8;
      this.strokePath(context, branch.pts);
      context.shadowBlur = 0;
    } else if (layer === 1) {
      context.strokeStyle = '#ffb52e';
      context.lineWidth = width;
      this.strokePath(context, branch.pts);
    } else {
      context.strokeStyle = '#fff4d2';
      context.lineWidth = Math.max(1.2, width * 0.42);
      this.strokePath(context, branch.pts);
    }
  }

  private drawBolt(strike: Strike, progress: number, alpha: number) {
    const context = this.offscreenContext;
    const { width, height } = this.options;
    context.clearRect(0, 0, width, height);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.shadowColor = '#ff5a00';

    const points = strike.main as Point[];
    const length = points.length - 1;
    const visible = this.partialPath(points, progress * length);

    context.shadowBlur = 40 * this.blurScale;
    context.strokeStyle = 'rgba(205,35,20,.75)';
    context.lineWidth = 28;
    this.strokePath(context, visible);
    context.shadowBlur = 0;
    strike.branches.forEach((branch) => this.drawBranch(context, branch, progress * length, 0));

    context.shadowColor = '#ff8a00';
    context.shadowBlur = 18 * this.blurScale;
    context.strokeStyle = 'rgba(255,140,25,.95)';
    context.lineWidth = 19;
    this.strokePath(context, visible);
    context.shadowBlur = 0;
    this.taperedStroke(context, visible, length, 18, 8.5, '#ffd23f');
    strike.branches.forEach((branch) => this.drawBranch(context, branch, progress * length, 1));
    this.taperedStroke(context, visible, length, 11, 4.5, '#fff6dc');
    strike.branches.forEach((branch) => this.drawBranch(context, branch, progress * length, 2));

    this.context.globalCompositeOperation = 'lighter';
    this.context.globalAlpha = alpha;
    this.context.drawImage(this.offscreen, 0, 0, width, height);
    this.context.globalAlpha = 1;
  }

  private impact(strike: Strike, now: number) {
    const { x, y } = strike.t;
    this.glows.push({ x, y, t0: now, rot: Math.random() * 6 });
    this.rings.push({ x, y, t0: now });
    for (let index = 0; index < 44; index += 1) {
      const angle = -Math.PI * this.randomBetween(0.02, 0.98);
      const velocity = this.randomBetween(200, 520);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        t0: now,
        life: this.randomBetween(300, 650),
      });
    }
    this.flashAlpha = Math.max(this.flashAlpha, this.options.flash);
    this.options.onStrike?.(strike.i);
  }

  play() {
    this.reset();
    const now = performance.now();
    this.strikes = this.options.targets.map((target, index) => ({
      t: target,
      i: index,
      t0: now + STRIKE_DELAY_MS + index * this.options.interval,
      hit: false,
      gen: 0,
      pulse: 1,
      branches: [],
    }));
    this.lastTime = now;
    this.animationFrame = requestAnimationFrame((time) => this.frame(time));
  }

  private frame(now: number) {
    const context = this.context;
    const { width, height } = this.options;
    const delta = Math.max(0, Math.min(0.05, (now - this.lastTime) / 1000));
    this.lastTime = now;
    context.clearRect(0, 0, width, height);

    const first = this.strikes[0].t0;
    const end = this.strikes[this.strikes.length - 1].t0 + this.options.duration;
    const dimAlpha = this.options.dim
      * Math.min(1, Math.max(0, (now - first + 200) / 200))
      * Math.min(1, Math.max(0, (end + 300 - now) / 300));
    if (dimAlpha > 0) {
      context.fillStyle = `rgba(4,8,38,${dimAlpha})`;
      context.fillRect(0, 0, width, height);
    }

    for (const strike of this.strikes) {
      const elapsed = now - strike.t0;
      if (elapsed < 0 || elapsed > this.options.duration) continue;
      const progress = Math.min(1, elapsed / this.options.growTime);
      if (!strike.main) {
        this.buildStrike(strike);
        strike.gen = now;
      } else if (progress >= 1 && now - strike.gen > 55) {
        this.buildStrike(strike);
        strike.gen = now;
        strike.pulse = elapsed < 320 && Math.random() < 0.35 ? this.randomBetween(0.35, 0.6) : 1;
      }
      if (!strike.hit && progress >= 1) {
        strike.hit = true;
        this.impact(strike, now);
      }

      const fade = Math.max(0, 1 - elapsed / this.options.duration);
      const alpha = (elapsed < 300 ? 1 : 1 - (elapsed - 300) / (this.options.duration - 300))
        * (elapsed < 320 ? strike.pulse : 1);
      context.globalCompositeOperation = 'lighter';
      const originColumn = context.createLinearGradient(
        strike.t.x - 170,
        0,
        strike.t.x + 170,
        0,
      );
      const columnAlpha = 0.26 * fade * progress;
      originColumn.addColorStop(0, 'rgba(40,80,255,0)');
      originColumn.addColorStop(0.38, `rgba(70,110,255,${columnAlpha * 0.8})`);
      originColumn.addColorStop(0.5, `rgba(255,170,70,${columnAlpha})`);
      originColumn.addColorStop(0.62, `rgba(70,110,255,${columnAlpha * 0.8})`);
      originColumn.addColorStop(1, 'rgba(40,80,255,0)');
      const originGlow = context.createRadialGradient(
        strike.t.x,
        this.options.startY,
        0,
        strike.t.x,
        this.options.startY,
        110,
      );
      originGlow.addColorStop(0, 'rgba(255,245,220,.9)');
      originGlow.addColorStop(1, 'rgba(255,110,20,0)');
      context.fillStyle = originGlow;
      context.globalAlpha = fade;
      context.beginPath();
      context.arc(strike.t.x, this.options.startY, 110, 0, 7);
      context.fill();
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      this.drawBolt(strike, progress, Math.max(0, alpha));
    }

    context.globalCompositeOperation = 'lighter';
    this.glows = this.glows.filter((glow) => now - glow.t0 < 520);
    for (const glow of this.glows) {
      const progress = (now - glow.t0) / 520;
      const radius = 80 + 190 * progress;
      const alpha = Math.pow(1 - progress, 0.7);
      const gradient = context.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, radius);
      gradient.addColorStop(0, `rgba(255,255,245,${alpha})`);
      gradient.addColorStop(0.3, `rgba(255,215,100,${alpha * 0.85})`);
      gradient.addColorStop(0.6, `rgba(255,110,20,${alpha * 0.5})`);
      gradient.addColorStop(1, 'rgba(220,40,0,0)');
      context.fillStyle = gradient;
      context.beginPath();
      context.arc(glow.x, glow.y, radius, 0, 7);
      context.fill();
      context.fill();
    }

    this.rings = this.rings.filter((ring) => now - ring.t0 < 480);
    for (const ring of this.rings) {
      const progress = (now - ring.t0) / 480;
      const radius = 14 + 160 * progress;
      context.strokeStyle = `rgba(255,150,40,${1 - progress})`;
      context.lineWidth = 2 + 6 * (1 - progress);
      context.beginPath();
      context.ellipse(ring.x, ring.y + 14, radius, radius * 0.32, 0, 0, 7);
      context.stroke();
    }

    this.particles = this.particles.filter((particle) => now - particle.t0 < particle.life);
    context.lineCap = 'round';
    for (const particle of this.particles) {
      const progress = (now - particle.t0) / particle.life;
      particle.vy += 950 * delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      context.strokeStyle = `rgba(255,190,70,${1 - progress})`;
      context.lineWidth = 2.6 * (1 - progress) + 0.6;
      context.beginPath();
      context.moveTo(particle.x, particle.y);
      context.lineTo(particle.x - particle.vx * 0.035, particle.y - particle.vy * 0.035);
      context.stroke();
    }

    if (this.flashAlpha > 0) {
      context.fillStyle = `rgba(255,250,205,${this.flashAlpha})`;
      context.fillRect(0, 0, width, height);
      this.flashAlpha = Math.max(0, this.flashAlpha - delta * 2.4);
    }
    context.globalCompositeOperation = 'source-over';

    if (
      now > end + 300
      && this.particles.length === 0
      && this.glows.length === 0
      && this.rings.length === 0
      && this.flashAlpha <= 0
    ) {
      this.context.clearRect(0, 0, width, height);
      return;
    }
    this.animationFrame = requestAnimationFrame((time) => this.frame(time));
  }
}
