import { afterEach, describe, expect, it, vi } from 'vitest';
import { attackPoseForVector, captureAttackVisual, playAttackVisual } from '../ui/attackFx';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('efeitos visuais de ataque resilientes', () => {
  it('espelha a inclinação quando a direção vertical do ataque é invertida', () => {
    const upward = attackPoseForVector(32, -120);
    const downward = attackPoseForVector(32, 120);

    expect(upward.pitch).toBe(-downward.pitch);
    expect(upward.yaw).toBe(downward.yaw);
    expect(upward.roll).toBe(downward.roll);
  });

  it('espelha a rotação lateral quando a direção horizontal do ataque é invertida', () => {
    const leftward = attackPoseForVector(-48, -120);
    const rightward = attackPoseForVector(48, -120);

    expect(leftward.pitch).toBe(rightward.pitch);
    expect(leftward.yaw).toBe(-rightward.yaw);
    expect(leftward.roll).toBe(-rightward.roll);
  });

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
