import { describe, expect, it } from 'vitest';
import { canPreviewFusionResult } from '../ui/fusionPreview';

describe('prévia da falha de fusão', () => {
  it('preserva a prévia normal de fusões válidas', () => {
    expect(canPreviewFusionResult({
      hasFusion: true,
      fallbackPlay: false,
      resultKind: 'monster',
      handCardCount: 2,
      hasFieldMaterial: false,
      blockedByFullField: false,
    })).toBe(true);
  });

  it('permite pré-visualizar o monstro resultante de uma falha antes de invocá-lo', () => {
    expect(canPreviewFusionResult({
      hasFusion: false,
      fallbackPlay: true,
      resultKind: 'monster',
      handCardCount: 2,
      hasFieldMaterial: false,
      blockedByFullField: false,
    })).toBe(true);
  });

  it('permite a mesma prévia quando o material descartado começa no campo', () => {
    expect(canPreviewFusionResult({
      hasFusion: false,
      fallbackPlay: true,
      resultKind: 'monster',
      handCardCount: 1,
      hasFieldMaterial: true,
      blockedByFullField: false,
    })).toBe(true);
  });

  it('não exige escolha de campo para fallbacks cujo resultado não é monstro nem quando não há espaço', () => {
    const base = {
      hasFusion: false,
      fallbackPlay: true,
      handCardCount: 2,
      hasFieldMaterial: false,
      blockedByFullField: false,
    };
    expect(canPreviewFusionResult({ ...base, resultKind: 'magic' })).toBe(false);
    expect(canPreviewFusionResult({ ...base, resultKind: 'monster', blockedByFullField: true })).toBe(false);
  });
});
