import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SimonIntro } from '../components/SimonIntro';
import { IONA_INTRO_DIALOGUES } from '../data/ionaIntro';

describe('introdução narrativa de Iona', () => {
  it('preserva as oito falas na ordem e com o texto solicitado', () => {
    expect(IONA_INTRO_DIALOGUES).toEqual([
      { speaker: 'IONA', text: 'Você caminhou fundo demais nas memórias esquecidas de Atlântida, duelista... Este lugar não pertence mais aos vivos.' },
      { speaker: 'ATEM', text: 'Quem é você?! Essa aura... é o poder do Orichalcos!' },
      { speaker: 'IONA', text: 'Eu já fui uma rainha. Já conheci a luz do sol sobre um reino pacífico, ao lado de quem eu amava...' },
      { speaker: 'IONA', text: 'Mas a pedra mostrou a verdadeira face da humanidade! Ela me libertou da fraqueza da carne!' },
      { speaker: 'ATEM', text: 'Você é Iona, a esposa de Dartz! Mas você morreu há dez mil anos!' },
      { speaker: 'IONA', text: 'Meu corpo pereceu pela lâmina de meu próprio rei, mas minha alma ficou presa nas correntes do Grande Leviatã... consumida pela escuridão que corrompeu meu povo.' },
      { speaker: 'IONA', text: 'Se você deseja avançar e desafiar o destino de Atlântida, terá que enfrentar o pesadelo que o Orichalcos criou!' },
      { speaker: 'IONA', text: 'Prepare seu deck! Vamos ver se a luz no seu coração é forte o suficiente para sobreviver à maldição de Atlântida! É hora do duelo!' },
    ]);
  });

  it('reaproveita a tela de Simon, exibe a imagem de Iona e aplica o cenário de Atlântida no desktop', () => {
    const markup = renderToStaticMarkup(createElement(SimonIntro, {
      onComplete: vi.fn(),
      dialogues: IONA_INTRO_DIALOGUES,
      sceneLabel: 'Introdução narrativa de Iona',
      dataTestId: 'iona-intro-dialogue',
      finalPrompt: 'TOQUE PARA COMEÇAR O DUELO',
      backgroundSrc: '/assets/intro/iona-atlantis-desktop.webp',
      mobileBackgroundSrc: '/assets/intro/iona-atlantis-mobile.webp',
      characterSrc: '/assets/intro/iona.webp',
      chapterTitle: 'ATLÂNTIDA · MEMÓRIAS ESQUECIDAS',
      variant: 'iona',
    }));

    expect(markup).toContain('simon-intro--iona');
    expect(markup).toContain('data-testid="iona-intro-dialogue"');
    expect(markup).toContain('src="/assets/intro/iona-atlantis-desktop.webp"');
    expect(markup).toContain('src="/assets/intro/iona-atlantis-mobile.webp"');
    expect(markup).toContain('src="/assets/intro/iona.webp"');
    expect(markup).toContain('ATLÂNTIDA · MEMÓRIAS ESQUECIDAS');
    expect(markup).not.toContain('/assets/intro/temple-night-simon.webp');
    expect(markup).toContain('IONA');
    expect(markup).toContain('01 <i></i> 08');
  });
});
