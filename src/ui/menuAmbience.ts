/** Geometria e parâmetros da animação ambiente do salão do menu (coordenadas da arte original 1230×1278). */
export const HALL_ART = { width: 1230, height: 1278 } as const;
/** Mesmo alinhamento vertical do `background-position` da arte no CSS. */
export const HALL_FOCUS_Y = 0.4;

export const HALL_FLAMES = [
  { x: 362, y: 752, size: 1 },
  { x: 866, y: 752, size: 1 },
  { x: 86, y: 1046, size: 1.15 },
  { x: 1140, y: 1046, size: 1.15 },
] as const;
export const HALL_EYE = { x: 620, y: 520 } as const;
export const HALL_BEAM_TOP = { x: 612, y: -20 } as const;

/** Reproduz o `background-size: cover` da arte para alinhar os efeitos à imagem em qualquer tela. */
export function coverTransform(viewWidth: number, viewHeight: number) {
  const scale = Math.max(viewWidth / HALL_ART.width, viewHeight / HALL_ART.height);
  return {
    scale,
    offsetX: (viewWidth - HALL_ART.width * scale) / 2,
    offsetY: (viewHeight - HALL_ART.height * scale) * HALL_FOCUS_Y,
  };
}

/** Oscilação suave e não repetitiva (soma de senoides incomensuráveis), sempre em [0, 1]. */
export function flicker(time: number, seed: number): number {
  const v = Math.sin(time * 7.3 + seed * 11.7) * 0.5 + Math.sin(time * 12.9 + seed * 5.1) * 0.3 + Math.sin(time * 3.1 + seed * 2.3) * 0.2;
  return (v + 1) / 2;
}
