export interface FusionPreviewEligibility {
  hasFusion: boolean;
  fallbackPlay: boolean;
  resultKind?: string;
  handCardCount: number;
  hasFieldMaterial: boolean;
  blockedByFullField: boolean;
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
