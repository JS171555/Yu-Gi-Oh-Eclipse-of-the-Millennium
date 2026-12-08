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
