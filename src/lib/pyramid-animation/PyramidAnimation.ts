import { PAD, REF_H, REF_W, SILHOUETTE, ANCHORS } from './config';
import { buildLayers, ImageSource, PyramidImages } from './layers';
import { PyramidRenderer, VIEW_H, VIEW_W } from './PyramidRenderer';

export interface PyramidAnimationOptions {
  /** Elemento que receberá a pirâmide (ocupa 100% da largura, mantendo a proporção da arte). */
  container: HTMLElement;
  /** Artes originais (não são modificadas): URLs ou <img>/ImageBitmap já carregados. */
  src: { off: string | ImageSource; lit: string | ImageSource };
  /** Estado inicial. Padrão: apagada. */
  active?: boolean;
  /** Se true, tocar/clicar na pirâmide alterna o estado. Padrão: false (controle pelo mapa). */
  interactive?: boolean;
  /** Chamado quando o usuário alterna via toque (modo interactive). */
  onToggle?: (active: boolean) => void;
  /** Para imagens de outra origem: 'anonymous' (requer CORS no servidor). */
  crossOrigin?: '' | 'anonymous' | 'use-credentials';
  /** 'auto' respeita prefers-reduced-motion. */
  reducedMotion?: 'auto' | boolean;
  /** Limite do devicePixelRatio (custo de GPU em telas 3x). Padrão 2. */
  maxDpr?: number;
}

function loadImage(src: string, crossOrigin?: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin !== undefined) img.crossOrigin = crossOrigin;
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`[PyramidAnimation] Falha ao carregar ${src}`));
    img.src = src;
  });
}

function pointInPolygon(x: number, y: number, poly: ReadonlyArray<{ x: number; y: number }>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/**
 * Camada DOM: cria o canvas, controla o loop (só roda quando há o que animar e a pirâmide
 * está visível), redimensiona com ResizeObserver e adapta a qualidade se o aparelho engasgar.
 */
export class PyramidAnimation {
  readonly element: HTMLElement;
  readonly canvas: HTMLCanvasElement;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly renderer: PyramidRenderer;
  private raf = 0;
  private lastTs = 0;
  private visible = true;
  private destroyed = false;
  private slowFrames = 0;
  private ro?: ResizeObserver;
  private io?: IntersectionObserver;
  private mq?: MediaQueryList;
  private px = 1;
  private readonly maxDpr: number;
  private readonly onToggle?: (a: boolean) => void;
  private readonly interactive: boolean;
  private readonly reducedOpt: 'auto' | boolean;

  static async create(opts: PyramidAnimationOptions): Promise<PyramidAnimation> {
    const get = (v: string | ImageSource) => (typeof v === 'string' ? loadImage(v, opts.crossOrigin) : Promise.resolve(v));
    const [off, lit] = await Promise.all([get(opts.src.off), get(opts.src.lit)]);
    return new PyramidAnimation({ off, lit }, opts);
  }

  constructor(images: PyramidImages, opts: PyramidAnimationOptions) {
    this.maxDpr = opts.maxDpr ?? 2;
    this.onToggle = opts.onToggle;
    this.interactive = !!opts.interactive;
    this.reducedOpt = opts.reducedMotion ?? 'auto';

    // wrapper com a proporção da arte; o canvas vaza para fora por PAD (brilho não é cortado)
    const wrap = document.createElement('div');
    wrap.style.cssText = `position:relative;width:100%;aspect-ratio:${REF_W}/${REF_H};pointer-events:none;`;
    const canvas = document.createElement('canvas');
    canvas.style.cssText =
      `position:absolute;left:${(-PAD / REF_W) * 100}%;top:${(-PAD / REF_H) * 100}%;` +
      `width:${(VIEW_W / REF_W) * 100}%;height:${(VIEW_H / REF_H) * 100}%;display:block;` +
      `touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;`;
    canvas.setAttribute('role', 'img');
    wrap.appendChild(canvas);
    opts.container.appendChild(wrap);
    this.element = wrap;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;

    const layers = buildLayers(images);
    this.renderer = new PyramidRenderer(layers, { reducedMotion: this.resolveReduced() });

    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(wrap);
    }
    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver((e) => {
        this.visible = e[e.length - 1].isIntersecting;
        if (this.visible) { this.lastTs = 0; this.renderOnce(); this.kick(); }
      });
      this.io.observe(wrap);
    }
    if (typeof matchMedia === 'function') {
      this.mq = matchMedia('(prefers-reduced-motion: reduce)');
      this.mq.addEventListener?.('change', this.onMotionPref);
    }
    if (this.interactive) {
      canvas.style.pointerEvents = 'auto';
      canvas.addEventListener('pointerup', this.onPointerUp);
      canvas.addEventListener('pointermove', this.onPointerMove);
    }

    this.resize();
    if (opts.active) this.renderer.snap(true);
    this.renderOnce();
    this.kick();
  }

  get active(): boolean { return this.renderer.active; }

  /** Liga/desliga com transição. `immediate` pula a animação. */
  setActive(active: boolean, immediate = false): void {
    if (this.destroyed) return;
    if (immediate) this.renderer.snap(active);
    else this.renderer.setActive(active);
    this.renderOnce();
    this.kick();
  }

  toggle(): boolean {
    this.setActive(!this.active);
    return this.active;
  }

  /** (clientX, clientY) está sobre a pirâmide ou o cristal? Útil para o hit-test do mapa. */
  hitTest(clientX: number, clientY: number): boolean {
    const r = this.element.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * REF_W;
    const y = ((clientY - r.top) / r.height) * REF_H;
    const c = ANCHORS.crystal;
    return pointInPolygon(x, y, SILHOUETTE) || Math.hypot(x - c.x, y - c.y) < 22;
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.io?.disconnect();
    this.mq?.removeEventListener?.('change', this.onMotionPref);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.element.remove();
  }

  // ------------------------------------------------------------------ internals

  private resolveReduced(): boolean {
    if (this.reducedOpt !== 'auto') return this.reducedOpt;
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private onMotionPref = (): void => {
    this.renderer.reducedMotion = this.resolveReduced();
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.hitTest(e.clientX, e.clientY)) return;
    this.onToggle?.(this.toggle());
  };

  private onPointerMove = (e: PointerEvent): void => {
    this.canvas.style.cursor = this.hitTest(e.clientX, e.clientY) ? 'pointer' : '';
  };

  private resize(): void {
    const cssW = this.canvas.clientWidth;
    if (!cssW) return;
    const dpr = Math.min(this.maxDpr, window.devicePixelRatio || 1);
    const w = Math.round(cssW * dpr);
    const h = Math.round((w * VIEW_H) / VIEW_W);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.px = w / VIEW_W;
    this.renderOnce();
  }

  private renderOnce(): void {
    if (this.destroyed || !this.canvas.width) return;
    this.renderer.draw(this.ctx, this.px);
  }

  private kick(): void {
    if (!this.raf && !this.destroyed && this.visible && !this.renderer.idle) {
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  private tick = (ts: number): void => {
    this.raf = 0;
    if (this.destroyed) return;
    const raw = this.lastTs ? (ts - this.lastTs) / 1000 : 1 / 60;
    this.lastTs = ts;
    const dt = Math.min(0.05, raw);

    // qualidade adaptativa: se muitos frames passarem de ~28 ms, reduz custo dos efeitos
    if (raw > 0.028) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 1);
    if (this.slowFrames > 30 && this.renderer.quality > 0.45) {
      this.renderer.quality = Math.max(0.45, this.renderer.quality * 0.7);
      this.slowFrames = 0;
    }

    this.renderer.update(dt);
    this.renderOnce();

    if (!this.renderer.idle && this.visible) this.raf = requestAnimationFrame(this.tick);
    else this.lastTs = 0;
  };
}
