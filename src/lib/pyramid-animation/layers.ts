import { DOOR_BOX, REF_W, SILHOUETTE } from './config';
import { clamp } from './math';

/**
 * Camadas usadas pela animação, derivadas das DUAS artes originais
 * (pirâmide apagada e pirâmide acesa). Os arquivos nunca são modificados:
 * o fundo preto do JPG é convertido em transparência apenas em memória.
 *
 *  - off  : arte apagada
 *  - lit  : arte acesa (porta brilhando, pedras iluminadas)
 *  - mask : silhueta da estrutura (usada para luz e contorno)
 *  - rim  : halo interno + externo da silhueta (base do contorno mágico)
 */
export interface PyramidLayers {
  off: HTMLCanvasElement;
  lit: HTMLCanvasElement;
  mask: HTMLCanvasElement;
  rim: HTMLCanvasElement;
  /** forma exata da porta (onde a arte acesa brilha e a apagada não) */
  door: HTMLCanvasElement;
  /** tamanho das camadas em px */
  w: number;
  h: number;
  /** px de camada por unidade de referência */
  k: number;
  /** margem (px) acrescentada em volta da camada `rim` */
  rimMargin: number;
}

/** Limita a resolução interna: em telas de mapa não vale processar a arte inteira. */
const MAX_LAYER_W = 720;

export type ImageSource = HTMLImageElement | ImageBitmap;

export interface PyramidImages {
  /** arte da pirâmide apagada */
  off: ImageSource;
  /** arte da pirâmide acesa */
  lit: ImageSource;
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

const ctxOpts = { willReadFrequently: true } as CanvasRenderingContext2DSettings;

/** Fundo preto → transparente (por brilho). Retorna false se não puder ler pixels (CORS). */
function keyBlack(c: HTMLCanvasElement): boolean {
  const ctx = c.getContext('2d', ctxOpts)!;
  let img: ImageData;
  try {
    img = ctx.getImageData(0, 0, c.width, c.height);
  } catch {
    return false;
  }
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const m = Math.max(d[i], d[i + 1], d[i + 2]);
    // fundo é ~preto puro (≤2); palmeiras escuras (≥8) precisam ficar opacas
    d[i + 3] = m >= 7 ? 255 : m <= 2 ? 0 : ((m - 2) / 5) * 255;
  }
  ctx.putImageData(img, 0, 0);
  return true;
}

function toLayer(img: ImageSource, w: number, h: number): HTMLCanvasElement {
  const c = makeCanvas(w, h);
  c.getContext('2d', ctxOpts)!.drawImage(img, 0, 0, w, h);
  return c;
}

export function buildLayers(images: PyramidImages): PyramidLayers {
  const { off: offImg, lit: litImg } = images;
  const iw = (offImg as HTMLImageElement).naturalWidth || offImg.width;
  const ih = (offImg as HTMLImageElement).naturalHeight || offImg.height;
  const s = Math.min(1, MAX_LAYER_W / iw);
  const w = Math.round(iw * s);
  const h = Math.round(ih * s);
  const k = w / REF_W;

  const off = toLayer(offImg, w, h);
  const lit = toLayer(litImg, w, h);
  const okOff = keyBlack(off);
  const okLit = keyBlack(lit);
  if (!okOff || !okLit) console.warn('[PyramidAnimation] Sem acesso aos pixels (CORS): fundo preto mantido.');

  // Máscara da estrutura = silhueta poligonal (alargada nas bordas, para não cortar o brilho
  // por dentro da pedra) ∩ pixels opacos da arte. Palmeiras (roxo escuro) ficam de fora.
  const GROW = 5 * k;
  const poly = makeCanvas(w, h);
  const grow = makeCanvas(w, h);
  for (const [c, g] of [[poly, 0], [grow, GROW]] as const) {
    const x = c.getContext('2d', ctxOpts)!;
    x.beginPath();
    SILHOUETTE.forEach((p, i) => (i ? x.lineTo(p.x * k, p.y * k) : x.moveTo(p.x * k, p.y * k)));
    x.closePath();
    x.fillStyle = '#fff';
    x.fill();
    if (g) { x.lineJoin = 'round'; x.lineWidth = g * 2; x.strokeStyle = '#fff'; x.stroke(); }
  }
  const mask = makeCanvas(w, h);
  const mc = mask.getContext('2d', ctxOpts)!;
  const door = makeCanvas(w, h);
  try {
    const od = off.getContext('2d', ctxOpts)!.getImageData(0, 0, w, h);
    const ld = lit.getContext('2d', ctxOpts)!.getImageData(0, 0, w, h);
    const pd = poly.getContext('2d', ctxOpts)!.getImageData(0, 0, w, h).data;
    const gd = grow.getContext('2d', ctxOpts)!.getImageData(0, 0, w, h).data;
    const md = mc.createImageData(w, h);
    const dc = door.getContext('2d', ctxOpts)!;
    const dd = dc.createImageData(w, h);
    const dx0 = Math.floor(DOOR_BOX.x0 * k), dx1 = Math.ceil(DOOR_BOX.x1 * k);
    const dy0 = Math.floor(DOOR_BOX.y0 * k), dy1 = Math.ceil(DOOR_BOX.y1 * k);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4;
        const a = od.data[p + 3];
        const r = od.data[p], b = od.data[p + 2];
        const palm = b >= r * 0.92; // roxo escuro das palmeiras (pedra é marrom: r > b)
        const inside = pd[p] > 127 ? a : gd[p] > 127 && !palm ? a : 0;
        md.data[p] = md.data[p + 1] = md.data[p + 2] = 255;
        md.data[p + 3] = inside;
        if (x >= dx0 && x <= dx1 && y >= dy0 && y <= dy1) {
          const diff = ld.data[p + 2] - od.data[p + 2];
          const bright = ld.data[p + 2] > 150 && ld.data[p] > 110;
          const v = bright ? clamp((diff - 50) / 50) : 0;
          dd.data[p] = dd.data[p + 1] = dd.data[p + 2] = 255;
          dd.data[p + 3] = v * 255;
        }
      }
    mc.putImageData(md, 0, 0);
    dc.putImageData(dd, 0, 0);
  } catch {
    mc.drawImage(off, 0, 0);
    mc.globalCompositeOperation = 'destination-in';
    mc.drawImage(grow, 0, 0);
    mc.globalCompositeOperation = 'source-over';
  }

  const { rim, margin } = buildRim(mask, w, h, k);
  return { off, lit, mask, rim, door, w, h, k, rimMargin: margin };
}

/**
 * Halo do contorno: brilho externo (difuso) + borda interna (fina).
 * Usa o truque do shadowBlur (funciona em todos os navegadores, inclusive Safari/WebView,
 * onde `ctx.filter` não existe).
 */
function buildRim(mask: HTMLCanvasElement, w: number, h: number, k: number) {
  const m = Math.ceil(12 * k);
  const rw = w + 2 * m;
  const rh = h + 2 * m;
  const far = rw + 400;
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

  shadowOnly(rc, mask, m, m, 8 * k, 2);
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
  shadowOnly(nc, inv, 0, 0, 3.2 * k, 2);
  nc.globalCompositeOperation = 'destination-in';
  nc.drawImage(mask, m, m);

  rc.globalCompositeOperation = 'source-over';
  rc.drawImage(inner, 0, 0);
  return { rim, margin: m };
}

export { clamp };
