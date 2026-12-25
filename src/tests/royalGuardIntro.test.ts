import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SimonIntro } from '../components/SimonIntro';
import { ROYAL_GUARD_INTRO_DIALOGUES } from '../data/royalGuardIntro';

describe('cena do Corredor Principal do Palácio', () => {
  it('resume para 14 falas sem perder a notícia, a investigação e o desafio', () => {
    expect(ROYAL_GUARD_INTRO_DIALOGUES).toHaveLength(14);
    expect(ROYAL_GUARD_INTRO_DIALOGUES.map(({ speaker }) => speaker)).toEqual([
      'GUARDA REAL', 'ATEM', 'GUARDA REAL', 'SIMON MURAN', 'GUARDA REAL', 'ATEM', 'GUARDA REAL',
      'ATEM', 'GUARDA REAL', 'SIMON MURAN', 'GUARDA REAL', 'ATEM', 'GUARDA REAL', 'ATEM',
    ]);
    expect(ROYAL_GUARD_INTRO_DIALOGUES[2].text).toContain('antigas ruínas');
    expect(ROYAL_GUARD_INTRO_DIALOGUES[4].text).toContain('criatura');
    expect(ROYAL_GUARD_INTRO_DIALOGUES[10].text).toContain('duelo');
    expect(ROYAL_GUARD_INTRO_DIALOGUES[13].text).toContain('cartas decidam');
  });

  it('reutiliza o diálogo e animação visual existentes com o cenário desktop, mobile e Guarda Real', () => {
    const markup = renderToStaticMarkup(createElement(SimonIntro, {
      onComplete: vi.fn(),
      dialogues: ROYAL_GUARD_INTRO_DIALOGUES,
      sceneLabel: 'Diálogo no Corredor Principal do Palácio',
      dataTestId: 'royal-guard-dialogue',
      finalPrompt: 'TOQUE PARA INICIAR O DUELO',
      backgroundSrc: '/assets/intro/palace-main-corridor-desktop.webp',
      mobileBackgroundSrc: '/assets/intro/palace-main-corridor.webp',
      characterSrc: '/assets/intro/royal-guard.webp',
      chapterTitle: 'PALÁCIO · CORREDOR PRINCIPAL',
      variant: 'royal-guard',
    }));

    expect(markup).toContain('data-testid="royal-guard-dialogue"');
    expect(markup).toContain('simon-intro--royal-guard');
    expect(markup).toContain('PROTETOR DO PALÁCIO');
    expect(markup).toContain('/assets/intro/palace-main-corridor-desktop.webp');
    expect(markup).toContain('/assets/intro/palace-main-corridor.webp');
    // a arte do guarda vira canvas (boca animada), com as mesmas proporções da imagem 503x690
    expect(markup).toMatch(/<canvas[^>]*class="simon-intro__character[^"]*"[^>]*width="503" height="690"/);
  });
});
