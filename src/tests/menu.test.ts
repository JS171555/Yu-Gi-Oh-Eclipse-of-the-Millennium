import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DuelEntry } from '../components/DuelEntry';
import { TitleScreen } from '../components/TitleScreen';

describe('fluxo do menu principal e abertura do duelo', () => {
  it('exibe quatro modos, com DEMO como botão COMEÇAR BATALHA', () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, { onStart: vi.fn() }));
    const buttons = [...markup.matchAll(/<button\b[^>]*>/g)].map(([button]) => button);

    expect(buttons).toHaveLength(4);
    for (const mode of ['campaign', 'free-duel', 'deck']) {
      const button = buttons.find((item) => item.includes(`data-testid="menu-${mode}"`));
      expect(button).toBeDefined();
      expect(button).toContain('disabled=""');
    }
    const demo = buttons.find((item) => item.includes('data-testid="menu-demo"'));
    expect(demo).toBeDefined();
    expect(demo).not.toContain('disabled=""');
    expect(markup).toContain('COMEÇAR BATALHA');
    expect(markup).toContain('data-testid="opponent-name">Simon Muran');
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
