import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { RaigekiLightningEffect } from '../components/RaigekiLightningEffect';

describe('efeito de relâmpago do Raigeki', () => {
  it('percorre o campo do oponente da direita para a esquerda', () => {
    const markup = renderToStaticMarkup(createElement(RaigekiLightningEffect, {
      targetOwner: 'opponent',
      onComplete: vi.fn(),
    }));

    expect(markup).toContain('data-testid="raigeki-lightning-effect"');
    expect(markup).toContain('data-target-owner="opponent"');
    expect(markup).toContain('data-target-row="monsters"');
    expect(markup).toContain('data-slot-order="5,4,3,2,1"');
    expect(markup).toContain('data-total-duration-ms="2680"');
    expect(markup).toContain('data-testid="raigeki-lightning-canvas"');
  });

  it('percorre o campo do jogador da esquerda para a direita quando o oponente ativa Raigeki', () => {
    const markup = renderToStaticMarkup(createElement(RaigekiLightningEffect, {
      targetOwner: 'player',
      onComplete: vi.fn(),
    }));

    expect(markup).toContain('data-target-owner="player"');
    expect(markup).toContain('data-slot-order="1,2,3,4,5"');
  });
});
