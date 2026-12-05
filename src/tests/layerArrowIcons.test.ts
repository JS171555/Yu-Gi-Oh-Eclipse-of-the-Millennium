import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LayerArrowDownIcon, LayerArrowUpIcon } from '../ui/LayerArrowIcons';

describe('ícones de camadas com seta', () => {
  it('aponta as camadas para cima no ícone de invocação', () => {
    const markup = renderToStaticMarkup(createElement(LayerArrowUpIcon));
    expect(markup).toContain('M19.5 20V5');
    expect(markup).toContain('m16.5 8 3-3 3 3');
  });

  it('aponta as camadas para baixo no ícone de baixar', () => {
    const markup = renderToStaticMarkup(createElement(LayerArrowDownIcon));
    expect(markup).toContain('M19.5 4v15');
    expect(markup).toContain('m16.5 16 3 3 3-3');
  });
});
