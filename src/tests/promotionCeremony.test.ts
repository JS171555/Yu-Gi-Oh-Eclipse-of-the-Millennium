import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { PromotionCeremony } from '../components/ranked/PromotionCeremony';

describe('cerimônia de promoção', () => {
  it('apresenta o elo anterior, o novo elo e a estrela inicial', () => {
    const markup = renderToStaticMarkup(createElement(PromotionCeremony, { fromTier: 2, toTier: 3, stars: 1, onClose: vi.fn() }));
    expect(markup).toContain('data-testid="promotion-ceremony"');
    expect(markup).toContain('aria-modal="true"');
    expect(markup).toContain('Promoção para Prata');
    expect(markup).toContain('Bronze');
    expect(markup).toContain('Prata');
    expect(markup).toContain('rank-bronze.webp');
    expect(markup).toContain('1 de 5 estrelas');
    expect(markup).toContain('Continuar');
  });
});
