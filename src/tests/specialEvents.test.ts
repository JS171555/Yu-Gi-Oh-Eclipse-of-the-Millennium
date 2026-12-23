import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SpecialEventsScreen } from '../components/SpecialEventsScreen';

const eventProps = (overrides: Partial<Parameters<typeof SpecialEventsScreen>[0]> = {}) => ({
  ionaUnlocked: false,
  ionaDefeatCount: 0,
  onBack: vi.fn(),
  onStartEvent: vi.fn(),
  ...overrides,
});

describe('tela de Eventos Especiais', () => {
  it('apresenta a história de Atlântida e oferece o mapa WEBP como entrada clicável', () => {
    const markup = renderToStaticMarkup(createElement(SpecialEventsScreen, eventProps()));

    expect(markup).toContain('data-testid="special-events-screen"');
    expect(markup).toContain('EXTRA');
    expect(markup).toContain('A Maldição');
    expect(markup).toContain('de Atlântida');
    expect(markup).toContain('Nas ruínas submersas da antiga Atlântida, uma alma permanece aprisionada pela escuridão.');
    expect(markup).toContain('src="/assets/events/atlantis-minimap.webp"');
    expect(markup).toContain('data-testid="special-event-map"');
    expect(markup).toContain('aria-label="Iniciar A Maldição de Atlântida"');
    expect(markup).not.toContain('special-event-card__map-play');
    expect(markup).toContain('data-testid="special-event-start"');
    expect(markup).toContain('INICIAR EVENTO');
    expect(markup).toContain('DESAFIO DISPONÍVEL');
  });

  it('remove textos redundantes para deixar o conteúdo respirar', () => {
    const markup = renderToStaticMarkup(createElement(SpecialEventsScreen, eventProps()));

    expect(markup).not.toContain('MEMÓRIAS OCULTAS');
    expect(markup).not.toContain('HISTÓRIAS QUE DESPERTAM');
    expect(markup).not.toContain('EVENTO EM DESTAQUE');
    expect(markup).not.toContain('EVENTO 01');
    expect(markup).not.toContain('TOQUE NO MAPA');
    expect(markup).not.toContain('Seu progresso e as recompensas');
  });

  it('mantém o evento repetível e reflete o progresso já registrado sem bloquear o início', () => {
    const markup = renderToStaticMarkup(createElement(SpecialEventsScreen, eventProps({
      ionaUnlocked: true,
      ionaDefeatCount: 2,
      dartzUnlocked: true,
    })));

    expect(markup).toContain('ALMA LIBERTA · 2 VITÓRIAS');
    expect(markup).toContain('JOGAR NOVAMENTE');
    expect(markup).toContain('aria-label="Jogar novamente A Maldição de Atlântida"');
    expect(markup).not.toContain('disabled=""');
    expect(markup).not.toContain('DESAFIO DISPONÍVEL');
  });

  it('mostra conclusão legada sem inventar uma contagem de vitórias', () => {
    const markup = renderToStaticMarkup(createElement(SpecialEventsScreen, eventProps({ ionaUnlocked: true })));
    expect(markup).toContain('ALMA LIBERTA');
    expect(markup).not.toContain('VITÓRIAS');
  });
});
