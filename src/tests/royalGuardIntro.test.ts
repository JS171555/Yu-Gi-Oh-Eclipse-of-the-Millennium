import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SimonIntro } from '../components/SimonIntro';
import { ROYAL_GUARD_INTRO_DIALOGUES } from '../data/royalGuardIntro';

describe('cena do Corredor Principal do Palácio', () => {
  it('preserva todas as falas do Guarda Real, Simon e Atem na ordem fornecida', () => {
    expect(ROYAL_GUARD_INTRO_DIALOGUES).toEqual([
      { speaker: 'GUARDA REAL', text: 'Príncipe Atem! Finalmente o encontrei.' },
      { speaker: 'ATEM', text: 'Aconteceu alguma coisa?' },
      { speaker: 'GUARDA REAL', text: 'Sim, meu príncipe. Um mensageiro chegou há pouco trazendo notícias urgentes das terras próximas ao reino.' },
      { speaker: 'SIMON MURAN', text: 'Notícias urgentes? O que aconteceu?' },
      { speaker: 'GUARDA REAL', text: 'Segundo seu relato, viajantes encontraram sinais estranhos nas proximidades de antigas ruínas. Alguns afirmam ter visto luzes misteriosas durante a noite.' },
      { speaker: 'ATEM', text: 'Luzes nas ruínas? Isso é realmente incomum.' },
      { speaker: 'GUARDA REAL', text: 'Há mais uma coisa, meu príncipe. O mensageiro afirmou ter visto uma criatura de aparência assustadora vagando entre as pedras antigas.' },
      { speaker: 'SIMON MURAN', text: 'Uma criatura? Tem certeza de que não se tratava apenas de uma história inventada por viajantes?' },
      { speaker: 'GUARDA REAL', text: 'Não posso afirmar, senhor. Mas o mensageiro estava bastante assustado. Ele insistiu que havia algo errado naquele lugar.' },
      { speaker: 'ATEM', text: 'E onde está esse mensageiro agora?' },
      { speaker: 'GUARDA REAL', text: 'Está descansando após a longa viagem. O faraó já foi informado e ordenou que a situação seja investigada.' },
      { speaker: 'ATEM', text: 'Então precisamos descobrir o que está acontecendo. Não podemos ignorar algo que possa ameaçar nosso reino.' },
      { speaker: 'GUARDA REAL', text: 'Com todo respeito, príncipe, ainda não sabemos o que encontraremos naquele lugar. Seria perigoso permitir que partisse sem os devidos preparativos.' },
      { speaker: 'ATEM', text: 'Não pretendo ficar de braços cruzados enquanto nosso povo pode estar em perigo.' },
      { speaker: 'GUARDA REAL', text: 'Compreendo sua preocupação, meu príncipe. Mas tenho uma responsabilidade: garantir sua segurança.' },
      { speaker: 'SIMON MURAN', text: 'O guarda tem razão em se preocupar. Uma investigação como essa pode trazer perigos que ainda desconhecemos.' },
      { speaker: 'ATEM', text: 'Então o que sugere, Simon?' },
      { speaker: 'SIMON MURAN', text: 'Talvez seja uma boa oportunidade para demonstrar que o treinamento de hoje realmente valeu a pena.' },
      { speaker: 'GUARDA REAL', text: 'Na verdade, senhor, eu gostaria de propor uma prova ao príncipe.' },
      { speaker: 'ATEM', text: 'Uma prova?' },
      { speaker: 'GUARDA REAL', text: 'Um duelo. Se deseja participar dessa investigação, quero ter certeza de que está preparado para enfrentar situações inesperadas.' },
      { speaker: 'ATEM', text: 'Entendo. Acha que ainda não estou preparado?' },
      { speaker: 'GUARDA REAL', text: 'Não estou questionando sua posição, príncipe. Apenas meu dever como guarda real. Preciso saber que poderá se proteger quando estiver longe dos muros do palácio.' },
      { speaker: 'SIMON MURAN', text: 'É uma proposta justa, meu príncipe. Além disso, será uma oportunidade de colocar em prática o que acabou de aprender.' },
      { speaker: 'ATEM', text: 'Muito bem. Aceito seu desafio.' },
      { speaker: 'GUARDA REAL', text: 'Nesse caso, prepare seu baralho, príncipe. Não pegarei leve apenas por estar diante do herdeiro do trono.' },
      { speaker: 'ATEM', text: 'Não espero que faça isso. Que as cartas decidam!' },
    ]);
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
    expect(markup).toContain('/assets/intro/royal-guard.webp');
  });
});
