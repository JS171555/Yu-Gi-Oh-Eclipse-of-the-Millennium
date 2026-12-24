import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SnowFall, snowFlakeCount } from '../components/SnowFall';

describe('Neve do menu', () => {
  it('renderiza um único canvas decorativo, sem capturar toques nem aparecer para leitores de tela', () => {
    const markup = renderToStaticMarkup(createElement(SnowFall));
    expect(markup).toContain('data-testid="menu-snow"');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup.match(/<canvas/g)).toHaveLength(1);
  });

  it('a quantidade de flocos cresce com a tela, mas tem mínimo e teto para manter o menu leve', () => {
    expect(snowFlakeCount(390, 844)).toBeGreaterThanOrEqual(24);
    expect(snowFlakeCount(390, 844)).toBeLessThan(snowFlakeCount(1280, 800));
    expect(snowFlakeCount(3840, 2160)).toBe(130);
    expect(snowFlakeCount(10, 10)).toBe(24);
  });
});
