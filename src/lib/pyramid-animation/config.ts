/**
 * Configuração da animação da pirâmide.
 *
 * Todas as coordenadas estão em "unidades de referência" da arte original
 * (229 × 243 px). Se a imagem for entregue em resolução maior, a proporção é
 * a mesma e tudo continua alinhado (o código escala por `largura / REF_W`).
 */

export const REF_W = 229;
export const REF_H = 243;

/** Margem extra (em unidades de referência) para o brilho "vazar" para fora da arte. */
export const PAD = 22;

export interface Pt {
  x: number;
  y: number;
}

const fromBig = (pts: ReadonlyArray<readonly [number, number]>): Pt[] =>
  pts.map(([x, y]) => ({ x: x / 3, y: y / 3 }));

/** Silhueta da estrutura (pirâmide + base), sem palmeiras, céu ou cristal. */
export const SILHOUETTE: ReadonlyArray<Pt> = fromBig([
  [324, 266], [376, 266], [410, 310], [545, 468], [625, 470], [630, 498],
  [665, 522], [600, 542], [565, 570], [430, 598], [310, 607], [210, 595],
  [150, 588], [150, 568], [40, 550], [62, 505], [100, 490], [165, 488],
  [200, 445], [250, 385], [285, 312], [290, 300],
]);

export const ANCHORS = {
  crystal: { x: 115.7, y: 61.5 },
  apex: { x: 116.5, y: 85 },
  center: { x: 116, y: 132 },
  door: { x: 103, y: 158 },
  doorBase: { x: 103, y: 172 },
} as const;

/** Região (unid. de referência) onde procurar a porta comparando as duas artes. */
export const DOOR_BOX = { x0: 88, y0: 134, x1: 120, y1: 176 } as const;

/** Feixe de luz da porta sobre a escada (polígono em unid. de referência), conforme marcado. */
export const BEAM: ReadonlyArray<Pt> = [
  { x: 96.9, y: 170 }, { x: 111.5, y: 171 }, { x: 93.6, y: 200.2 }, { x: 66.7, y: 199.5 },
];

export interface StarDef {
  x: number;
  y: number;
  size: number;
  color: readonly [number, number, number];
  phase: number;
  speed: number;
}

/** Estrelinhas da arte original: ganham cintilação quando ativo. */
export const STARS: ReadonlyArray<StarDef> = [
  { x: 153, y: 63, size: 5.2, color: [255, 226, 122], phase: 0.0, speed: 2.1 },
  { x: 142, y: 75, size: 4.2, color: [255, 176, 255], phase: 1.7, speed: 2.6 },
  { x: 153, y: 90, size: 4.6, color: [255, 160, 245], phase: 3.1, speed: 1.9 },
  { x: 79, y: 94, size: 4.8, color: [255, 226, 122], phase: 4.4, speed: 2.3 },
];

export const PALETTE = {
  /** Rampa de cores das facetas do cristal (escuro → brilho). */
  crystalRamp: [
    [0.0, [43, 15, 85]],
    [0.35, [107, 43, 192]],
    [0.65, [176, 92, 245]],
    [0.85, [219, 162, 255]],
    [1.0, [248, 228, 255]],
  ] as ReadonlyArray<readonly [number, readonly [number, number, number]]>,
  glow: [190, 100, 255] as const,
  glowSoft: [150, 70, 235] as const,
  glowHot: [240, 200, 255] as const,
} as const;

export const TIMING = {
  /** Duração (ms) do acendimento: porta → contorno → cristal. */
  activateMs: 1700,
  /** Duração (ms) do apagamento (mais rápido, reverso). */
  deactivateMs: 850,
  /** Velocidade de giro do cristal (rad/s). */
  spin: 1.15,
  /** Período do pulso de "respiração" da luz (s). */
  pulse: 2.6,
  /** Intervalo entre ondas de choque emitidas pelo cristal (s). */
  shockwave: 2.8,
} as const;
