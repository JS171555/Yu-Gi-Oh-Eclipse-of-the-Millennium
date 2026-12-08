export interface FusionPreviewEligibility {
  hasFusion: boolean;
  fallbackPlay: boolean;
  resultKind?: string;
  handCardCount: number;
  hasFieldMaterial: boolean;
  blockedByFullField: boolean;
}

/**
 * Fusões válidas mantêm a prévia existente; falhas entram nela apenas quando
 * terminam em um monstro que ainda pode ser posicionado pelo jogador.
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
    return resultKind === 'monster' && (handCardCount >= 2 || hasFieldMaterial);
  }
  return hasFusion && handCardCount >= 2 && !hasFieldMaterial;
}
