export interface FusionPreviewEligibility {
  hasFusion: boolean;
  fallbackPlay: boolean;
  resultKind?: string;
  handCardCount: number;
  hasFieldMaterial: boolean;
  blockedByFullField: boolean;
}

export interface FusionResultPreview {
  hasFusion: boolean;
  fallbackPlay: boolean;
  resultCardId?: number;
  resultIsFusionMonster: boolean;
  lastFusionOutput?: number;
}

/** Só a carta produzida pela fusão recebe a textura Fusion, nunca o fallback sobrevivente. */
export function isSuccessfulFusionResult({
  hasFusion,
  fallbackPlay,
  resultCardId,
  resultIsFusionMonster,
  lastFusionOutput,
}: FusionResultPreview): boolean {
  if (!hasFusion || fallbackPlay || resultCardId === undefined) return false;
  return resultIsFusionMonster || lastFusionOutput === resultCardId;
}

/**
 * Fusões válidas mantêm a prévia existente; falhas exibem a última carta
 * selecionada de qualquer tipo antes que o jogador confirme a jogada.
 */
export function canPreviewFusionResult({
  hasFusion,
  fallbackPlay,
  resultKind,
  handCardCount,
  hasFieldMaterial,
  blockedByFullField,
}: FusionPreviewEligibility): boolean {
  if (!resultKind || blockedByFullField) return false;
  if (fallbackPlay) {
    return handCardCount >= 2 || hasFieldMaterial;
  }
  return hasFusion && handCardCount >= 2 && !hasFieldMaterial;
}
