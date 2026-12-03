import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DuelEntry } from '../components/DuelEntry';
import { TitleScreen } from '../components/TitleScreen';

describe('fluxo do menu principal e abertura do duelo', () => {
  it('exibe quatro modos, com apenas DEMO habilitado', () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, { onStart: vi.fn() }));
    const buttons = [...markup.matchAll(/<button\b[^>]*>/g)].map(([button]) => button);

    expect(buttons).toHaveLength(4);
    expect(markup).not.toContain('COMING SOON');
    expect(markup).not.toContain('SELECT MODE');
    expect(markup).not.toContain('Duel Simon Muran');
    for (const mode of ['campaign', 'free-duel', 'deck']) {
      const button = buttons.find((item) => item.includes(`data-testid="menu-${mode}"`));
      expect(button).toBeDefined();
      expect(button).toContain('disabled=""');
    }
    const demo = buttons.find((item) => item.includes('data-testid="menu-demo"'));
    expect(demo).toBeDefined();
    expect(demo).not.toContain('disabled=""');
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
