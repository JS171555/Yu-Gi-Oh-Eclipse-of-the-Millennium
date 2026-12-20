import { DOORWAY, EXCLUDE, FLAME_BOXES, REF_W, SEAM_X } from './config';
import { clamp, mulberry32 } from './math';

export interface LeafTex {
  off: HTMLCanvasElement;
  lit: HTMLCanvasElement;
  /** retângulo da folha em unid. de referência */
  x: number; y: number; w: number; h: number;
}

/**
 * Camadas derivadas da arte ORIGINAL (o arquivo nunca é alterado):
 *  - frameOff/frameLit : templo sem chamas pintadas e sem o miolo da porta (apagado / acesa)
 *  - leafL/leafR       : folhas da porta (geradas por código, no estilo da pedra/bronze da arte)
 *  - mask / rim        : silhueta do templo e halo do contorno
 */
export interface TempleLayers {
  frameOff: HTMLCanvasElement;
  frameLit: HTMLCanvasElement;
  leafL: LeafTex;
  leafR: LeafTex;
  mask: HTMLCanvasElement;
  maskAlpha: Uint8Array;
  rim: HTMLCanvasElement;
  rimMargin: number;
  w: number; h: number; k: number;
}

const MAX_LAYER_W = 1000;
export type ImageSource = HTMLImageElement | ImageBitmap;
const ctxOpts = { willReadFrequently: true } as CanvasRenderingContext2DSettings;

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** Borda externa (esq.) do pilar esquerdo e (dir.) do pilar direito, por altura. */
const edgeLeft = (y: number) => (y <= 302 ? 355 - (y - 220) * 0.183 : y <= 327 ? 340 - (y - 302) * 0.2 : 335 - (y - 327) * 0.05);
const edgeRight = (y: number) => (y <= 320 ? 1100 + (y - 220) * 0.12 : 1112 - (y - 320) * 0.1);

/** Remove as chamas pintadas (e o halo): sobre o fundo vira transparente; sobre a pedra, repõe textura espelhada. */
function removeFlames(c: HTMLCanvasElement, k: number): void {
  const ctx = c.getContext('2d', ctxOpts)!;
  const w = c.width, h = c.height;
  let img: ImageData;
  try { img = ctx.getImageData(0, 0, w, h); } catch { return; }
  const src = new Uint8ClampedArray(img.data);
  const d = img.data;
  const run = (b: { x0: number; y0: number; x1: number; y1: number; mirrorAt: number }, left: boolean) => {
    for (let y = Math.floor(b.y0 * k); y <= Math.ceil(b.y1 * k); y++)
      for (let x = Math.floor(b.x0 * k); x <= Math.ceil(b.x1 * k); x++) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const rx = x / k, ry = y / k;
        const p = (y * w + x) * 4;
        const inside = left ? rx >= edgeLeft(ry) : rx <= edgeRight(ry);
        if (inside) {
          const mx = Math.round((left ? 2 * b.mirrorAt - rx : 2 * b.mirrorAt - rx) * k);
          if (mx < 0 || mx >= w) continue;
          const q = (y * w + mx) * 4;
          // só repõe onde há chama/brilho por cima da pedra (zona de sobreposição)
          if (left ? rx <= b.mirrorAt : rx >= b.mirrorAt) { d[p] = src[q]; d[p + 1] = src[q + 1]; d[p + 2] = src[q + 2]; d[p + 3] = src[q + 3]; }
        } else {
          const r = src[p], g = src[p + 1], bl = src[p + 2], a = src[p + 3];
          const lum = 0.299 * r + 0.587 * g + 0.114 * bl;
          if (a < 250 || (r > 170 && r - bl > 60 && g > 40) || lum > 190) d[p + 3] = 0;
        }
      }
  };
  run(FLAME_BOXES.left, true);
  run(FLAME_BOXES.right, false);
  ctx.putImageData(img, 0, 0);
}

function clearDoorway(src: HTMLCanvasElement, k: number): HTMLCanvasElement {
  const c = makeCanvas(src.width, src.height);
  const x = c.getContext('2d', ctxOpts)!;
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'destination-out';
  x.fillStyle = '#000';
  x.fillRect(DOORWAY.x0 * k, DOORWAY.y0 * k, (DOORWAY.x1 - DOORWAY.x0) * k, (DOORWAY.y1 - DOORWAY.y0) * k);
  return c;
}

/** Escurece a arte: "templo apagado" (sem brilho laranja/dourado vivo). */
function deriveOff(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width, h = src.height;
  const out = makeCanvas(w, h);
  const oc = out.getContext('2d', ctxOpts)!;
  oc.drawImage(src, 0, 0);
  let img: ImageData;
  try { img = oc.getImageData(0, 0, w, h); } catch {
    oc.globalCompositeOperation = 'source-atop';
    oc.fillStyle = 'rgba(10,8,20,0.68)';
    oc.fillRect(0, 0, w, h);
    return out;
  }
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const glow = clamp((lum - 120) / 90) * clamp((sat - 90) / 90);
    const f = 0.34 * (1 - glow * 0.55);
    const base = lum * (0.5 + 0.2 * glow);
    d[i] = (r * 0.5 + base) * f * 0.92;
    d[i + 1] = (g * 0.5 + base) * f * 0.95;
    d[i + 2] = (b * 0.5 + base) * f * 1.12 + 3;
  }
  oc.putImageData(img, 0, 0);
  return out;
}

/** Folha da porta em bronze/pedra com moldura, cartuchos e glifos. `lit` acrescenta o brilho dourado dos glifos. */
function makeLeaf(side: 'L' | 'R', lit: boolean, k: number): HTMLCanvasElement {
  const W = SEAM_X - DOORWAY.x0 + 1.5; // leve sobreposição no friso
  const H = DOORWAY.y1 - DOORWAY.y0;
  const c = makeCanvas(W * k, H * k);
  const x = c.getContext('2d')!;
  x.scale(k, k);
  const rnd = mulberry32(side === 'L' ? 11 : 29);
  const hinge = side === 'L' ? 0 : W; // lado da dobradiça (jamba)

  const base = x.createLinearGradient(0, 0, W, 0);
  const a = lit ? [92, 58, 28] : [40, 26, 15];
  const b = lit ? [64, 38, 18] : [26, 16, 9];
  base.addColorStop(side === 'L' ? 0 : 1, `rgb(${a})`);
  base.addColorStop(side === 'L' ? 1 : 0, `rgb(${b})`);
  x.fillStyle = base;
  x.fillRect(0, 0, W, H);
  // granulado de pedra
  for (let i = 0; i < 260; i++) {
    x.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.12)' : `rgba(255,200,120,${lit ? 0.07 : 0.03})`;
    x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  // moldura chanfrada
  x.lineWidth = 3;
  x.strokeStyle = lit ? 'rgba(210,150,60,0.75)' : 'rgba(70,46,22,0.9)';
  x.strokeRect(2, 2, W - 4, H - 4);
  x.lineWidth = 1.6;
  x.strokeStyle = 'rgba(10,5,0,0.8)';
  x.strokeRect(8, 8, W - 16, H - 16);

  // cartuchos com glifos
  const glyph = lit ? 'rgba(255,196,80,0.95)' : 'rgba(18,10,4,0.85)';
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const cy = 16 + r * ((H - 32) / rows);
    const ch = (H - 32) / rows - 8;
    x.lineWidth = 1.4;
    x.strokeStyle = lit ? 'rgba(180,120,40,0.8)' : 'rgba(10,5,0,0.7)';
    x.strokeRect(14, cy, W - 28, ch);
    x.strokeStyle = glyph;
    x.fillStyle = glyph;
    x.lineWidth = 1.5;
    for (let g = 0; g < 4; g++) {
      const gx = 20 + rnd() * (W - 40);
      const gy = cy + 6 + (g / 4) * (ch - 12) + rnd() * 3;
      const kind = (rnd() * 4) | 0;
      x.beginPath();
      if (kind === 0) { x.arc(gx, gy, 3 + rnd() * 2, 0, Math.PI * 2); x.stroke(); }
      else if (kind === 1) { x.moveTo(gx - 4, gy); x.lineTo(gx + 4, gy); x.moveTo(gx, gy - 4); x.lineTo(gx, gy + 5); x.stroke(); }
      else if (kind === 2) { x.ellipse(gx, gy, 5, 2.4, 0, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(gx, gy, 1, 0, 7); x.fill(); }
      else { x.moveTo(gx - 4, gy + 3); x.quadraticCurveTo(gx, gy - 5, gx + 4, gy + 3); x.stroke(); }
    }
  }
  // dobradiças
  x.fillStyle = lit ? 'rgba(235,170,60,0.9)' : 'rgba(30,20,10,0.9)';
  for (const hy of [30, H / 2, H - 30]) x.fillRect(hinge === 0 ? 0 : W - 5, hy - 8, 5, 16);
  // friso central
  x.fillStyle = lit ? 'rgba(255,214,120,0.95)' : 'rgba(20,12,5,0.9)';
  x.fillRect(side === 'L' ? W - 2.5 : 0, 0, 2.5, H);
  return c;
}

export function buildLayers(image: ImageSource): TempleLayers {
  const iw = (image as HTMLImageElement).naturalWidth || image.width;
  const ih = (image as HTMLImageElement).naturalHeight || image.height;
  const s = Math.min(1, MAX_LAYER_W / iw);
  const w = Math.round(iw * s);
  const h = Math.round(ih * s);
  const k = w / REF_W;

  const clean = makeCanvas(w, h);
  clean.getContext('2d', ctxOpts)!.drawImage(image, 0, 0, w, h);
  removeFlames(clean, k);

  const frameLit = clearDoorway(clean, k);
  const frameOff = deriveOff(frameLit);

  const lw = SEAM_X - DOORWAY.x0 + 1.5;
  const lh = DOORWAY.y1 - DOORWAY.y0;
  const leafL: LeafTex = { off: makeLeaf('L', false, k), lit: makeLeaf('L', true, k), x: DOORWAY.x0, y: DOORWAY.y0, w: lw, h: lh };
  const leafR: LeafTex = { off: makeLeaf('R', false, k), lit: makeLeaf('R', true, k), x: SEAM_X - 1.5 + 0, y: DOORWAY.y0, w: lw, h: lh };

  // máscara: arte limpa + vão da porta preenchido − palmeiras/arbustos/pedras soltas
  const mask = makeCanvas(w, h);
  const mc = mask.getContext('2d', ctxOpts)!;
  mc.drawImage(clean, 0, 0);
  mc.fillStyle = '#fff';
  mc.fillRect(DOORWAY.x0 * k, DOORWAY.y0 * k, (DOORWAY.x1 - DOORWAY.x0) * k, (DOORWAY.y1 - DOORWAY.y0) * k);
  mc.globalCompositeOperation = 'destination-out';
  for (const [x0, y0, x1, y1] of EXCLUDE) mc.fillRect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k);
  mc.globalCompositeOperation = 'source-in';
  mc.fillStyle = '#fff';
  mc.fillRect(0, 0, w, h);
  mc.globalCompositeOperation = 'source-over';

  const maskAlpha = new Uint8Array(w * h);
  try {
    const md = mc.getImageData(0, 0, w, h).data;
    for (let i = 0; i < w * h; i++) maskAlpha[i] = md[i * 4 + 3];
  } catch { /* sem hit-test fino (CORS) */ }

  const { rim, margin } = buildRim(mask, w, h, k);
  return { frameOff, frameLit, leafL, leafR, mask, maskAlpha, rim, rimMargin: margin, w, h, k };
}

/** Halo do contorno (externo difuso + borda interna fina) via shadowBlur — funciona no Safari/WebView. */
function buildRim(mask: HTMLCanvasElement, w: number, h: number, k: number) {
  const m = Math.ceil(30 * k);
  const rw = w + 2 * m, rh = h + 2 * m, far = rw + 400;
  const rim = makeCanvas(rw, rh);
  const rc = rim.getContext('2d')!;
  const shadowOnly = (c: CanvasRenderingContext2D, img: CanvasImageSource, x: number, y: number, blur: number, passes: number) => {
    c.save();
    c.shadowColor = '#fff';
    c.shadowBlur = blur;
    c.shadowOffsetX = far;
    for (let i = 0; i < passes; i++) c.drawImage(img, x - far, y);
    c.restore();
  };
  shadowOnly(rc, mask, m, m, 22 * k, 2);
  rc.globalCompositeOperation = 'destination-out';
  rc.drawImage(mask, m, m);

  const inv = makeCanvas(rw, rh);
  const ic = inv.getContext('2d')!;
  ic.fillStyle = '#fff';
  ic.fillRect(0, 0, rw, rh);
  ic.globalCompositeOperation = 'destination-out';
  ic.drawImage(mask, m, m);
  const inner = makeCanvas(rw, rh);
  const nc = inner.getContext('2d')!;
  shadowOnly(nc, inv, 0, 0, 9 * k, 2);
  nc.globalCompositeOperation = 'destination-in';
  nc.drawImage(mask, m, m);
  rc.globalCompositeOperation = 'source-over';
  rc.drawImage(inner, 0, 0);
  return { rim, margin: m };
}

export const REF_WIDTH = REF_W;
