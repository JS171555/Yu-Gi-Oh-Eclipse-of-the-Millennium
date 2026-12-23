import { existsSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MenuAmbience } from '../components/MenuAmbience';
import { HALL_ART, HALL_FLAMES, coverTransform, flicker } from '../ui/menuAmbience';

describe('animação ambiente do menu', () => {
  it('alinha os efeitos à arte como o background-size: cover', () => {
    const wide = coverTransform(1280, 800);
    expect(wide.scale).toBeCloseTo(1280 / HALL_ART.width, 5);
    expect(wide.offsetX).toBeCloseTo(0, 5);
    expect(wide.offsetY).toBeLessThan(0);
    const tall = coverTransform(390, 844);
    expect(tall.scale).toBeCloseTo(844 / HALL_ART.height, 5);
    expect(tall.offsetX).toBeLessThan(0);
    expect(tall.offsetY).toBeCloseTo(0, 5);
  });

  it('mantém as chamas dentro da arte e o tremular em [0, 1]', () => {
    for (const flame of HALL_FLAMES) {
      expect(flame.x).toBeGreaterThan(0);
      expect(flame.x).toBeLessThan(HALL_ART.width);
      expect(flame.y).toBeGreaterThan(0);
      expect(flame.y).toBeLessThan(HALL_ART.height);
    }
    for (let t = 0; t < 20; t += 0.37) {
      const value = flicker(t, 2);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
  });

  it('renderiza apenas um canvas decorativo e a arte existe', () => {
    const markup = renderToStaticMarkup(createElement(MenuAmbience));
    expect(markup).toContain('<canvas');
    expect(markup).toContain('aria-hidden="true"');
    expect(existsSync('public/assets/menu/temple-hall.webp')).toBe(true);
  });
});
