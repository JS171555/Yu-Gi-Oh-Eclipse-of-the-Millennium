import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BootIntroScreen } from '../components/BootIntroScreen';

describe('intro inicial por formato de tela', () => {
  it.each([
    ['mobile', '/assets/intro/boot/intro-mobile.webm'],
    ['desktop', '/assets/intro/boot/intro-desktop.webm'],
  ] as const)('seleciona o vídeo %s e prepara autoplay compatível', (variant, source) => {
    const markup = renderToStaticMarkup(createElement(BootIntroScreen, { variant, onComplete: vi.fn() }));

    expect(markup).toContain(`data-variant="${variant}"`);
    expect(markup).toContain(`src="${source}"`);
    expect(markup).toContain('autoPlay=""');
    expect(markup).toContain('muted=""');
    expect(markup).toContain('playsInline=""');
    expect(markup).not.toContain('ATIVAR SOM');
    expect(markup).not.toContain('PULAR');
  });
});
