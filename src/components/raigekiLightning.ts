// Animação do raio do Raigeki (versão leve, em Canvas transparente).
// Raio em zigue-zague que começa acima da tela e atinge as zonas da esquerda para a
// direita, um de cada vez. Cada raio é desenhado em camadas de cor sólida (borda vermelha,
// brilho laranja, corpo amarelo e núcleo branco-creme), afina até o ponto de impacto e tem
// dois ramos ligados ao raio central (um médio e um fino). O impacto é um leque de lâminas.
// Sem sombras, sem canvas extra e sem partículas: só linhas e preenchimentos sólidos.

export const STRIKE_DELAY_MS = 160;
export const STRIKE_INTERVAL_MS = 220;
export const STRIKE_DURATION_MS = 370;
export const DESIGN_TARGET_SPACING = 124.5;

type Context = CanvasRenderingContext2D;
type Point = [number, number];

interface Target { x: number; y: number }
interface Branch { pts: Point[]; w: number }
interface Blade { angle: number; length: number; width: number; bend: number }
interface Burst { x: number; y: number; t0: number; blades: Blade[] }
interface Strike {
  target: Target;
  index: number;
  t0: number;
  hit: boolean;
  pulseAt: number;
  pulse: number;
  main: Point[];
  branches: Branch[];
}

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
  palette: Array<[string, number]>; // [cor, largura relativa], de fora para dentro
  flash: number;
  dim: number;
}

const BURST_MS = 280;
const BLADE_COUNT = 9;
const TIP_POINTS = 8; // pontos do raio usados para afinar a ponta
const SEGMENT_POINTS = 8; // pontos por segmento reto do zigue-zague
const SEGMENT_HEIGHT = 85; // altura aproximada de cada trecho do zigue-zague (maior = raio mais esticado)

export class RaigekiLightning {
  private readonly options: InternalOptions;
  private readonly context: Context;
  private strikes: Strike[] = [];
  private bursts: Burst[] = [];
  private flashAlpha = 0;
  private lastTime = 0;
  private animationFrame = 0;
  private running = false;

  constructor(canvas: HTMLCanvasElement, options: RaigekiOptions) {
    this.options = {
      startY: -300,
      interval: STRIKE_INTERVAL_MS,
      growTime: 45,
      duration: STRIKE_DURATION_MS,
      palette: [
        // As 4 cores originais, com 2 camadas intermediárias entre cada par para a mistura ficar suave.
        ['#c8321a', 1.55], ['#da501c', 1.45], ['#ed6d1d', 1.35],
        ['#ff8a1f', 1.25], ['#ffa42d', 1.167], ['#ffbe3c', 1.083],
        ['#ffd84a', 1], ['#ffe27b', 0.85], ['#ffecab', 0.7],
        ['#fff7dc', 0.55],
      ],
      flash: 0.45,
      dim: 0.35,
      ...options,
    };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const transformScale = dpr * options.scale;
    canvas.width = Math.round(options.width * transformScale);
    canvas.height = Math.round(options.height * transformScale);
    this.context = canvas.getContext('2d') as Context;
    this.context.setTransform(transformScale, 0, 0, transformScale, 0, 0);
  }

  private random(min: number, max: number) {
    return min + Math.random() * (max - min);
  }

  private lerp(a: Point, b: Point, t: number): Point {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  /** Zigue-zague largo de segmentos retos, com os cantos vivos (pontudos). */
  private zigzag(x0: number, y0: number, x1: number, y1: number, minCount = 6): Point[] {
    const count = Math.max(minCount, Math.round((y1 - y0) / SEGMENT_HEIGHT));
    const vertices: Point[] = [[x0, y0]];
    let sign = Math.random() < 0.5 ? -1 : 1;
    for (let i = 1; i < count; i += 1) {
      vertices.push([x0 + sign * this.random(24, 40), y0 + (y1 - y0) * (i / count) + this.random(-9, 9)]);
      sign = -sign;
    }
    vertices.push([x1, y1]);

    // Cada segmento tem SEGMENT_POINTS pontos; os vértices (cantos) ficam nos múltiplos desse valor.
    const points: Point[] = [vertices[0]];
    for (let i = 0; i < vertices.length - 1; i += 1) {
      for (let k = 1; k <= SEGMENT_POINTS; k += 1) points.push(this.lerp(vertices[i], vertices[i + 1], k / SEGMENT_POINTS));
    }
    return points;
  }

  /** Ramo do tamanho do raio: sai de um ponto do raio central e volta a ele no impacto. */
  private branch(main: Point[], from: number, to: number, direction: number, bulge: number, w: number): Branch {
    const start = main[from];
    const end = main[to];
    const path = this.zigzag(start[0], start[1], end[0], end[1], 4);
    const last = path.length - 1;
    const pts = path.map((point, i): Point => [
      Math.max(10, Math.min(this.options.width - 10, point[0] + direction * bulge * Math.sin(Math.PI * i / last))),
      point[1],
    ]);
    pts[0] = [start[0], start[1]];
    pts[last] = [end[0], end[1]];
    return { pts, w };
  }

  private build(strike: Strike) {
    const { x, y } = strike.target;
    const main = this.zigzag(x, this.options.startY, x, y);
    const last = main.length - 1;
    const from = Math.max(0, main.findIndex((point) => point[1] >= 30));
    const side = Math.random() < 0.5 ? -1 : 1;
    strike.main = main;
    strike.branches = [
      this.branch(main, from, last, side, this.random(34, 52), 1.1),
      this.branch(main, from, last, -side, this.random(30, 46), 0.55),
    ];
  }

  private partial(points: Point[], end: number): Point[] {
    const whole = Math.floor(end);
    const out = points.slice(0, whole + 1);
    if (whole < points.length - 1) out.push(this.lerp(points[whole], points[whole + 1], end - whole));
    return out;
  }

  /**
   * Desenha o traço em pedaços. Os cortes ficam fora dos cantos (múltiplos de SEGMENT_POINTS),
   * para cada canto ser desenhado dentro de um único traço, com junção em ponta.
   * Com `pointed`, os últimos pontos afinam até uma ponta aguda.
   */
  private taper(points: Point[], total: number, w0: number, w1: number, pointed = false) {
    const c = this.context;
    const last = points.length - 1;
    let i = 0;
    while (i < last) {
      const inTip = pointed && last - i <= TIP_POINTS + 4;
      // Fora da ponta os cortes são 2, 6, 10...; dentro dela, a cada ponto. Um corte nunca cai num canto.
      let next = Math.min(last, i === 0 ? 2 : inTip ? i + 1 : i + 4);
      if (next % SEGMENT_POINTS === 0 && next < last) next += 1;
      const tip = pointed ? Math.min(1, (last - i) / TIP_POINTS) : 1;
      c.lineWidth = Math.max(0.5, (w0 + (w1 - w0) * (i / total)) * tip);
      c.beginPath();
      c.moveTo(points[i][0], points[i][1]);
      for (let j = i + 1; j <= next; j += 1) c.lineTo(points[j][0], points[j][1]);
      c.stroke();
      i = next;
    }
  }

  private drawBolt(strike: Strike, progress: number, alpha: number) {
    if (alpha <= 0.02) return;
    const c = this.context;
    const total = strike.main.length - 1;
    const scale = 0.35 + 0.65 * Math.min(1, alpha); // o raio afina até sumir
    c.lineCap = 'round';
    c.lineJoin = 'miter'; // cantos pontudos (a ponta redonda só cobre as emendas, fora dos cantos)
    c.miterLimit = 10;
    const main = this.partial(strike.main, progress * total);
    // Camadas de cor, de fora para dentro. Tudo afina até a ponta no ponto de impacto.
    for (const [color, k] of this.options.palette) {
      c.strokeStyle = color;
      this.taper(main, total, 46 * scale * k, 5 * scale * k, true);
      // Os ramos só aparecem quando o raio chega ao alvo: nunca ficam com ponta solta.
      if (progress >= 1) {
        for (const branch of strike.branches) {
          this.taper(branch.pts, branch.pts.length - 1, 13 * branch.w * scale * k, 1.6 * scale * k);
        }
      }
    }
  }

  private impact(strike: Strike, now: number) {
    const blades: Blade[] = [];
    for (let i = 0; i < BLADE_COUNT; i += 1) {
      blades.push({
        angle: -Math.PI * (0.08 + (0.84 * (i + this.random(0.15, 0.85))) / BLADE_COUNT),
        length: this.random(95, 200),
        width: this.random(16, 27),
        bend: this.random(-0.3, 0.3),
      });
    }
    this.bursts.push({ x: strike.target.x, y: strike.target.y, t0: now, blades });
    this.flashAlpha = Math.max(this.flashAlpha, this.options.flash);
    this.options.onStrike?.(strike.index);
  }

  /** Leque de lâminas curvas: nascem rápido e recolhem. */
  private drawBurst(burst: Burst, k: number) {
    const c = this.context;
    c.globalAlpha = 1 - k;
    c.fillStyle = '#ffd84a';
    c.strokeStyle = '#d4401c';
    c.lineWidth = 2.5;
    c.lineJoin = 'round';
    const grow = 1 - Math.pow(1 - Math.min(1, k * 2.4), 3);
    const shrink = 1 - k * k;
    for (const blade of burst.blades) {
      const dx = Math.cos(blade.angle);
      const dy = Math.sin(blade.angle);
      const nx = -dy;
      const ny = dx;
      const length = blade.length * grow;
      const width = blade.width * shrink;
      const tipX = burst.x + dx * length + nx * blade.bend * length;
      const tipY = burst.y + dy * length + ny * blade.bend * length;
      const midX = burst.x + dx * length * 0.5 + nx * blade.bend * length * 0.5;
      const midY = burst.y + dy * length * 0.5 + ny * blade.bend * length * 0.5;
      c.beginPath();
      c.moveTo(burst.x + (nx * width) / 2, burst.y + (ny * width) / 2);
      c.quadraticCurveTo(midX + nx * width * 0.35, midY + ny * width * 0.35, tipX, tipY);
      c.quadraticCurveTo(midX - nx * width * 0.35, midY - ny * width * 0.35, burst.x - (nx * width) / 2, burst.y - (ny * width) / 2);
      c.fill();
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  play() {
    this.stop();
    const { targets, interval } = this.options;
    const now = performance.now();
    this.strikes = targets.map((target, index) => ({
      target,
      index,
      t0: now + STRIKE_DELAY_MS + index * interval,
      hit: false,
      pulseAt: 0,
      pulse: 1,
      main: [],
      branches: [],
    }));
    this.strikes.forEach((strike) => this.build(strike)); // geometria pronta antes de animar
    if (!this.strikes.length) return;
    this.running = true;
    this.lastTime = now;
    this.animationFrame = requestAnimationFrame(this.frame);
  }

  stop() {
    cancelAnimationFrame(this.animationFrame);
    this.running = false;
    this.strikes = [];
    this.bursts = [];
    this.flashAlpha = 0;
    this.context.clearRect(0, 0, this.options.width, this.options.height);
  }

  private frame = (now: number) => {
    if (!this.running) return;
    const c = this.context;
    const { width, height, duration, growTime, dim } = this.options;
    const dt = Math.max(0, Math.min(0.05, (now - this.lastTime) / 1000));
    this.lastTime = now;
    c.clearRect(0, 0, width, height);

    const first = this.strikes[0].t0;
    const end = this.strikes[this.strikes.length - 1].t0 + duration;
    const dimAlpha = dim
      * Math.min(1, Math.max(0, (now - first + 200) / 200))
      * Math.min(1, Math.max(0, (end + 300 - now) / 300));
    if (dimAlpha > 0) {
      c.fillStyle = `rgba(4,8,38,${dimAlpha})`;
      c.fillRect(0, 0, width, height);
    }

    for (const strike of this.strikes) {
      const t = now - strike.t0;
      if (t < 0 || t > duration) continue;
      const progress = Math.min(1, t / growTime);
      if (!strike.hit && progress >= 1) {
        strike.hit = true;
        this.impact(strike, now);
      }
      if (now - strike.pulseAt > 55) {
        strike.pulseAt = now;
        strike.pulse = t < 215 && Math.random() < 0.35 ? this.random(0.4, 0.7) : 1;
      }
      const fade = t < 195 ? 1 : 1 - (t - 195) / (duration - 195);
      this.drawBolt(strike, progress, fade * (t < 215 ? strike.pulse : 1));
    }

    c.globalCompositeOperation = 'lighter';
    this.bursts = this.bursts.filter((burst) => now - burst.t0 < BURST_MS);
    for (const burst of this.bursts) this.drawBurst(burst, (now - burst.t0) / BURST_MS);
    if (this.flashAlpha > 0) {
      c.fillStyle = `rgba(255,250,215,${this.flashAlpha})`;
      c.fillRect(0, 0, width, height);
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 3.6);
    }
    c.globalCompositeOperation = 'source-over';

    if (now > end + 300 && !this.bursts.length && this.flashAlpha <= 0) {
      this.stop();
      return;
    }
    this.animationFrame = requestAnimationFrame(this.frame);
  };
}
