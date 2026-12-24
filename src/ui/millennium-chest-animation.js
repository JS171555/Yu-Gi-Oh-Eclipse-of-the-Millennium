/**
 * MillenniumChestAnimation
 * Yu-Gi-Oh! Eclipse of the Millennium — abertura da Caixa do Milênio.
 *
 * Sequência:
 *  1. idle      – caixa fechada com brilho sutil, aguardando toque
 *  2. shaking   – balança cada vez mais rápido + brilho crescente
 *  3. burst     – explosão de luz; a troca fechada→aberta acontece sob o branco total
 *  4. reveal    – o deck emerge de dentro da caixa, sobe com brilho
 *  5. floating  – deck flutua em loop contínuo
 *
 * Sem dependências. Canvas 2D puro (funciona em Phaser, Pixi, Cocos, Unity WebGL
 * overlay, Capacitor/Cordova, ou qualquer página). Use como ES module.
 *
 * Uso:
 *   import { MillenniumChestAnimation } from './millennium-chest-animation.js';
 *   const anim = new MillenniumChestAnimation(canvas, {
 *     closedSrc: 'assets/caixa_fechada.webp',
 *     openSrc:   'assets/caixa_aberta.webp',
 *     deckSrc:   'assets/deck.webp',
 *     onComplete: () => console.log('deck revelado'),
 *   });
 */

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInQuad = (t) => t * t;
const easeInCubic = (t) => t * t * t;
const easeOutQuad = (t) => 1 - (1 - t) * (1 - t);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeOutBack = (t, s = 1.2) => {
  const c = s + 1;
  return 1 + c * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
};

/** Respiro (px) entre a caixa e o título/card, e altura total da caixa aberta + deck, em larguras da caixa. */
const SAFE_GAP = 14;
const CHEST_EXTENT = 1.4;

const DEFAULTS = {
  closedSrc: 'assets/caixa_fechada.webp',
  openSrc: 'assets/caixa_aberta.webp',
  deckSrc: 'assets/deck.webp',
  crossOrigin: null,

  // Layout (frações do canvas)
  chestWidthRatio: 0.52, // largura da base da caixa / largura do canvas
  chestScale: 1,         // multiplicador extra de tamanho
  groundY: 0.8,          // posição vertical da base da caixa

  // Tempos (segundos)
  shakeDuration: 2.0,
  swapAt: 0.14,          // instante (desde a explosão) da troca de imagem — sob o branco total
  deckDelay: 0.45,       // quando o deck começa a emergir (desde a explosão)
  riseDuration: 1.5,

  // Abertura da caixa aberta, em frações [x, y] do sprite já recortado (0,0 = canto sup. esq.).
  // L/F/R = borda frontal em "V" (esquerda, quina da frente, direita): a luz é cortada por ela.
  // B/Rb = cantos do fundo da cavidade (para o brilho interno).
  opening: {
    L: [0.118, 0.504], F: [0.682, 0.574], R: [0.884, 0.501],
    B: [0.326, 0.446], Rb: [0.807, 0.469],
  },
  // Para onde as laterais do cone de luz apontam (esquerda/direita), saindo de L e R.
  beamTop: { left: [0.042, -0.051], right: [0.966, -0.051] },

  // Deck
  deckWidth: 0.32,       // largura do deck relativa à largura da caixa
  deckLift: 0.3,         // distância final entre a borda da caixa e a base do deck

  screenFlash: 0.35,     // intensidade do clarão de tela inteira (0 desliga)
  groundShadow: true,
  maxParticles: 420,

  onStateChange: null,   // (state) => void
  onComplete: null,      // () => void — deck terminou de subir
  beforeBurst: null,     // opcional: () => Promise<boolean> — só libera a revelação se resolver true (o tremor segura no máximo)
  onAbort: null,         // () => void — beforeBurst recusou; a caixa volta a esperar o toque
};

/* ------------------------------------------------------------------ */
/* Utilidades de imagem                                                */
/* ------------------------------------------------------------------ */

function loadImage(src, crossOrigin) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = crossOrigin;
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Falha ao carregar imagem: ' + src));
    img.src = src;
  });
}

function floodKeyWhite(d, w, h) {
  const seen = new Uint8Array(w * h);
  const stack = [];
  const white = (i) => {
    const k = i * 4;
    return d[k + 3] > 200 && d[k] >= 238 && d[k + 1] >= 238 && d[k + 2] >= 238;
  };
  const push = (i) => {
    if (!seen[i] && white(i)) {
      seen[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const i = stack.pop();
    d[i * 4 + 3] = 0;
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (h - 1)) push(i + w);
  }
}

/** Recorta a área visível (alpha) e remove fundo branco opaco, se houver. */
function makeSprite(img) {
  const w = img.naturalWidth, h = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0);

  let id;
  try {
    id = x.getImageData(0, 0, w, h);
  } catch (e) {
    console.warn('[MillenniumChest] Não foi possível ler os pixels (CORS / file://). ' +
      'Sirva os arquivos por HTTP. Usando a imagem sem recorte automático.');
    return { canvas: c, w, h };
  }
  const d = id.data;
  const corners = [0, (w - 1) * 4, (h - 1) * w * 4, (w * h - 1) * 4];
  const opaqueWhiteBg = corners.every((i) => d[i + 3] > 250 && d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240);
  if (opaqueWhiteBg) floodKeyWhite(d, w, h);
  x.putImageData(id, 0, 0);

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      if (d[(yy * w + xx) * 4 + 3] > 40) {
        if (xx < minX) minX = xx;
        if (xx > maxX) maxX = xx;
        if (yy < minY) minY = yy;
        if (yy > maxY) maxY = yy;
      }
    }
  }
  if (maxX < 0) return { canvas: c, w, h };
  const bw = maxX - minX + 1, bh = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = bw; out.height = bh;
  out.getContext('2d').drawImage(c, minX, minY, bw, bh, 0, 0, bw, bh);
  return { canvas: out, w: bw, h: bh };
}

function makeSilhouette(src, color) {
  const s = document.createElement('canvas');
  s.width = src.width; s.height = src.height;
  const x = s.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color;
  x.fillRect(0, 0, s.width, s.height);
  return s;
}

/** Silhueta desfocada (sem ctx.filter, compatível com Safari). Retorna canvas pequeno para ser ampliado. */
function makeBlurredGlow(sil, pad) {
  const W = sil.width, H = sil.height;
  const full = document.createElement('canvas');
  full.width = Math.ceil(W * (1 + 2 * pad));
  full.height = Math.ceil(H * (1 + 2 * pad));
  full.getContext('2d').drawImage(sil, W * pad, H * pad);
  let cur = full;
  while (Math.max(cur.width, cur.height) > 48) {
    const n = document.createElement('canvas');
    n.width = Math.max(2, cur.width >> 1);
    n.height = Math.max(2, cur.height >> 1);
    const nx = n.getContext('2d');
    nx.imageSmoothingQuality = 'high';
    nx.drawImage(cur, 0, 0, n.width, n.height);
    cur = n;
  }
  return cur;
}

function buildSpriteSet(img, { overlayColor, glowColor, glowPad = 0.28 }) {
  const base = makeSprite(img);
  const sil = makeSilhouette(base.canvas, overlayColor);
  const glow = makeBlurredGlow(makeSilhouette(base.canvas, glowColor), glowPad);
  return { canvas: base.canvas, w: base.w, h: base.h, sil, glow, glowPad };
}

/* ------------------------------------------------------------------ */
/* Sprites de efeitos (gerados por código)                             */
/* ------------------------------------------------------------------ */

function makeDotSprite() {
  const s = 64, c = document.createElement('canvas');
  c.width = c.height = s;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,240,170,0.9)');
  g.addColorStop(0.6, 'rgba(255,200,70,0.28)');
  g.addColorStop(1, 'rgba(255,180,40,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
  return c;
}

function makeStarSprite() {
  const s = 96, c = document.createElement('canvas');
  c.width = c.height = s;
  const x = c.getContext('2d');
  x.translate(s / 2, s / 2);
  const r = s / 2 - 2;
  const g = x.createRadialGradient(0, 0, 0, 0, 0, r * 0.45);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,220,110,0)');
  x.fillStyle = g;
  x.beginPath(); x.arc(0, 0, r * 0.45, 0, TAU); x.fill();
  x.fillStyle = 'rgba(255,248,210,1)';
  x.beginPath();
  x.moveTo(0, -r);
  x.quadraticCurveTo(r * 0.06, -r * 0.06, r, 0);
  x.quadraticCurveTo(r * 0.06, r * 0.06, 0, r);
  x.quadraticCurveTo(-r * 0.06, r * 0.06, -r, 0);
  x.quadraticCurveTo(-r * 0.06, -r * 0.06, 0, -r);
  x.fill();
  return c;
}

function makeRaysSprite(count, seed) {
  const S = 512, R = S / 2, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.translate(R, R);
  const rnd = (i) => { const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < count; i++) {
    x.save();
    x.rotate((i / count) * TAU + rnd(i) * 0.25);
    const len = R * (0.65 + rnd(i + 9) * 0.35);
    const half = 0.018 + rnd(i + 3) * 0.04;
    const g = x.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, 'rgba(255,250,215,0.95)');
    g.addColorStop(0.5, 'rgba(255,220,110,0.35)');
    g.addColorStop(1, 'rgba(255,190,60,0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(len, -len * Math.tan(half));
    x.lineTo(len, len * Math.tan(half));
    x.closePath();
    x.fill();
    x.restore();
  }
  return c;
}

/* ------------------------------------------------------------------ */
/* Classe principal                                                    */
/* ------------------------------------------------------------------ */

export class MillenniumChestAnimation {
  /**
   * @param {HTMLCanvasElement} canvas  O canvas define a área; dimensione-o via CSS.
   * @param {Partial<typeof DEFAULTS>} [options]
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opt = { ...DEFAULTS, ...options };
    this.state = 'loading';
    this.particles = [];
    this._raf = 0;
    this._last = 0;
    this._destroyed = false;
    this._completeResolvers = [];
    this._safe = { top: 0, bottom: 0 };

    this._resetValues();

    canvas.style.touchAction = 'none';
    canvas.style.userSelect = 'none';
    canvas.style.webkitTapHighlightColor = 'transparent';

    this._onDown = this._onDown.bind(this);
    this._onMove = this._onMove.bind(this);
    this._frame = this._frame.bind(this);

    /** Resolve quando as imagens estiverem carregadas e a animação pronta. */
    this.ready = this._load();
  }

  /* ---------- API pública ---------- */

  /** Dispara a sequência (equivale a tocar na caixa). Resolve quando o deck termina de subir. */
  play() {
    if (this.state !== 'idle') return Promise.resolve();
    this._setState('shaking');
    this.stateT = 0;
    this.phase = 0;
    // Opcional (presentes): a revelação só acontece depois que beforeBurst confirmar. Sem a opção nada muda.
    this._gate = this.opt.beforeBurst ? 'pending' : null;
    if (this._gate) {
      Promise.resolve().then(() => this.opt.beforeBurst()).then((ok) => ok === true, () => false).then((ok) => {
        if (this.state === 'shaking') this._gate = ok ? 'ok' : 'fail';
      });
    }
    return new Promise((res) => this._completeResolvers.push(res));
  }

  /**
   * Reserva faixas do canvas (px CSS) onde a caixa não pode ficar: `top` (título) e `bottom` (card de ações).
   * A caixa e o deck passam a caber inteiros no espaço livre entre as duas faixas.
   */
  setSafeArea({ top = 0, bottom = 0 } = {}) {
    const next = { top: Math.max(0, top), bottom: Math.max(0, bottom) };
    if (next.top === this._safe.top && next.bottom === this._safe.bottom) return;
    this._safe = next;
    if (this.sp) this._resize();
  }

  /** Volta ao estado inicial (caixa fechada aguardando toque). */
  reset() {
    this._resetValues();
    this.particles.length = 0;
    this._setState('idle');
  }

  destroy() {
    this._destroyed = true;
    cancelAnimationFrame(this._raf);
    this.canvas.removeEventListener('pointerdown', this._onDown);
    this.canvas.removeEventListener('pointermove', this._onMove);
    if (this._ro) this._ro.disconnect();
    else window.removeEventListener('resize', this._resizeHandler);
  }

  /* ---------- Inicialização ---------- */

  async _load() {
    const o = this.opt;
    const [closed, open, deck] = await Promise.all([
      loadImage(o.closedSrc, o.crossOrigin),
      loadImage(o.openSrc, o.crossOrigin),
      loadImage(o.deckSrc, o.crossOrigin),
    ]);
    if (this._destroyed) return;

    this.sp = {
      closed: buildSpriteSet(closed, { overlayColor: '#ffe6a0', glowColor: '#ffb81c' }),
      open: buildSpriteSet(open, { overlayColor: '#ffe6a0', glowColor: '#ffb81c' }),
      deck: buildSpriteSet(deck, { overlayColor: '#fff0c0', glowColor: '#ffc93c', glowPad: 0.35 }),
    };
    this.fxSp = {
      dot: makeDotSprite(),
      star: makeStarSprite(),
      raysA: makeRaysSprite(18, 1),
      raysB: makeRaysSprite(11, 2),
    };

    this._resize();
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(this.canvas);
    } else {
      this._resizeHandler = () => this._resize();
      window.addEventListener('resize', this._resizeHandler);
    }
    this.canvas.addEventListener('pointerdown', this._onDown);
    this.canvas.addEventListener('pointermove', this._onMove);

    this._setState('idle');
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._frame);
  }

  _resetValues() {
    this.time = 0;
    this.stateT = 0;
    this.phase = 0;
    this.burstT = 0;
    this.riseP = 0;
    this.floatT = 0;
    this.opened = false;
    this.popT = 0;
    this.sparkAcc = 0;
    this.idleAcc = 0;
    this.shake = { rot: 0, ox: 0, oy: 0, glow: 0 };
  }

  _setState(s) {
    if (this.state === s) return;
    this.state = s;
    if (this.opt.onStateChange) this.opt.onStateChange(s);
  }

  _resize() {
    const r = this.canvas.getBoundingClientRect();
    const w = r.width || this.canvas.width || 400;
    const h = r.height || this.canvas.height || 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.dpr = dpr;
    this.w = w; this.h = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);

    const o = this.opt, sp = this.sp, safe = this._safe;
    let Wc = Math.min(w * o.chestWidthRatio, h * 0.46) * o.chestScale;
    const cx = w / 2;
    let bottom = h * o.groundY;
    if (safe.top > 0 || safe.bottom > 0) {
      // Sem área reservada nada muda; com ela, a base nunca passa do card e a caixa (com o deck) cabe abaixo do título.
      bottom = Math.min(bottom, h - safe.bottom - SAFE_GAP);
      Wc = Math.min(Wc, Math.max(40, (bottom - safe.top - SAFE_GAP) / CHEST_EXTENT));
    }
    const closedH = Wc * sp.closed.h / sp.closed.w;
    const openH = Wc * sp.open.h / sp.open.w;
    const P = (f) => ({ x: cx - Wc / 2 + f[0] * Wc, y: bottom - openH + f[1] * openH });
    const pts = {
      L: P(o.opening.L), F: P(o.opening.F), R: P(o.opening.R),
      B: P(o.opening.B), Rb: P(o.opening.Rb),
      LT: P(o.beamTop.left), RT: P(o.beamTop.right),
    };
    this.L = {
      Wc, cx, bottom, closedH, openH, pts,
      cy: bottom - openH / 2,
      rimY: (pts.L.y + pts.F.y + pts.R.y) / 3,        // referência para o ponto final do deck
      rimLow: Math.max(pts.L.y, pts.F.y, pts.R.y),    // ponto mais baixo da borda (deck nasce abaixo dele)
      rimHigh: Math.min(pts.L.y, pts.F.y, pts.R.y),
      openX: (pts.L.x + pts.R.x) / 2,
    };
  }

  /** Recorta o que fica acima da borda frontal em "V" da abertura (a parede da frente cobre o resto). */
  _clipAboveRim(ctx) {
    const { L, F, R } = this.L.pts;
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(this.w + 10, -10);
    ctx.lineTo(this.w + 10, R.y);
    ctx.lineTo(R.x, R.y);
    ctx.lineTo(F.x, F.y);
    ctx.lineTo(L.x, L.y);
    ctx.lineTo(-10, L.y);
    ctx.closePath();
    ctx.clip();
  }

  /* ---------- Entrada ---------- */

  _local(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  _hit(p) {
    const { cx, Wc, bottom, closedH } = this.L;
    const m = Wc * 0.06;
    return p.x > cx - Wc / 2 - m && p.x < cx + Wc / 2 + m && p.y > bottom - closedH - m && p.y < bottom + m;
  }

  _onDown(e) {
    if (this.state !== 'idle') return;
    if (this._hit(this._local(e))) this.play();
  }

  _onMove(e) {
    this.canvas.style.cursor = this.state === 'idle' && this._hit(this._local(e)) ? 'pointer' : 'default';
  }

  /* ---------- Loop ---------- */

  _frame(now) {
    if (this._destroyed) return;
    const dt = Math.min(0.05, Math.max(0, (now - this._last) / 1000));
    this._last = now;
    this._update(dt);
    this._draw();
    this._raf = requestAnimationFrame(this._frame);
  }

  _emit(p) {
    if (this.particles.length >= this.opt.maxParticles) return;
    p.t = 0;
    p.max = p.life;
    p.rot = Math.random() * TAU;
    p.spin = (Math.random() - 0.5) * 4;
    p.seed = Math.random() * 100;
    p.g = p.g || 0;
    p.drag = p.drag || 0;
    this.particles.push(p);
  }

  _update(dt) {
    this.time += dt;
    const o = this.opt, { Wc, cx, bottom, closedH } = this.L;

    if (this.state === 'idle') {
      this.shake.glow = 0.05 + 0.05 * (0.5 + 0.5 * Math.sin(this.time * 2));
      this.shake.rot = 0; this.shake.ox = 0; this.shake.oy = 0;
      this.idleAcc += dt;
      if (this.idleAcc > 0.7) {
        this.idleAcc = 0;
        this._emit({
          x: cx + (Math.random() - 0.5) * Wc * 0.8, y: bottom - Math.random() * closedH,
          vx: 0, vy: -Wc * 0.05, life: 0.9, size: Wc * (0.05 + Math.random() * 0.04), star: true,
        });
      }
    }

    if (this.state === 'shaking') {
      this.stateT += dt;
      const p = clamp(this.stateT / o.shakeDuration);
      const freq = lerp(2.2, 19, easeInQuad(p));
      this.phase += freq * TAU * dt;
      const amp = lerp(0.012, 0.1, Math.pow(p, 1.4)); // radianos (~0.7° → ~5.7°)
      this.shake.rot = Math.sin(this.phase) * amp;
      this.shake.ox = Math.sin(this.phase * 0.5 + 1.3) * Wc * 0.012 * p;
      this.shake.oy = -Math.abs(Math.sin(this.phase)) * Wc * 0.012 * p;
      this.shake.glow = lerp(0.1, 1, easeInCubic(p));

      this.sparkAcc += dt * (8 + 130 * p);
      while (this.sparkAcc >= 1) {
        this.sparkAcc -= 1;
        const star = Math.random() < 0.5;
        this._emit({
          x: cx + (Math.random() - 0.5) * Wc, y: bottom - Math.random() * closedH,
          vx: (Math.random() - 0.5) * Wc * 0.3, vy: -Wc * (0.15 + Math.random() * 0.5),
          life: 0.5 + Math.random() * 0.6, size: Wc * (star ? 0.05 : 0.025) * (0.6 + p), star, drag: 0.8,
        });
      }
      if (this._gate === 'fail') this._abortShake();
      else if (p >= 1 && this._gate !== 'pending') this._startBurst();
    }

    if (this.state === 'burst' || this.state === 'floating') {
      this.burstT += dt;
      if (!this.opened && this.burstT >= o.swapAt) {
        this.opened = true;
        this.popT = 0;
      }
      if (this.opened) this.popT += dt;

      // tremor residual da caixa fechada some rápido durante a subida do branco
      const k = clamp(1 - this.burstT / 0.12);
      this.shake.rot = Math.sin(this.phase) * 0.1 * k;
      this.shake.ox = 0; this.shake.oy = 0;
      this.shake.glow = this.opened ? 1 - easeOutCubic(clamp((this.burstT - o.swapAt) / 0.9)) : 1;

      const dT = this.burstT - o.deckDelay;
      if (dT > 0) this.riseP = clamp(dT / o.riseDuration);

      if (this.state === 'burst' && this.riseP >= 1) {
        this._setState('floating');
        this.floatT = 0;
        if (o.onComplete) o.onComplete();
        this._completeResolvers.splice(0).forEach((r) => r());
      } else if (this.state === 'floating') {
        this.floatT += dt;
        // brilhos ao redor do deck
        this.sparkAcc += dt * 14;
        while (this.sparkAcc >= 1) {
          this.sparkAcc -= 1;
          const d = this._deckPose();
          this._emit({
            x: d.x + (Math.random() - 0.5) * d.w * 1.2, y: d.y + (Math.random() - 0.5) * d.h,
            vx: (Math.random() - 0.5) * Wc * 0.06, vy: -Wc * (0.08 + Math.random() * 0.12),
            life: 1.1 + Math.random() * 0.8, size: Wc * (0.04 + Math.random() * 0.05), star: Math.random() < 0.7,
          });
        }
      } else if (dT > 0 && this.riseP < 1) {
        // faíscas subindo junto com o deck
        this.sparkAcc += dt * 45;
        while (this.sparkAcc >= 1) {
          this.sparkAcc -= 1;
          this._emit({
            x: this.L.openX + (Math.random() - 0.5) * Wc * 0.45, y: this.L.rimY - Math.random() * Wc * 0.2,
            vx: (Math.random() - 0.5) * Wc * 0.25, vy: -Wc * (0.5 + Math.random() * 0.9),
            life: 0.7 + Math.random() * 0.6, size: Wc * (0.03 + Math.random() * 0.05), star: Math.random() < 0.5, drag: 1.2,
          });
        }
      }
    }

    // partículas
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      if (p.t >= p.max) { this.particles.splice(i, 1); continue; }
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp; p.vy *= damp;
      p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
  }

  /** beforeBurst recusou: volta à caixa fechada, libera quem aguardava play() e avisa onAbort. */
  _abortShake() {
    this._gate = null;
    const resolvers = this._completeResolvers.splice(0);
    this.reset();
    resolvers.forEach((res) => res());
    if (this.opt.onAbort) this.opt.onAbort();
  }

  _startBurst() {
    this._setState('burst');
    this.burstT = 0;
    this.riseP = 0;
    this.opened = false;
    const { Wc, cx, cy } = this.L;
    for (let i = 0; i < 120; i++) {
      const a = Math.random() * TAU;
      const sp = Wc * (0.7 + Math.random() * 2.8);
      const star = Math.random() < 0.4;
      this._emit({
        x: cx + Math.cos(a) * Wc * 0.1, y: cy + Math.sin(a) * Wc * 0.08,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.8 - Wc * 0.3,
        g: Wc * 1.2, drag: 1.8, life: 0.7 + Math.random() * 0.9,
        size: Wc * (star ? 0.05 + Math.random() * 0.09 : 0.02 + Math.random() * 0.04), star,
      });
    }
  }

  /* ---------- Pose do deck ---------- */

  _deckPose() {
    const o = this.opt, { Wc, rimY, rimLow, openX } = this.L, spr = this.sp.deck;
    const w = Wc * o.deckWidth, h = w * spr.h / spr.w;
    const startY = rimLow + h / 2 + 2;
    const endY = rimY - o.deckLift * Wc - h / 2;
    const p = this.riseP;
    const e = easeOutBack(p, 1.1);

    const amp = this.state === 'floating' ? easeInOutSine(clamp(this.floatT / 0.8)) : 0;
    const ft = this.floatT;
    const bob = Math.sin(ft * 1.7) * Wc * 0.024 * amp;
    const frot = Math.sin(ft * 0.9) * 0.04 * amp;
    const sx = 1 - 0.04 * (1 - Math.cos(ft * 0.9)) * 0.5 * amp * 2; // leve "giro" 3D

    const rot = -0.1 * (1 - easeOutCubic(p)) + frot;
    const scale = lerp(0.88, 1, easeOutCubic(p));
    return { x: openX, y: lerp(startY, endY, e) + bob, w, h, rot, scale, sx, rimY };
  }

  /* ---------- Desenho ---------- */

  _drawChest(kind, rot, ox, oy, scale, glow) {
    const ctx = this.ctx, { Wc, cx, bottom } = this.L, spr = this.sp[kind];
    const h = Wc * spr.h / spr.w;
    ctx.save();
    ctx.translate(cx + ox, bottom + oy);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    if (glow > 0.01) {
      ctx.globalCompositeOperation = 'lighter';
      const pad = spr.glowPad;
      for (let i = 0; i < 2; i++) {
        ctx.globalAlpha = clamp(glow * 0.8);
        ctx.drawImage(spr.glow, -Wc / 2 - Wc * pad, -h - h * pad, Wc * (1 + 2 * pad), h * (1 + 2 * pad));
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(spr.canvas, -Wc / 2, -h, Wc, h);
    if (glow > 0.01) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(glow * 0.85);
      ctx.drawImage(spr.sil, -Wc / 2, -h, Wc, h);
    }
    ctx.restore();
  }

  _drawDeck() {
    const ctx = this.ctx, spr = this.sp.deck, p = this.riseP, pose = this._deckPose();
    const pulse = this.state === 'floating' ? 0.5 + 0.5 * Math.sin(this.floatT * 2.4) : 0;
    const glow = (1 - easeOutCubic(p)) * 0.9 + 0.08 * pulse;
    const halo = (1 - p) * 0.5 + (this.state === 'floating' ? 0.28 + 0.1 * pulse : 0);

    ctx.save();
    // oclusão pela parede frontal enquanto o deck ainda está saindo da caixa
    if (pose.y + pose.h / 2 * pose.scale > this.L.rimHigh - 2) this._clipAboveRim(ctx);
    // halo radial atrás do deck
    ctx.globalCompositeOperation = 'lighter';
    const R = pose.w * 1.5;
    const g = ctx.createRadialGradient(pose.x, pose.y, 0, pose.x, pose.y, R);
    g.addColorStop(0, `rgba(255,236,150,${0.55 * halo})`);
    g.addColorStop(0.5, `rgba(255,200,70,${0.22 * halo})`);
    g.addColorStop(1, 'rgba(255,180,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(pose.x - R, pose.y - R, R * 2, R * 2);

    ctx.translate(pose.x, pose.y);
    ctx.rotate(pose.rot);
    ctx.scale(pose.sx * pose.scale, pose.scale);
    const pad = spr.glowPad;
    ctx.globalAlpha = clamp(halo + 0.1);
    ctx.drawImage(spr.glow, -pose.w / 2 - pose.w * pad, -pose.h / 2 - pose.h * pad, pose.w * (1 + 2 * pad), pose.h * (1 + 2 * pad));
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(spr.canvas, -pose.w / 2, -pose.h / 2, pose.w, pose.h);
    if (glow > 0.01) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(glow);
      ctx.drawImage(spr.sil, -pose.w / 2, -pose.h / 2, pose.w, pose.h);
    }
    ctx.restore();
  }

  _drawOpeningLight() {
    const ctx = this.ctx, { Wc, openX, pts } = this.L, p = this.riseP;
    const env = Math.pow(Math.sin(Math.PI * clamp(p)), 0.6);
    const rest = this.state === 'floating' ? 0.22 : 0;
    const a = Math.max(env, rest);
    if (a < 0.01) return;
    const { L, F, R, B, Rb, LT, RT } = pts;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1) brilho dentro da cavidade (polígono da abertura)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(L.x, L.y); ctx.lineTo(B.x, B.y); ctx.lineTo(Rb.x, Rb.y); ctx.lineTo(R.x, R.y); ctx.lineTo(F.x, F.y);
    ctx.closePath();
    ctx.clip();
    const cy = (B.y + F.y) / 2;
    const gr = Wc * 0.55;
    const cg = ctx.createRadialGradient(openX, cy, 0, openX, cy, gr);
    cg.addColorStop(0, `rgba(255,255,235,${0.95 * a})`);
    cg.addColorStop(0.45, `rgba(255,222,120,${0.6 * a})`);
    cg.addColorStop(1, `rgba(255,190,60,${0.25 * a})`);
    ctx.fillStyle = cg;
    ctx.fillRect(openX - gr, cy - gr, gr * 2, gr * 2);
    ctx.restore();

    // 2) cone de luz: nasce na abertura, laterais seguem o traço (L→LT e R→RT), cortado pela borda em V
    ctx.save();
    this._clipAboveRim(ctx);
    const H = Wc * 1.9;
    const kL = H / (L.y - LT.y), kR = H / (R.y - RT.y);
    const tl = { x: L.x + (LT.x - L.x) * kL, y: L.y - H };
    const tr = { x: R.x + (RT.x - R.x) * kR, y: R.y - H };
    const yBot = F.y + Wc * 0.1; // passa da borda; o clip em V faz o corte
    const lg = ctx.createLinearGradient(0, F.y, 0, tl.y);
    lg.addColorStop(0, `rgba(255,238,160,${0.26 * a})`);
    lg.addColorStop(0.6, `rgba(255,214,100,${0.1 * a})`);
    lg.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = lg;
    // camadas de largura decrescente => bordas suaves e núcleo mais forte
    for (let i = 0; i < 5; i++) {
      const k = 1 - i * 0.14;
      ctx.save();
      ctx.translate(openX, 0); ctx.scale(k, 1); ctx.translate(-openX, 0);
      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y);
      ctx.lineTo(R.x, yBot); ctx.lineTo(L.x, yBot);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();
  }

  _drawParticles() {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const k = p.t / p.max;
      let a = Math.min(1, p.t * 12) * Math.pow(1 - k, 1.2);
      let s = p.size * (1 - 0.4 * k);
      if (p.star) s *= 0.75 + 0.25 * Math.sin(p.t * 25 + p.seed);
      ctx.globalAlpha = clamp(a);
      if (p.star) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot * 0.25);
        ctx.drawImage(this.fxSp.star, -s, -s, s * 2, s * 2);
        ctx.restore();
      } else {
        ctx.drawImage(this.fxSp.dot, p.x - s, p.y - s, s * 2, s * 2);
      }
    }
    ctx.restore();
  }

  _drawBurstFx() {
    const ctx = this.ctx, { Wc, cx, cy } = this.L, o = this.opt, bt = this.burstT;

    // raios de luz
    const rayEnv = (bt < 0.18 ? bt / 0.18 : Math.pow(1 - clamp((bt - 0.18) / 1.1), 1.5));
    if (rayEnv > 0.01) {
      const R = Wc * 2.3;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(cx, cy);
      ctx.globalAlpha = clamp(rayEnv);
      ctx.rotate(bt * 0.5);
      ctx.drawImage(this.fxSp.raysA, -R, -R, R * 2, R * 2);
      ctx.rotate(-bt * 1.1);
      ctx.globalAlpha = clamp(rayEnv * 0.7);
      ctx.drawImage(this.fxSp.raysB, -R * 0.8, -R * 0.8, R * 1.6, R * 1.6);
      ctx.restore();
    }

    // anéis de choque
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 2; i++) {
      const t = clamp((bt - i * 0.1) / 0.8);
      if (t <= 0 || t >= 1) continue;
      const r = Wc * 0.2 + Wc * (1.7 - i * 0.4) * easeOutCubic(t);
      ctx.globalAlpha = (1 - t) * (i ? 0.6 : 1);
      ctx.lineWidth = lerp(Wc * 0.08, 2, t);
      ctx.strokeStyle = i ? 'rgba(255,215,110,1)' : 'rgba(255,248,215,1)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.8, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    // branco total (esconde a troca de imagem)
    const wa = bt < 0.12 ? Math.pow(bt / 0.12, 0.7)
      : bt < 0.22 ? 1
      : 1 - easeOutCubic(clamp((bt - 0.22) / 0.75));
    if (wa > 0.005) {
      const R = Wc * 1.15;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, `rgba(255,255,255,${wa})`);
      g.addColorStop(0.78, `rgba(255,252,235,${wa})`);
      g.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      if (o.screenFlash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255,240,190,${wa * o.screenFlash})`;
        ctx.fillRect(0, 0, this.w, this.h);
      }
      ctx.restore();
    }
  }

  _draw() {
    const ctx = this.ctx, { Wc, cx, bottom } = this.L;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.save();
    // impacto de câmera na explosão
    if (this.state === 'burst' || this.state === 'floating') {
      const env = Math.pow(Math.max(0, 1 - this.burstT / 0.5), 2) * Wc * 0.025;
      ctx.translate(Math.sin(this.burstT * 97) * env, Math.cos(this.burstT * 83) * env);
    }

    if (this.opt.groundShadow) {
      ctx.save();
      ctx.translate(cx, bottom + Wc * 0.015);
      ctx.scale(1, 0.16);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Wc * 0.62);
      g.addColorStop(0, 'rgba(0,0,0,0.38)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-Wc * 0.62, -Wc * 0.62, Wc * 1.24, Wc * 1.24);
      ctx.restore();
    }

    // halo de energia atrás da caixa durante a carga
    if (this.state === 'shaking' || (this.state === 'burst' && !this.opened)) {
      const gl = this.shake.glow;
      const R = Wc * (0.6 + gl * 0.5);
      const gy = bottom - this.L.closedH / 2;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(cx, gy, 0, cx, gy, R);
      g.addColorStop(0, `rgba(255,225,120,${0.5 * gl})`);
      g.addColorStop(1, 'rgba(255,190,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - R, gy - R, R * 2, R * 2);
      ctx.restore();
    }

    if (!this.opened) {
      const s = this.shake;
      const breathe = this.state === 'idle' ? 1 + 0.008 * Math.sin(this.time * 2) : 1 + s.glow * 0.03;
      this._drawChest('closed', s.rot, s.ox, s.oy, breathe, s.glow);
    } else {
      const pop = 1 + 0.045 * (1 - easeOutCubic(clamp(this.popT / 0.5)));
      this._drawChest('open', 0, 0, 0, pop, this.shake.glow);
      if (this.riseP > 0) {
        this._drawOpeningLight();
        this._drawDeck();
      }
    }

    if (this.state === 'burst' || this.state === 'floating') this._drawBurstFx();
    this._drawParticles();
    ctx.restore();
  }
}

export default MillenniumChestAnimation;
