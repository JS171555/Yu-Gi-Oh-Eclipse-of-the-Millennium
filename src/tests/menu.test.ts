import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DuelEntry } from '../components/DuelEntry';
import { TitleScreen } from '../components/TitleScreen';

describe('fluxo do menu principal e abertura do duelo', () => {
  it('exibe o desafio inicial e o botão COMEÇAR BATALHA', () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, { onStart: vi.fn() }));

    expect(markup).toContain('data-testid="opponent-name">Simon Muran');
    expect(markup).toContain('data-testid="start-battle"');
    expect(markup).toContain('COMEÇAR BATALHA');
    expect(markup).not.toContain('data-testid="menu-demo"');
  });

  it('apresenta os dois duelistas e usa retratos distintos na entrada da partida', () => {
    const markup = renderToStaticMarkup(createElement(DuelEntry, {
      playerName: 'Yugi',
      opponentName: 'Simon Muran',
      onComplete: vi.fn(),
    }));

    expect(markup).toContain('Yugi');
    expect(markup).toContain('Simon Muran');
    expect(markup).toContain('/assets/portraits/yugi-muto.webp');
    expect(markup).toContain('/assets/portraits/simon-muran.webp');
  });
});
