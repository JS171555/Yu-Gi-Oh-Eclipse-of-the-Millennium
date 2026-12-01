import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureAttackVisual, playAttackVisual } from '../ui/attackFx';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('efeitos visuais de ataque resilientes', () => {
  it('retorna sem animação quando a captura do DOM falha', () => {
    const querySelector = vi.fn(() => {
      throw new Error('DOM indisponível');
    });
    vi.stubGlobal('document', { querySelector });

    expect(captureAttackVisual('player', 0, 1)).toBeNull();
    expect(querySelector).toHaveBeenCalledTimes(1);
  });

  it('ignora snapshot ausente sem interromper o fluxo da ação', () => {
    expect(() => playAttackVisual(null)).not.toThrow();
  });
});
