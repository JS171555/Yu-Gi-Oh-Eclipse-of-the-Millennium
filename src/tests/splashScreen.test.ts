import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { GameSplash } from '../components/GameSplash';

describe('tela de entrada do jogo', () => {
  it('mostra somente a logo da Konami na abertura', () => {
    const markup = renderToStaticMarkup(createElement(GameSplash, { onComplete: vi.fn() }));

    expect(markup).toContain('data-testid="game-splash"');
    expect(markup).toContain('src="/assets/konami-logo.svg" alt="Konami"');
    expect(markup).not.toContain('YU-GI-OH!');
    expect(markup).not.toContain('data-testid="game-splash-start"');
  });

  it('é a primeira etapa, antes do menu, de Simon e do duelo', () => {
    const markup = renderToStaticMarkup(createElement(App));

    expect(markup).toContain('data-testid="game-splash"');
    expect(markup).not.toContain('data-testid="simon-intro"');
    expect(markup).not.toContain('data-testid="main-menu"');
    expect(markup).not.toContain('data-testid="duel-entry"');
  });
});
