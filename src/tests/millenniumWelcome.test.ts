import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MillenniumWelcomeScreen } from '../components/MillenniumWelcomeScreen';

describe('boas-vindas da Caixa do Milênio', () => {
  it('mantém as ações finais ocultas até a animação revelar o deck', () => {
    const markup = renderToStaticMarkup(createElement(MillenniumWelcomeScreen, {
      onComplete: vi.fn(),
      onViewDeck: vi.fn(),
      onBack: vi.fn(),
    }));

    expect(markup).toContain('data-testid="millennium-welcome"');
    expect(markup).toContain('class="main-menu__landscape"');
    expect(markup).toContain('data-testid="millennium-chest-canvas"');
    expect(markup).toContain('aria-label="Caixa do Milênio. Toque ou pressione Enter para abri-la e revelar o deck inicial."');
    expect(markup).not.toContain('data-testid="millennium-welcome-actions"');
    expect(markup).not.toContain('data-testid="millennium-view-deck"');
    expect(markup).not.toContain('data-testid="millennium-back-menu"');
  });
});
