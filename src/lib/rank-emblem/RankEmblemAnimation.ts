import { gsap } from 'gsap';

/* ------------------------------------------------------------------ */
/*  Tipos e configuração                                               */
/* ------------------------------------------------------------------ */

export interface RankEmblemOptions {
  /** URL da imagem do elo (PNG com fundo transparente). */
  src: string;
  /** Posições dos brilhos na arte (veja rankPresets.ts). */
  layout: RankEmblemLayout;
  /** Largura do emblema: número (px) ou qualquer valor CSS. Padrão: 320. */
  size?: number | string;
  /** Cor principal dos brilhos, anéis e partículas (hex #rrggbb). Padrão: esmeralda. */
  glowColor?: string;
  /** Cor própria dos olhos, se diferente do brilho geral (ex.: olhos dourados num elo prateado). */
  eyeColor?: string;
  /** Raios de luz giratórios atrás do emblema (elos de maior prestígio). */
  rays?: boolean;
  /** Segunda cor (dourado, por exemplo) usada nos raios, órbitas e estrelas. */
  accentColor?: string;
  /** Chamas subindo (partículas/seg) e brasa de fogo atrás da base. */
  flames?: number;
  /** Coluna de luz vertical no impacto. */
  beam?: boolean;
  /** Batimento cardíaco periódico do emblema (elo lendário). */
  heartbeat?: boolean;
  /** Quantidade de cristais orbitando o emblema no loop. */
  orbiters?: number;
  /** Arcos de energia que saltam entre as pontas do emblema no loop. */
  arcs?: boolean;
  /** Força do impacto e das partículas (1 = padrão). */
  intensity?: number;
  /** Rotação de matiz da imagem em graus (reaproveitar a animação em outros elos). */
  hueRotate?: number;
  /** Toca intro + loop assim que a imagem carregar. Padrão: true. */
  autoplay?: boolean;
  /** Chamado quando a intro termina (o loop começa logo em seguida). */
  onIntroComplete?: () => void;
}

interface Point {
  x: number;
  y: number;
}

/** Ponto de brilho; `cls` escolhe o formato do glow (padrão: re-forehead). */
export interface GlowPoint extends Point {
  cls?: 're-forehead' | 're-crown';
}

/** Descreve onde ficam os brilhos na arte de cada elo (px da imagem original). */
export interface RankEmblemLayout {
  width: number;
  height: number;
  /** Olhos (1 ou 2). */
  eyes: Point[];
  /** Largura CSS dos glows dos olhos (padrão 11%). */
  eyeWidth?: string;
  /** Gemas ou reflexos que pulsam. */
  gems: GlowPoint[];
  /** Centro da placa inferior. */
  base: Point;
  /** Centro do losango, origem dos anéis de choque. */
  center: Point;
  /** Pontas e cantos onde nascem as estrelas de brilho. */
  sparkles: Point[];
}

function hexToRgb(hex: string): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

/** Clareia a cor misturando com branco (usada nos "núcleos" quentes dos brilhos). */
function lightenRgb(hex: string, amount = 0.82): string {
  return hexToRgb(hex)
    .split(',')
    .map((v) => Math.round(Number(v) + (255 - Number(v)) * amount))
    .join(', ');
}

/* ------------------------------------------------------------------ */
/*  CSS (injetado uma única vez)                                       */
/* ------------------------------------------------------------------ */

const STYLE_ID = 're-styles';

const CSS = /* css */ `
.re-root{position:relative;display:inline-block;width:var(--re-size,320px);aspect-ratio:var(--re-ar);perspective:900px;isolation:isolate;visibility:hidden;-webkit-tap-highlight-color:transparent}
.re-aura{position:absolute;inset:-14%;border-radius:50%;background:radial-gradient(circle,rgba(var(--re-rgb),.55) 0%,rgba(var(--re-rgb),.22) 38%,transparent 68%);filter:blur(10px);opacity:0;pointer-events:none}
.re-rays{position:absolute;left:var(--re-cx);top:var(--re-cy);width:210%;aspect-ratio:1;border-radius:50%;opacity:0;pointer-events:none;mix-blend-mode:screen;-webkit-mask-image:radial-gradient(circle,#000 8%,transparent 58%);mask-image:radial-gradient(circle,#000 8%,transparent 58%)}
.re-rays-a{background:repeating-conic-gradient(from 0deg,rgba(var(--re-rgb),.6) 0deg,rgba(var(--re-rgb),0) 5deg,rgba(var(--re-rgb),0) 15deg)}
.re-rays-b{background:repeating-conic-gradient(from 7deg,rgba(var(--re-acc,var(--re-hi)),.45) 0deg,rgba(var(--re-acc,var(--re-hi)),0) 3deg,rgba(var(--re-acc,var(--re-hi)),0) 22.5deg)}
.re-fire{position:absolute;left:-25%;right:-25%;bottom:-18%;height:62%;background:radial-gradient(ellipse closest-side at 50% 60%,rgba(var(--re-acc,var(--re-hi)),.5) 0%,rgba(var(--re-rgb),.34) 45%,transparent 100%);mix-blend-mode:screen;opacity:0;filter:blur(8px);pointer-events:none}
.re-beam{position:absolute;left:var(--re-cx);top:var(--re-cy);width:16%;height:240%;background:linear-gradient(90deg,transparent,rgba(var(--re-rgb),.5) 28%,rgba(var(--re-hi),.95) 50%,rgba(var(--re-rgb),.5) 72%,transparent);filter:blur(6px);mix-blend-mode:screen;opacity:0;pointer-events:none;-webkit-mask-image:linear-gradient(transparent,#000 28%,#000 72%,transparent);mask-image:linear-gradient(transparent,#000 28%,#000 72%,transparent)}
.re-ring{position:absolute;left:var(--re-cx);top:var(--re-cy);width:66%;aspect-ratio:1;border:3px solid rgba(var(--re-rgb),.95);border-radius:5%;box-shadow:0 0 26px rgba(var(--re-rgb),.85),inset 0 0 26px rgba(var(--re-rgb),.6);opacity:0;pointer-events:none}
.re-stage{position:absolute;inset:0;opacity:0;will-change:transform;filter:drop-shadow(0 0 22px rgba(var(--re-rgb),.4))}
.re-img{position:absolute;inset:0;width:100%;height:100%;display:block;user-select:none;-webkit-user-drag:none;pointer-events:none}
.re-shine{position:absolute;inset:0;overflow:hidden;mix-blend-mode:screen;pointer-events:none;-webkit-mask-image:var(--re-mask);mask-image:var(--re-mask);-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}
.re-shine-bar{position:absolute;top:-10%;bottom:-10%;left:0;width:34%;background:linear-gradient(90deg,transparent 0%,rgba(255,255,255,.05) 25%,rgba(var(--re-hi),.8) 50%,rgba(255,255,255,.05) 75%,transparent 100%)}
.re-lights{position:absolute;inset:0;pointer-events:none}
.re-glow{position:absolute;border-radius:50%;mix-blend-mode:screen;opacity:0}
.re-eye{width:11%;aspect-ratio:1.7;background:radial-gradient(closest-side,rgba(var(--re-eye-hi,var(--re-hi)),.98),rgba(var(--re-eye-rgb,var(--re-rgb)),.75) 38%,transparent 100%)}
.re-forehead{width:9%;aspect-ratio:1;background:radial-gradient(closest-side,rgba(var(--re-hi),.95),rgba(var(--re-rgb),.65) 40%,transparent 100%)}
.re-crown{width:7%;aspect-ratio:.7;background:radial-gradient(closest-side,rgba(var(--re-hi),.9),rgba(var(--re-rgb),.6) 40%,transparent 100%)}
.re-base{width:34%;aspect-ratio:3.2;background:radial-gradient(closest-side,rgba(var(--re-hi),.85),rgba(var(--re-rgb),.5) 45%,transparent 100%)}
.re-flash{position:absolute;inset:-20%;border-radius:50%;background:radial-gradient(circle,rgba(var(--re-hi),.95),rgba(var(--re-rgb),.5) 35%,transparent 65%);mix-blend-mode:screen;opacity:0;pointer-events:none}
.re-flare{position:absolute;left:-40%;right:-40%;top:var(--re-cy);height:3%;background:radial-gradient(closest-side,rgba(var(--re-hi),.95),rgba(var(--re-rgb),.6) 40%,transparent 100%);mix-blend-mode:screen;opacity:0;pointer-events:none}
.re-fx{position:absolute;left:-50%;top:-50%;width:200%;height:200%;pointer-events:none}
`;

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = CSS;
  document.head.appendChild(el);
}

/* ------------------------------------------------------------------ */
/*  Partículas (canvas 2D)                                             */
/* ------------------------------------------------------------------ */

type ParticleKind = 'shard' | 'ember' | 'star' | 'orbit' | 'arc' | 'flame';

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  rot: number;
  vr: number;
  phase: number;
  alpha: number;
  /** órbita: ângulo e raios da elipse */
  ang?: number;
  /** raios da órbita como fração da largura (acompanha redimensionamento) */
  rx?: number;
  ry?: number;
  tilt?: number;
  /** arco de energia: vértices do raio */
  pts?: Point[];
  /** usa a cor de destaque (accentColor) */
  alt?: boolean;
}

const MAX_PARTICLES = 560;

/* ------------------------------------------------------------------ */
/*  Classe principal                                                   */
/* ------------------------------------------------------------------ */

export class RankEmblemAnimation {
  private readonly container: HTMLElement;
  private readonly opts: Required<Omit<RankEmblemOptions, 'onIntroComplete' | 'eyeColor' | 'accentColor'>> &
    Pick<RankEmblemOptions, 'onIntroComplete' | 'eyeColor' | 'accentColor'>;
  private readonly reduceMotion: boolean;
  private readonly L: RankEmblemLayout;

  private root!: HTMLDivElement;
  private aura!: HTMLDivElement;
  private rings: HTMLDivElement[] = [];
  private rays: HTMLDivElement[] = [];
  private fire: HTMLDivElement | null = null;
  private beam: HTMLDivElement | null = null;
  private stage!: HTMLDivElement;
  private img!: HTMLImageElement;
  private shine!: HTMLDivElement;
  private shineBar!: HTMLDivElement;
  private eyes: HTMLDivElement[] = [];
  private eyesGroup!: HTMLDivElement;
  private gems: HTMLDivElement[] = [];
  private gemsGroup!: HTMLDivElement;
  private base!: HTMLDivElement;
  private flash!: HTMLDivElement;
  private flare!: HTMLDivElement;
  private canvas!: HTMLCanvasElement;
  private ctx2d!: CanvasRenderingContext2D;
  private canvasBack!: HTMLCanvasElement;
  private ctxBack!: CanvasRenderingContext2D;

  private introTl: gsap.core.Timeline | null = null;
  private loopCtx: gsap.Context | null = null;
  private flickerCall: gsap.core.Tween | null = null;
  private ready: Promise<void>;
  private resizeObserver: ResizeObserver;
  private destroyed = false;

  private particles: Particle[] = [];
  private ambient = false;
  private spawnEmber = 0;
  private spawnStar = 0;
  private arcTimer = 2;
  private spawnFlame = 0;
  private W = 320;
  private H = 320;
  private dpr = 1;

  private readonly tick = (_time: number, deltaTime: number): void => {
    const dt = Math.min(deltaTime / 1000, 0.05);
    this.updateParticles(dt);
    this.drawParticles();
  };

  constructor(container: HTMLElement, options: RankEmblemOptions) {
    this.container = container;
    this.opts = {
      size: 320,
      glowColor: '#39ff7a',
      hueRotate: 0,
      autoplay: true,
      ...options,
      rays: options.rays ?? false,
      orbiters: options.orbiters ?? 0,
      flames: options.flames ?? 0,
      beam: options.beam ?? false,
      heartbeat: options.heartbeat ?? false,
      arcs: options.arcs ?? false,
      intensity: options.intensity ?? 1,
    };
    this.L = options.layout;
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    injectStyles();
    this.build();

    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    this.resizeObserver.observe(this.root);
    gsap.ticker.add(this.tick);

    this.ready = this.img.decode().catch(() => undefined);
    if (this.opts.autoplay) void this.play();
  }

  /* ------------------------- API pública -------------------------- */

  /** Intro + loop. */
  async play(): Promise<void> {
    await this.playIntro();
  }

  /** Toca só a intro; ao terminar, o loop inicia automaticamente. */
  async playIntro(): Promise<void> {
    await this.ready;
    if (this.destroyed) return;
    this.stopLoop();
    this.resetState();

    if (this.reduceMotion) {
      this.showFinalState();
      this.startLoop();
      this.opts.onIntroComplete?.();
      return;
    }

    await new Promise<void>((resolve) => {
      this.introTl = this.buildIntro(() => {
        this.startLoop();
        this.opts.onIntroComplete?.();
        resolve();
      });
    });
  }

  /** Mostra o emblema já pronto e toca só a animação em loop (sem a entrada). */
  async playLoop(): Promise<void> {
    await this.ready;
    if (this.destroyed) return;
    this.introTl?.kill();
    this.stopLoop();
    this.resetState();
    this.showFinalState();
    this.startLoop();
  }

  /** Reinicia tudo do zero. */
  replay(): Promise<void> {
    this.introTl?.kill();
    return this.playIntro();
  }

  /** Inicia (ou reinicia) a animação em loop. */
  startLoop(): void {
    if (this.destroyed) return;
    this.stopLoop();
    this.loopCtx = this.reduceMotion ? this.buildReducedLoop() : this.buildLoop();
    this.ambient = !this.reduceMotion;
    if (this.ambient && this.opts.orbiters > 0) this.spawnOrbiters();
  }

  /** Para o loop, mantendo o emblema visível. */
  stopLoop(): void {
    this.loopCtx?.kill();
    this.loopCtx = null;
    this.flickerCall?.kill();
    this.flickerCall = null;
    this.ambient = false;
    this.particles = this.particles.filter((p) => p.kind !== 'orbit' && p.kind !== 'arc' && p.kind !== 'flame');
  }

  destroy(): void {
    this.destroyed = true;
    this.introTl?.kill();
    this.stopLoop();
    gsap.ticker.remove(this.tick);
    this.resizeObserver.disconnect();
    this.root.remove();
  }

  /* --------------------------- DOM -------------------------------- */

  private el(cls: string, parent: HTMLElement): HTMLDivElement {
    const d = document.createElement('div');
    d.className = cls;
    parent.appendChild(d);
    return d;
  }

  private pctX(x: number): string {
    return `${(x / this.L.width) * 100}%`;
  }

  private pctY(y: number): string {
    return `${(y / this.L.height) * 100}%`;
  }

  private glow(cls: string, anchor: Point, parent: HTMLElement): HTMLDivElement {
    const g = this.el(`re-glow ${cls}`, parent);
    g.style.left = this.pctX(anchor.x);
    g.style.top = this.pctY(anchor.y);
    gsap.set(g, { xPercent: -50, yPercent: -50 });
    return g;
  }

  private build(): void {
    const { size, glowColor, hueRotate, src } = this.opts;

    this.root = document.createElement('div');
    this.root.className = 're-root';
    this.root.style.setProperty('--re-size', typeof size === 'number' ? `${size}px` : size);
    this.root.style.setProperty('--re-rgb', hexToRgb(glowColor));
    this.root.style.setProperty('--re-hi', lightenRgb(glowColor));
    if (this.opts.eyeColor) {
      this.root.style.setProperty('--re-eye-rgb', hexToRgb(this.opts.eyeColor));
      this.root.style.setProperty('--re-eye-hi', lightenRgb(this.opts.eyeColor));
    }
    this.root.style.setProperty('--re-ar', `${this.L.width}/${this.L.height}`);
    this.root.style.setProperty('--re-cx', this.pctX(this.L.center.x));
    this.root.style.setProperty('--re-cy', this.pctY(this.L.center.y));
    this.root.style.setProperty('--re-mask', `url("${src}")`);
    this.root.setAttribute('role', 'img');
    this.root.setAttribute('aria-label', 'Emblema do primeiro elo ranqueado');

    this.aura = this.el('re-aura', this.root);
    if (this.opts.accentColor) this.root.style.setProperty('--re-acc', hexToRgb(this.opts.accentColor));
    if (this.opts.flames > 0) this.fire = this.el('re-fire', this.root);
    if (this.opts.rays) {
      this.rays = [this.el('re-rays re-rays-a', this.root), this.el('re-rays re-rays-b', this.root)];
      this.rays.forEach((r) => gsap.set(r, { xPercent: -50, yPercent: -50 }));
    }
    this.rings = [this.el('re-ring', this.root), this.el('re-ring', this.root)];
    if (this.opts.intensity >= 2) this.rings.push(this.el('re-ring', this.root));
    if (this.opts.beam) {
      this.beam = this.el('re-beam', this.root);
      gsap.set(this.beam, { xPercent: -50, yPercent: -50 });
    }
    this.rings.forEach((r) => gsap.set(r, { xPercent: -50, yPercent: -50, rotation: 45 }));

    // camada de partículas que ficam ATRÁS do emblema (cristais no lado de trás da órbita)
    this.canvasBack = document.createElement('canvas');
    this.canvasBack.className = 're-fx';
    this.root.appendChild(this.canvasBack);
    this.ctxBack = this.canvasBack.getContext('2d')!;

    this.stage = this.el('re-stage', this.root);
    this.img = document.createElement('img');
    this.img.className = 're-img';
    this.img.src = src;
    this.img.alt = '';
    this.img.draggable = false;
    if (hueRotate) this.img.style.filter = `hue-rotate(${hueRotate}deg)`;
    this.stage.appendChild(this.img);

    this.shine = this.el('re-shine', this.stage);
    this.shineBar = this.el('re-shine-bar', this.shine);
    gsap.set(this.shineBar, { skewX: -18, xPercent: -220 });

    const lights = this.el('re-lights', this.stage);
    this.eyesGroup = this.el('re-lights', lights);
    this.eyes = this.L.eyes.map((pt) => {
      const g = this.glow('re-eye', pt, this.eyesGroup);
      if (this.L.eyeWidth) g.style.width = this.L.eyeWidth;
      return g;
    });
    this.gemsGroup = this.el('re-lights', lights);
    this.gems = this.L.gems.map((pt) => this.glow(pt.cls ?? 're-forehead', pt, this.gemsGroup));
    this.base = this.glow('re-base', this.L.base, this.gemsGroup);

    this.flash = this.el('re-flash', this.root);
    this.flare = this.el('re-flare', this.root);
    gsap.set(this.flare, { yPercent: -50 });

    this.canvas = document.createElement('canvas');
    this.canvas.className = 're-fx';
    this.root.appendChild(this.canvas);
    this.ctx2d = this.canvas.getContext('2d')!;

    this.container.appendChild(this.root);
    this.resizeCanvas();
  }

  private resizeCanvas(): void {
    const rect = this.root.getBoundingClientRect();
    if (!rect.width) return;
    this.W = rect.width;
    this.H = rect.width * (this.L.height / this.L.width);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.W * 2 * this.dpr);
    this.canvas.height = Math.round(this.H * 2 * this.dpr);
    this.canvasBack.width = this.canvas.width;
    this.canvasBack.height = this.canvas.height;
    this.ctx2d.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctxBack.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /* ------------------------ Estados ------------------------------- */

  private get filterNormal(): string {
    return `brightness(1) saturate(1) blur(0px) hue-rotate(${this.opts.hueRotate}deg)`;
  }

  private resetState(): void {
    this.particles.length = 0;
    gsap.set(this.root, { visibility: 'visible', x: 0, y: 0 });
    gsap.set(this.aura, { opacity: 0, scale: 0.3 });
    gsap.set(this.rings, { opacity: 0, scale: 0.5 });
    gsap.set(this.rays, { opacity: 0, scale: 0.2, rotation: 0 });
    if (this.fire) gsap.set(this.fire, { opacity: 0 });
    if (this.beam) gsap.set(this.beam, { opacity: 0, scaleX: 0, scaleY: 0.5 });
    gsap.set(this.stage, {
      opacity: 0, scale: 0.18, rotationY: -110, rotationX: 0, rotation: 0, y: 30,
    });
    gsap.set(this.img, { filter: this.filterNormal });
    gsap.set([...this.eyes, ...this.gems, this.base], { opacity: 0, scale: 1 });
    gsap.set([this.eyesGroup, this.gemsGroup], { opacity: 1 });
    gsap.set([this.flash, this.flare], { opacity: 0 });
    gsap.set(this.flare, { scaleX: 0 });
    gsap.set(this.shineBar, { xPercent: -220 });
  }

  private showFinalState(): void {
    gsap.set(this.aura, { opacity: 0.8, scale: 1 });
    gsap.set(this.rays, { opacity: 0.5, scale: 1 });
    if (this.fire) gsap.set(this.fire, { opacity: 0.6 });
    gsap.set(this.stage, { opacity: 1, scale: 1, rotationY: 0, y: 0 });
    gsap.set(this.eyes, { opacity: 1 });
    gsap.set([...this.gems, this.base], { opacity: 0.8 });
  }

  /* ------------------------- Intro -------------------------------- */

  private buildIntro(onComplete: () => void): gsap.core.Timeline {
    const IMPACT = 0.8;
    const tl = gsap.timeline({ onComplete });

    // Aura se expandindo por trás
    tl.to(this.aura, { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out' }, 0);

    // Emblema surge girando e acelerando em direção à tela
    tl.to(this.stage, { opacity: 1, duration: 0.3, ease: 'power1.out' }, 0)
      .to(this.stage, {
        scale: 1.12, rotationY: 0, y: 0, duration: IMPACT, ease: 'power3.in',
      }, 0)
      .fromTo(this.img,
        { filter: `brightness(3.2) saturate(0.2) blur(12px) hue-rotate(${this.opts.hueRotate}deg)` },
        { filter: this.filterNormal, duration: IMPACT - 0.05, ease: 'power2.out' }, 0.05);

    // Impacto
    tl.addLabel('impact', IMPACT)
      .to(this.stage, { scale: 1, duration: 1.1, ease: 'elastic.out(1, 0.4)' }, 'impact')
      .fromTo(this.img,
        { filter: `brightness(1.9) saturate(1.2) blur(0px) hue-rotate(${this.opts.hueRotate}deg)` },
        { filter: this.filterNormal, duration: 0.55, ease: 'power2.out' }, 'impact')
      .to(this.flash, { keyframes: [
        { opacity: 0.95, duration: 0.07, ease: 'power1.out' },
        { opacity: 0, duration: 0.5, ease: 'power2.out' },
      ] }, 'impact')
      .to(this.flare, { opacity: 1, scaleX: 1, duration: 0.18, ease: 'power3.out' }, 'impact')
      .to(this.flare, { opacity: 0, duration: 0.45, ease: 'power2.in' }, 'impact+=0.18')
      .call(() => this.burst(), [], 'impact')
      .to(this.root, { keyframes: [
        { x: -7 * this.opts.intensity, y: 4 * this.opts.intensity, duration: 0.04 }, { x: 6 * this.opts.intensity, y: -5 * this.opts.intensity, duration: 0.04 },
        { x: -4 * this.opts.intensity, y: 3 * this.opts.intensity, duration: 0.05 }, { x: 2, y: -1, duration: 0.05 },
        { x: 0, y: 0, duration: 0.06 },
      ] }, 'impact');

    // Anéis de choque em formato de losango
    this.rings.forEach((ring, i) => {
      tl.fromTo(ring,
        { scale: 0.55, opacity: 0.95 },
        { scale: 2.6 + i * 0.5, opacity: 0, duration: 1.0 + i * 0.25, ease: 'power3.out', immediateRender: false },
        IMPACT + i * 0.12);
    });

    // Olhos, gemas e placa acendem
    tl.to(this.eyes, { keyframes: [
      { opacity: 1, duration: 0.08 }, { opacity: 0.2, duration: 0.06 },
      { opacity: 1, duration: 0.08 }, { opacity: 0.5, duration: 0.07 },
      { opacity: 1, duration: 0.12 },
    ] }, IMPACT + 0.1)
      .to(this.gems, { opacity: 0.85, duration: 0.5, ease: 'power2.out', stagger: 0.12 }, IMPACT + 0.2)
      .to(this.base, { opacity: 0.75, duration: 0.6, ease: 'power2.out' }, IMPACT + 0.3);

    // Eco do impacto (elos de alto prestígio): segunda onda menor logo depois
    if (this.opts.intensity >= 1.8) {
      tl.call(() => this.burst(0.6), [], IMPACT + 0.5)
        .to(this.flash, { keyframes: [
          { opacity: 0.55, duration: 0.06 }, { opacity: 0, duration: 0.4, ease: 'power2.out' },
        ] }, IMPACT + 0.5)
        .fromTo(this.rings[0], { scale: 0.7, opacity: 0.8 },
          { scale: 2.2, opacity: 0, duration: 0.9, ease: 'power3.out', immediateRender: false }, IMPACT + 0.5);
    }

    // Coluna de luz no impacto + fogo se acendendo na base
    if (this.beam) {
      tl.fromTo(this.beam, { opacity: 1, scaleX: 0.15, scaleY: 0.5 },
        { scaleX: 1.4, scaleY: 1, duration: 0.5, ease: 'power3.out', immediateRender: false }, IMPACT)
        .to(this.beam, { opacity: 0, duration: 0.7, ease: 'power2.in' }, IMPACT + 0.25);
    }
    if (this.fire) {
      tl.to(this.fire, { opacity: 0.9, duration: 0.9, ease: 'power2.out' }, IMPACT + 0.1);
    }
    if (this.opts.intensity >= 2.2) {
      tl.call(() => this.burst(0.5), [], IMPACT + 0.95)
        .to(this.flash, { keyframes: [
          { opacity: 0.4, duration: 0.06 }, { opacity: 0, duration: 0.45, ease: 'power2.out' },
        ] }, IMPACT + 0.95)
        .fromTo(this.rings[this.rings.length - 1], { scale: 0.7, opacity: 0.7 },
          { scale: 2.8, opacity: 0, duration: 1.1, ease: 'power3.out', immediateRender: false }, IMPACT + 0.95)
        .to(this.root, { keyframes: [
          { scale: 1.025, duration: 0.07, ease: 'power2.out' }, { scale: 1, duration: 0.4, ease: 'elastic.out(1,.4)' },
        ] }, IMPACT + 0.95);
    }

    // Raios de luz explodem do centro e se abrem
    if (this.rays.length) {
      tl.to(this.rays, { opacity: (i: number) => (i === 0 ? 0.6 : 0.45), scale: 1, rotation: (i: number) => (i === 0 ? 40 : -55),
        duration: 1.6, ease: 'power3.out', stagger: 0.1 }, IMPACT);
    }

    // Primeiro brilho metálico atravessando
    tl.to(this.shineBar, { xPercent: 360, duration: 1.0, ease: 'power2.inOut' }, IMPACT + 0.35);

    return tl;
  }

  /* --------------------------- Loop ------------------------------- */

  private buildLoop(): gsap.Context {
    return gsap.context(() => {
      // Flutuação suave com inclinação 3D (começa e termina no repouso)
      gsap.to(this.stage, { y: -9, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to(this.stage, { keyframes: [
        { rotationY: 4, duration: 1.8 }, { rotationY: -4, duration: 3.6 }, { rotationY: 0, duration: 1.8 },
      ], ease: 'sine.inOut', repeat: -1 });
      gsap.to(this.stage, { keyframes: [
        { rotationX: -2.5, duration: 2.2 }, { rotationX: 2.5, duration: 4.4 }, { rotationX: 0, duration: 2.2 },
      ], ease: 'sine.inOut', repeat: -1 });

      // Batimento: pulso duplo do emblema com clarão e anel
      if (this.opts.heartbeat) {
        gsap.timeline({ repeat: -1, repeatDelay: 1.7, delay: 1.2 })
          .to(this.stage, { scale: 1.022, duration: 0.11, ease: 'power2.out' })
          .to(this.stage, { scale: 1, duration: 0.18, ease: 'power2.in' })
          .to(this.stage, { scale: 1.014, duration: 0.1, ease: 'power2.out' })
          .to(this.stage, { scale: 1, duration: 0.45, ease: 'power2.out' })
          .to(this.flash, { keyframes: [{ opacity: 0.22, duration: 0.1 }, { opacity: 0, duration: 0.5 }] }, 0)
          .fromTo(this.rings[1], { scale: 0.9, opacity: 0.4 },
            { scale: 1.7, opacity: 0, duration: 1.2, ease: 'power2.out', immediateRender: false }, 0.02);
      }
      // Brasa de fogo atrás da base cintilando
      if (this.fire) {
        gsap.to(this.fire, { keyframes: [
          { opacity: 0.55, duration: 0.31 }, { opacity: 0.95, duration: 0.23 },
          { opacity: 0.65, duration: 0.37 }, { opacity: 1, duration: 0.2 }, { opacity: 0.6, duration: 0.4 },
        ], ease: 'sine.inOut', repeat: -1 });
      }

      // Raios girando em sentidos opostos, respirando
      if (this.rays.length) {
        gsap.to(this.rays[0], { rotation: '+=360', duration: 70, ease: 'none', repeat: -1 });
        gsap.to(this.rays[1], { rotation: '-=360', duration: 95, ease: 'none', repeat: -1 });
        gsap.to(this.rays, { opacity: (i: number) => (i === 0 ? 0.38 : 0.28), duration: 2.8,
          ease: 'sine.inOut', yoyo: true, repeat: -1 });
      }

      // Aura respirando
      gsap.to(this.aura, {
        scale: 1.1, opacity: 0.7, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1,
      });

      // Olhos pulsando
      gsap.to(this.eyes, {
        opacity: 0.7, scale: 1.18, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: -1,
      });

      // Gemas e placa em pulsos defasados
      gsap.to(this.gems, {
        opacity: 0.45, scale: 1.2, duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: 0.4,
      });
      gsap.to(this.base, {
        opacity: 0.4, scale: 1.08, duration: 2.1, ease: 'sine.inOut', yoyo: true, repeat: -1,
      });

      // Brilho metálico periódico
      gsap.timeline({ repeat: -1, repeatDelay: 3 })
        .fromTo(this.shineBar, { xPercent: -220 },
          { xPercent: 360, duration: 1.1, ease: 'power2.inOut' });

      // Pulso suave em losango, defasado do brilho
      gsap.timeline({ repeat: -1, repeatDelay: 2.4, delay: 2 })
        .fromTo(this.rings[0], { scale: 0.95, opacity: 0.35 },
          { scale: 1.5, opacity: 0, duration: 1.8, ease: 'power2.out' });

      // Falha ocasional nos olhos
      const flicker = (): void => {
        gsap.to(this.eyesGroup, { keyframes: [
          { opacity: 0.15, duration: 0.05 }, { opacity: 1, duration: 0.07 },
          { opacity: 0.4, duration: 0.05 }, { opacity: 1, duration: 0.1 },
        ] });
        this.flickerCall = gsap.delayedCall(gsap.utils.random(3, 6), flicker);
      };
      this.flickerCall = gsap.delayedCall(gsap.utils.random(2, 4), flicker);
    }, this.root);
  }

  /** Versão para quem prefere menos movimento: só respiração de brilho. */
  private buildReducedLoop(): gsap.Context {
    return gsap.context(() => {
      gsap.to(this.aura, { opacity: 0.55, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }, this.root);
  }

  /* ------------------------ Partículas ---------------------------- */

  private get k(): number {
    return this.W / 320;
  }

  /** Converte coordenadas da arte original para o canvas (que é 2x maior). */
  private toCanvas(p: Point): Point {
    return {
      x: (p.x / this.L.width) * this.W + this.W / 2,
      y: (p.y / this.L.height) * this.H + this.H / 2,
    };
  }

  private push(p: Particle): void {
    if (this.particles.length < MAX_PARTICLES) this.particles.push(p);
  }

  private burst(mult = 1): void {
    const c = this.toCanvas(this.L.center);
    const k = this.k;
    for (let i = 0, n = Math.round(70 * this.opts.intensity * mult); i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = gsap.utils.random(180, 640) * k;
      this.push({
        kind: 'shard', x: c.x, y: c.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        age: 0, life: gsap.utils.random(0.7, 1.4),
        size: gsap.utils.random(2.5, 6) * k,
        rot: Math.random() * Math.PI * 2, vr: gsap.utils.random(-8, 8),
        phase: 0, alpha: 1,
      });
    }
    for (let i = 0, n = Math.round(40 * this.opts.intensity * mult); i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = gsap.utils.random(60, 260) * k;
      this.push({
        kind: 'ember', x: c.x, y: c.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        age: 0, life: gsap.utils.random(0.8, 1.8),
        size: gsap.utils.random(1.2, 2.8) * k,
        rot: 0, vr: 0, phase: Math.random() * 6.28, alpha: 1,
      });
    }
  }

  private spawnAmbientEmber(): void {
    const k = this.k;
    const x = gsap.utils.random(0.2, 0.8) * this.W + this.W / 2;
    const y = gsap.utils.random(0.55, 0.95) * this.H + this.H / 2;
    this.push({
      kind: 'ember', x, y,
      vx: gsap.utils.random(-6, 6) * k, vy: -gsap.utils.random(18, 46) * k,
      age: 0, life: gsap.utils.random(2.2, 4),
      size: gsap.utils.random(0.9, 2.2) * k,
      rot: 0, vr: 0, phase: Math.random() * 6.28, alpha: gsap.utils.random(0.5, 0.9),
    });
  }

  private spawnSparkle(): void {
    const pt = this.L.sparkles[Math.floor(Math.random() * this.L.sparkles.length)];
    const c = this.toCanvas(pt);
    this.push({
      kind: 'star', x: c.x, y: c.y, vx: 0, vy: 0,
      age: 0, life: gsap.utils.random(0.7, 1.1),
      size: gsap.utils.random(9, 15) * this.k,
      rot: 0, vr: 0, phase: 0, alpha: 1,
    });
  }

  private spawnFlameParticle(): void {
    const k = this.k;
    // nasce na metade de baixo e nas laterais, subindo
    const side = Math.random() < 0.35;
    const x = side
      ? (Math.random() < 0.5 ? gsap.utils.random(0.0, 0.18) : gsap.utils.random(0.82, 1.0)) * this.W + this.W / 2
      : gsap.utils.random(0.12, 0.88) * this.W + this.W / 2;
    const y = (side ? gsap.utils.random(0.35, 0.85) : gsap.utils.random(0.78, 1.02)) * this.H + this.H / 2;
    this.push({
      kind: 'flame', x, y,
      vx: gsap.utils.random(-12, 12) * k, vy: -gsap.utils.random(55, 140) * k,
      age: 0, life: gsap.utils.random(0.9, 1.8),
      size: gsap.utils.random(5, 12) * k,
      rot: 0, vr: 0, phase: Math.random() * 6.28, alpha: gsap.utils.random(0.5, 0.95),
      alt: Math.random() < 0.35,
    });
  }

  private spawnOrbiters(): void {
    const total = this.opts.orbiters;
    // dois anéis inclinados, girando em sentidos opostos
    const rings = [
      { share: 0.6, rx: 0.64, ry: 0.17, tilt: -0.2, speed: 0.34 },
      { share: 0.4, rx: 0.55, ry: 0.13, tilt: 0.26, speed: -0.5 },
    ];
    let count = 0;
    rings.forEach((r, ri) => {
      const n = ri === rings.length - 1 ? total - count : Math.round(total * r.share);
      count += n;
      for (let i = 0; i < n; i++) {
        // entra direto (sem passar pelo limite de partículas) para nunca faltar cristal
        this.particles.push({
          kind: 'orbit', x: 0, y: 0, vx: 0, vy: 0, age: -i * 0.06, life: 1e9,
          size: gsap.utils.random(3.6, 5.6),
          rot: 0, vr: r.speed, phase: 0, alpha: 1,
          alt: (i + ri) % 2 === 1,
          ang: (i / n) * Math.PI * 2 + ri,
          rx: r.rx, ry: r.ry, tilt: r.tilt,
        });
      }
    });
  }

  /** Posição de um cristal na órbita (px do canvas) para um dado ângulo. */
  private orbitPos(p: Particle, ang: number): Point {
    const c = this.toCanvas(this.L.center);
    const tilt = p.tilt ?? 0;
    const ex = Math.cos(ang) * (p.rx ?? 0) * this.W;
    const ey = Math.sin(ang) * (p.ry ?? 0) * this.W;
    return {
      x: c.x + ex * Math.cos(tilt) - ey * Math.sin(tilt),
      y: c.y + ex * Math.sin(tilt) + ey * Math.cos(tilt),
    };
  }

  private spawnArc(): void {
    const pts = this.L.sparkles;
    let a = pts[0];
    let b = pts[1];
    for (let tries = 0; tries < 12; tries++) {
      a = pts[Math.floor(Math.random() * pts.length)];
      b = pts[Math.floor(Math.random() * pts.length)];
      if (Math.hypot(a.x - b.x, a.y - b.y) > this.L.width * 0.4) break;
    }
    const A = this.toCanvas(a);
    const B = this.toCanvas(b);
    const len = Math.hypot(B.x - A.x, B.y - A.y);
    const nx = -(B.y - A.y) / len;
    const ny = (B.x - A.x) / len;
    const segs = 12;
    const out: Point[] = [A];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const off = gsap.utils.random(-1, 1) * len * 0.045 * Math.sin(Math.PI * t) * 2;
      out.push({ x: A.x + (B.x - A.x) * t + nx * off, y: A.y + (B.y - A.y) * t + ny * off });
    }
    out.push(B);
    this.push({
      kind: 'arc', x: 0, y: 0, vx: 0, vy: 0, age: 0, life: gsap.utils.random(0.22, 0.35),
      size: this.k, rot: 0, vr: 0, phase: 0, alpha: 1, pts: out,
    });
  }

  private updateParticles(dt: number): void {
    if (this.ambient) {
      this.spawnEmber += dt;
      this.spawnStar += dt;
      const emberEvery = 0.12 / this.opts.intensity;
      while (this.spawnEmber > emberEvery) { this.spawnEmber -= emberEvery; this.spawnAmbientEmber(); }
      while (this.spawnStar > 0.55) { this.spawnStar -= 0.55; this.spawnSparkle(); }
    }
    if (this.ambient && this.opts.flames > 0) {
      this.spawnFlame += dt * this.opts.flames;
      while (this.spawnFlame >= 1) { this.spawnFlame -= 1; this.spawnFlameParticle(); }
    }
    if (this.ambient && this.opts.arcs) {
      this.arcTimer -= dt;
      if (this.arcTimer <= 0) {
        this.arcTimer = gsap.utils.random(2.2, 4.5);
        this.spawnArc();
        if (Math.random() < 0.4) this.spawnArc();
      }
    }
    const k = this.k;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'flame') {
        p.vx += Math.sin(p.age * 5 + p.phase) * 40 * k * dt;
        p.vy *= Math.pow(0.8, dt);
      }
      if (p.kind === 'orbit') {
        p.ang = (p.ang ?? 0) + p.vr * dt;
        const pos = this.orbitPos(p, p.ang);
        p.x = pos.x;
        p.y = pos.y;
        continue;
      }
      if (p.kind === 'shard') {
        const drag = Math.pow(0.04, dt);
        p.vx *= drag;
        p.vy = p.vy * drag + 90 * k * dt;
        p.rot += p.vr * dt;
      } else if (p.kind === 'ember') {
        const drag = Math.pow(0.35, dt);
        p.vx = p.vx * drag + Math.sin(p.age * 3 + p.phase) * 14 * k * dt;
        p.vy = p.vy * drag - 8 * k * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  private drawParticles(): void {
    const front = this.ctx2d;
    const back = this.ctxBack;
    front.clearRect(0, 0, this.W * 2, this.H * 2);
    back.clearRect(0, 0, this.W * 2, this.H * 2);
    if (!this.particles.length) return;
    front.globalCompositeOperation = 'lighter';
    back.globalCompositeOperation = 'lighter';
    const rgb = hexToRgb(this.opts.glowColor);
    const hi = lightenRgb(this.opts.glowColor);
    const acc = this.opts.accentColor ? hexToRgb(this.opts.accentColor) : rgb;
    const accHi = this.opts.accentColor ? lightenRgb(this.opts.accentColor) : hi;

    for (const p of this.particles) {
      if (p.age < 0) continue; // entrada escalonada dos cristais
      // lado de trás da órbita desenha na camada atrás do emblema
      const ctx = p.kind === 'orbit' && Math.sin(p.ang ?? 0) < 0 ? back : front;
      const t = p.age / p.life;
      ctx.save();
      ctx.translate(p.x, p.y);

      if (p.kind === 'shard') {
        const a = p.alpha * (1 - t);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 1.7);
        ctx.lineTo(p.size * 0.7, 0);
        ctx.lineTo(0, p.size * 1.7);
        ctx.lineTo(-p.size * 0.7, 0);
        ctx.closePath();
        ctx.fillStyle = `rgba(${rgb}, ${a})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${hi}, ${a * 0.8})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (p.kind === 'ember') {
        const a = p.alpha * Math.sin(Math.PI * Math.min(t * 1.15, 1));
        const r = p.size * 3;
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, `rgba(${hi}, ${a})`);
        g.addColorStop(0.35, `rgba(${rgb}, ${a * 0.7})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'orbit') {
        const ang = p.ang ?? 0;
        const dir = p.vr >= 0 ? 1 : -1;
        const depth = (Math.sin(ang) + 1) / 2; // 1 = à frente, 0 = atrás
        const fade = Math.min(p.age / 1.2, 1);
        const a = (0.35 + 0.65 * depth) * fade;
        const sz = p.size * this.k * (0.7 + 0.5 * depth);
        const core = p.alt ? accHi : hi;
        const glowRgb = p.alt ? acc : rgb;

        // rastro contínuo que afina para trás
        const steps = 9;
        for (let n = steps; n >= 1; n--) {
          const q = this.orbitPos(p, ang - dir * n * 0.024);
          const f = 1 - n / (steps + 1);
          ctx.fillStyle = `rgba(${glowRgb}, ${a * 0.32 * f * f})`;
          ctx.beginPath();
          ctx.arc(q.x - p.x, q.y - p.y, sz * (0.25 + 0.6 * f), 0, Math.PI * 2);
          ctx.fill();
        }

        // halo
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, sz * 3.4);
        g.addColorStop(0, `rgba(${core}, ${a * 0.6})`);
        g.addColorStop(1, `rgba(${glowRgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, sz * 3.4, 0, Math.PI * 2);
        ctx.fill();

        // cristal apontando na direção do movimento (tangente da elipse)
        const ahead = this.orbitPos(p, ang + dir * 0.02);
        ctx.rotate(Math.atan2(ahead.y - p.y, ahead.x - p.x) - Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, sz * 2);
        ctx.lineTo(sz * 0.7, 0);
        ctx.lineTo(0, -sz * 1.1);
        ctx.lineTo(-sz * 0.7, 0);
        ctx.closePath();
        ctx.fillStyle = `rgba(${core}, ${a})`;
        ctx.fill();
      } else if (p.kind === 'flame') {
        const a = p.alpha * Math.sin(Math.PI * Math.min(t * 1.1, 1));
        const r = p.size * (1 - t * 0.55) * 2.4;
        ctx.scale(0.7, 1.5);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, `rgba(${p.alt ? accHi : hi}, ${a})`);
        g.addColorStop(0.4, `rgba(${p.alt ? acc : rgb}, ${a * 0.7})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'arc' && p.pts) {
        const a = 1 - t;
        const path = (): void => {
          ctx.beginPath();
          p.pts!.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
        };
        ctx.lineJoin = 'round';
        ctx.shadowColor = `rgba(${rgb}, 1)`;
        ctx.shadowBlur = 14 * this.k;
        ctx.strokeStyle = `rgba(${rgb}, ${a * 0.9})`;
        ctx.lineWidth = 3.2 * this.k;
        path();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(${hi}, ${a})`;
        ctx.lineWidth = 1.2 * this.k;
        path();
        ctx.stroke();
      } else {
        // estrela de 4 pontas que nasce, cresce e some
        const s = p.size * Math.sin(Math.PI * t);
        const a = Math.sin(Math.PI * t);
        ctx.rotate(Math.PI / 4 * t);
        ctx.fillStyle = `rgba(${accHi}, ${a})`;
        for (let n = 0; n < 2; n++) {
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(s * 0.09, -s * 0.09, s, 0);
          ctx.quadraticCurveTo(s * 0.09, s * 0.09, 0, s);
          ctx.quadraticCurveTo(-s * 0.09, s * 0.09, -s, 0);
          ctx.quadraticCurveTo(-s * 0.09, -s * 0.09, 0, -s);
          ctx.fill();
          ctx.rotate(Math.PI / 2);
        }
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.7);
        g.addColorStop(0, `rgba(${rgb}, ${a * 0.6})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    front.globalCompositeOperation = 'source-over';
    back.globalCompositeOperation = 'source-over';
  }
}
