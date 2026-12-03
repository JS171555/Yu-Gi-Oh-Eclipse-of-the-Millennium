import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { GameSplash } from '../components/GameSplash';

describe('tela de entrada do jogo', () => {
  it('mostra a logo da Konami como criadora antes do título do jogo', () => {
    const markup = renderToStaticMarkup(createElement(GameSplash, { onComplete: vi.fn() }));

    expect(markup).toContain('data-testid="game-splash"');
    expect(markup).toContain('src="/assets/konami-logo.svg" alt="Konami"');
    expect(markup).toContain('APRESENTA');
    expect(markup).toContain('FORBIDDEN MEMORIES');
    expect(markup).toContain('data-testid="game-splash-start"');
  });

  it('é apresentada antes da introdução de Simon no fluxo inicial', () => {
    const markup = renderToStaticMarkup(createElement(App));

    expect(markup).toContain('data-testid="game-splash"');
    expect(markup).not.toContain('data-testid="simon-intro"');
  });
});
