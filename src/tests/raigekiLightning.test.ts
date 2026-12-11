import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { RaigekiLightningEffect } from '../components/RaigekiLightningEffect';

describe('efeito de relâmpago do Raigeki', () => {
  it('alinha cinco impactos individuais às cinco zonas do campo-alvo', () => {
    const markup = renderToStaticMarkup(createElement(RaigekiLightningEffect, {
      targetOwner: 'opponent',
      onComplete: vi.fn(),
    }));

    expect(markup).toContain('data-testid="raigeki-lightning-effect"');
    expect(markup).toContain('data-target-owner="opponent"');
    expect(markup).toContain('data-target-row="monsters"');
    expect(markup).toContain('data-slot-order="5,4,3,2,1"');
    expect(markup).toContain('data-frame-count="16"');
    expect(markup).toContain('data-frame-duration-ms="24"');
    expect(markup).toContain('data-impact-duration-ms="384"');
    expect(markup).toContain('data-total-duration-ms="1920"');
    for (let slot = 1; slot <= 5; slot++) {
      expect(markup).toContain(`data-testid="raigeki-lightning-slot-${slot}"`);
      expect(markup).toContain(`raigeki-lightning-bolt--slot-${slot}`);
    }
  });

  it('também permite atingir o campo do jogador quando o oponente ativa Raigeki', () => {
    const markup = renderToStaticMarkup(createElement(RaigekiLightningEffect, {
      targetOwner: 'player',
      onComplete: vi.fn(),
    }));

    expect(markup).toContain('data-target-owner="player"');
    expect([...markup.matchAll(/data-testid="raigeki-lightning-slot-\d"/g)]).toHaveLength(5);
  });
});
