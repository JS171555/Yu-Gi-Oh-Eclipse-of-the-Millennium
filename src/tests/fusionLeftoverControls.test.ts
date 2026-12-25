import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PlayBuilder } from '../components/PlayBuilder';
import { previewChain } from '../engine/gameEngine';
import { useUiStore } from '../ui/uiStore';
import { asActive, baseGame, idOf, setup } from './helpers';

/** Mão com duas cartas que não se combinam: a última sobra e é jogada normalmente. */
function leftoverMarkup(first: string, last: string): string {
  const game = asActive(setup(baseGame(), 'player', { hand: [idOf(first), idOf(last)] }), 'player');
  expect(previewChain(game, 'player', [0, 1]).fallbackPlay).toBe(true);
  // O render no servidor lê o estado inicial da store; ele é ajustado aqui e restaurado depois de cada teste.
  Object.assign(useUiStore.getInitialState(), { selection: [0, 1], fusionPreviewPhase: 'result', fusionPreviewCardId: idOf(last), fusionPreviewIsFusionResult: false });
  return renderToStaticMarkup(createElement(PlayBuilder, { game }));
}

describe('botões da carta que sobra de uma fusão falha', () => {
  const original = { ...useUiStore.getInitialState() };
  beforeEach(() => useUiStore.getState().resetAll());
  afterEach(() => { Object.assign(useUiStore.getInitialState(), original); });

  it('magia: ativar ou baixar', () => {
    const html = leftoverMarkup('Stop Defense', 'Dark Hole');
    expect(html).toContain('Ativar magia');
    expect(html).toContain('Baixar magia');
    expect(html).not.toContain('Confirmar combinação');
  });

  it('armadilha: apenas baixar', () => {
    const html = leftoverMarkup('Stop Defense', 'House of Adhesive Tape');
    expect(html).toContain('Baixar armadilha');
    expect(html).not.toContain('Ativar');
    expect(html).not.toContain('Confirmar combinação');
  });

  it('equip: apenas baixar equipamento', () => {
    const html = leftoverMarkup('Stop Defense', 'Legendary Sword');
    expect(html).toContain('Baixar equipamento');
    expect(html).not.toContain('Ativar');
    expect(html).not.toContain('Confirmar combinação');
  });

  it('ritual: realizar ritual ou baixar', () => {
    const html = leftoverMarkup('Stop Defense', 'Curse of Millennium Shield');
    expect(html).toContain('Realizar ritual');
    expect(html).toContain('Baixar');
    expect(html).not.toContain('Confirmar combinação');
  });
});
