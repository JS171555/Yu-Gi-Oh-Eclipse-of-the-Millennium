/**
 * Configuração da animação do templo.
 * Coordenadas em pixels da arte original (1363 × 736). Imagens de outra resolução com a mesma
 * proporção continuam alinhadas (o código escala por largura/REF_W).
 */

export const REF_W = 1363;
export const REF_H = 736;

/** Margem extra para a luz "vazar" para fora da arte. */
export const PAD = 80;

export interface Pt { x: number; y: number }

/** Vão da porta (interior da moldura). Tudo dentro dele é redesenhado pela animação. */
export const DOORWAY = { x0: 671, y0: 315, x1: 789, y1: 541 } as const;
export const SEAM_X = 730;

export const ANCHORS = {
  door: { x: 730, y: 428 },
  /** emblema alado (triângulo com olho) sobre a porta */
  emblem: { x: 730, y: 278, r: 34 },
  floorY: 541,
} as const;

export interface TorchDef {
  /** centro da boca do braseiro */
  x: number;
  y: number;
  /** meia-largura da base da chama / altura total (px de arte) */
  w: number;
  h: number;
  seed: number;
  /** instante (0..1 da sequência) em que acende */
  start: number;
}
export const TORCHES: ReadonlyArray<TorchDef> = [
  { x: 316, y: 408, w: 50, h: 150, seed: 1.3, start: 0.05 },
  { x: 1133, y: 408, w: 48, h: 150, seed: 4.1, start: 0.12 },
];

/** Regiões das chamas "assadas" na arte original (removidas em memória) e borda dos pilares. */
export const FLAME_BOXES = {
  left: { x0: 262, y0: 228, x1: 368, y1: 410, mirrorAt: 366 },
  right: { x0: 1085, y0: 240, x1: 1202, y1: 410, mirrorAt: 1095 },
} as const;

/** Retângulos excluídos do contorno/hit-test (palmeiras, arbustos, pedras soltas). */
export const EXCLUDE: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 0, 275, 548], [0, 0, 240, 572], [0, 0, 172, 736],
  [1196, 0, 1363, 548], [1216, 0, 1363, 736],
];

export interface StarDef { x: number; y: number; size: number; phase: number; speed: number }
export const STARS: ReadonlyArray<StarDef> = [
  { x: 727, y: 211, size: 13, phase: 0.0, speed: 2.1 },
  { x: 730, y: 282, size: 12, phase: 1.7, speed: 2.5 },
  { x: 425, y: 100, size: 12, phase: 3.1, speed: 1.9 },
  { x: 530, y: 100, size: 12, phase: 4.4, speed: 2.3 },
  { x: 932, y: 93, size: 12, phase: 2.2, speed: 2.0 },
  { x: 1033, y: 96, size: 12, phase: 5.0, speed: 2.4 },
  { x: 524, y: 330, size: 10, phase: 0.9, speed: 1.8 },
  { x: 940, y: 350, size: 10, phase: 3.8, speed: 2.2 },
];

export const PALETTE = {
  gold: [255, 196, 72] as const,
  hot: [255, 238, 170] as const,
  amber: [255, 140, 30] as const,
  deep: [200, 90, 10] as const,
} as const;

export const TIMING = {
  activateMs: 3200,
  deactivateMs: 1400,
  openDeg: 70,
  pulse: 3.0,
  sheenPeriod: 6,
} as const;
