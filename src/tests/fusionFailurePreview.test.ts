import { describe, expect, it } from 'vitest';
import { canPreviewFusionResult, isSuccessfulFusionResult } from '../ui/fusionPreview';

describe('prévia da falha de fusão', () => {
  it('aplica a textura Fusion somente ao produto bem-sucedido da cadeia', () => {
    expect(isSuccessfulFusionResult({
      hasFusion: true,
      fallbackPlay: false,
      resultCardId: 903,
      resultIsFusionMonster: true,
    })).toBe(true);
    expect(isSuccessfulFusionResult({
      hasFusion: true,
      fallbackPlay: false,
      resultCardId: 904,
      resultIsFusionMonster: false,
      lastFusionOutput: 904,
    })).toBe(true);
  });

  it('mantém a textura original da carta sobrevivente após falha, mesmo com fusão intermediária', () => {
    expect(isSuccessfulFusionResult({
      hasFusion: true,
      fallbackPlay: true,
      resultCardId: 905,
      resultIsFusionMonster: false,
      lastFusionOutput: 904,
    })).toBe(false);
  });

  it('não confunde uma carta final restante com o produto de uma fusão anterior', () => {
    expect(isSuccessfulFusionResult({
      hasFusion: true,
      fallbackPlay: false,
      resultCardId: 905,
      resultIsFusionMonster: false,
      lastFusionOutput: 904,
    })).toBe(false);
  });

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

  it('permite pré-visualizar a carta restante de uma falha antes de confirmá-la', () => {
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

  it('permite pré-visualizar qualquer tipo de carta restante numa falha', () => {
    const base = {
      hasFusion: false,
      fallbackPlay: true,
      handCardCount: 2,
      hasFieldMaterial: false,
      blockedByFullField: false,
    };
    expect(canPreviewFusionResult({ ...base, resultKind: 'magic' })).toBe(true);
    expect(canPreviewFusionResult({ ...base, resultKind: 'equip' })).toBe(true);
    expect(canPreviewFusionResult({ ...base, resultKind: 'ritual' })).toBe(true);
  });

  it('mantém bloqueada a prévia de invocação de monstro sem espaço no campo', () => {
    const base = {
      hasFusion: false,
      fallbackPlay: true,
      handCardCount: 2,
      hasFieldMaterial: false,
    };
    expect(canPreviewFusionResult({ ...base, resultKind: 'monster', blockedByFullField: true })).toBe(false);
  });
});
