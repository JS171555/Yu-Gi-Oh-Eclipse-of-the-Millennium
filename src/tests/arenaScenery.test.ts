import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ArenaScenery, getDuelScenery } from '../components/ArenaScenery';
import { IONA_DUELIST_ID, ROYAL_GUARD_DUELIST_ID } from '../data';
import { FIRST_OPPONENT_ID } from '../store/gameStore';

describe('cenário de fundo do duelo', () => {
  it('usa o templo noturno de Simon Muran no duelo contra Simon', () => {
    const scenery = getDuelScenery(FIRST_OPPONENT_ID);
    expect(scenery.id).toBe('simon');
    expect(scenery.desktopSrc).toBe('/assets/intro/temple-night-simon.webp');
    expect(scenery.mobileSrc).toBe('/assets/intro/temple-night-simon.webp');
  });

  it('usa o cenário de Atlântida da Iona, com arte própria para retrato mobile', () => {
    const scenery = getDuelScenery(IONA_DUELIST_ID);
    expect(scenery.id).toBe('iona');
    expect(scenery.desktopSrc).toBe('/assets/intro/iona-atlantis-desktop.webp');
    expect(scenery.mobileSrc).toBe('/assets/intro/iona-atlantis-mobile.webp');
  });

  it('usa o Corredor Principal do Palácio no duelo contra o Guarda Real', () => {
    const scenery = getDuelScenery(ROYAL_GUARD_DUELIST_ID);
    expect(scenery.id).toBe('royal-guard');
    expect(scenery.desktopSrc).toBe('/assets/intro/palace-main-corridor-desktop.webp');
    expect(scenery.mobileSrc).toBe('/assets/intro/palace-main-corridor.webp');

    const markup = renderToStaticMarkup(createElement(ArenaScenery, { opponentId: ROYAL_GUARD_DUELIST_ID }));
    expect(markup).toContain('data-scenery="royal-guard"');
    expect(markup).toContain('class="arena-scenery arena-scenery--royal-guard"');
    expect(markup).toContain('srcSet="/assets/intro/palace-main-corridor.webp"');
    expect(markup).toContain('src="/assets/intro/palace-main-corridor-desktop.webp"');
  });

  it('renderiza uma camada decorativa atrás da interface, com troca responsiva de cenário', () => {
    const markup = renderToStaticMarkup(createElement(ArenaScenery, { opponentId: IONA_DUELIST_ID }));

    expect(markup).toContain('data-testid="arena-scenery"');
    expect(markup).toContain('data-scenery="iona"');
    expect(markup).toContain('class="arena-scenery arena-scenery--iona"');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('media="(max-width: 767px) and (orientation: portrait)"');
    expect(markup).toContain('srcSet="/assets/intro/iona-atlantis-mobile.webp"');
    expect(markup).toContain('src="/assets/intro/iona-atlantis-desktop.webp"');
    expect(markup).toContain('alt=""');
    expect(markup).toContain('arena-scenery__veil');
  });

  it('mantém o templo de Simon como cenário seguro para duelistas sem cenário próprio', () => {
    const markup = renderToStaticMarkup(createElement(ArenaScenery, { opponentId: 99 }));

    expect(markup).toContain('data-scenery="simon"');
    expect(markup).toContain('src="/assets/intro/temple-night-simon.webp"');
    expect(markup).not.toContain('/assets/intro/iona-atlantis-desktop.webp');
  });
});
