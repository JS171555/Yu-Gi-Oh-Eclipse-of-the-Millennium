import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MillenniumWelcomeScreen } from '../components/MillenniumWelcomeScreen';

describe('boas-vindas da Caixa do Milênio', () => {
  it('mantém os textos excedentes e as ações finais fora da tela enquanto a animação carrega', () => {
    const markup = renderToStaticMarkup(createElement(MillenniumWelcomeScreen, {
      onComplete: vi.fn(),
      onViewDeck: vi.fn(),
      onBack: vi.fn(),
    }));

    expect(markup).toContain('<h1>CAIXA DO MILENIO</h1>');
    expect(markup).toContain('SEU CAMINHO COMEÇA AQUI');
    expect(markup).not.toContain('TOQUE NA CAIXA');
    expect(markup).not.toContain('Preparando sua jornada');
    expect(markup).not.toContain('A energia do milênio está despertando');
    expect(markup).not.toContain('guarda seu deck inicial');
    // O card fica no layout (a caixa reserva o espaço dele), mas invisível e fora da acessibilidade até o fim.
    expect(markup).toContain('millennium-welcome__actions is-pending');
    expect(markup).toMatch(/<footer[^>]*aria-hidden="true"/);
    expect(markup).not.toContain('data-testid="millennium-welcome-actions"');
    expect(markup).not.toContain('data-testid="millennium-view-deck"');
    expect(markup).not.toContain('data-testid="millennium-back-menu"');
  });
});
