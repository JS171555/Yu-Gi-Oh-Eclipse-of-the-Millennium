import { describe, expect, it } from 'vitest';
import { SIMON_INTRO_DIALOGUES, SIMON_POST_DUEL_DIALOGUES } from '../data/simonIntro';

describe('diálogos de Simon Muran', () => {
  it('preserva as nove falas completas da introdução na ordem fornecida', () => {
    expect(SIMON_INTRO_DIALOGUES).toEqual([
      'Finalmente chegou, meu príncipe. Estava aguardando sua presença.',
      'Tenho observado seu progresso nos últimos dias. Seus conhecimentos sobre as cartas cresceram bastante, mas ainda existe algo que precisa compreender.',
      'Um verdadeiro duelista não é reconhecido apenas pelas criaturas que consegue invocar ou pela força de suas cartas.',
      'É preciso conhecer seu adversário, compreender o campo de batalha e, acima de tudo, saber tomar decisões nos momentos mais difíceis.',
      'Os duelos são uma tradição antiga deste reino. Alguns os consideram apenas uma forma de entretenimento, mas os sábios conhecem seu verdadeiro significado.',
      'Hoje, quero descobrir se você está realmente preparado para enfrentar desafios maiores.',
      'Não haverá sacerdotes para ajudá-lo, nem guardas para protegê-lo. Seremos apenas nós dois.',
      'Prepare seu baralho, meu príncipe. Quero testemunhar o quanto você evoluiu.',
      'Que as cartas revelem sua verdadeira força!',
    ]);
  });

  it('preserva as 14 falas pós-vitória e identifica somente as respostas do jogador como Atem', () => {
    expect(SIMON_POST_DUEL_DIALOGUES).toEqual([
      { speaker: 'SIMON MURAN', text: 'Muito bem, meu príncipe. Fico satisfeito em ver que meus ensinamentos estão dando frutos.' },
      { speaker: 'SIMON MURAN', text: 'Você demonstrou determinação e soube aproveitar as oportunidades durante o duelo.' },
      { speaker: 'SIMON MURAN', text: 'Ainda há muito que aprender, mas acredito que está começando a compreender o verdadeiro significado dessas batalhas.' },
      { speaker: 'SIMON MURAN', text: 'Entretanto, existem assuntos que me preocupam.' },
      { speaker: 'SIMON MURAN', text: 'Nos últimos dias, alguns viajantes trouxeram relatos estranhos das regiões próximas ao deserto.' },
      { speaker: 'SIMON MURAN', text: 'Falam sobre ruínas antigas, inscrições que ninguém consegue compreender e acontecimentos que desafiam qualquer explicação.' },
      { speaker: 'SIMON MURAN', text: 'Talvez sejam apenas histórias exageradas, mas prefiro não ignorar esse tipo de relato.' },
      { speaker: 'SIMON MURAN', text: 'O reino possui segredos muito antigos, meu príncipe. Nem todos foram esquecidos pelo tempo.' },
      { speaker: 'ATEM', text: 'Você acredita que esses acontecimentos estejam relacionados aos antigos conhecimentos dos sacerdotes?' },
      { speaker: 'SIMON MURAN', text: 'Não posso afirmar. Ainda não tenho informações suficientes.' },
      { speaker: 'SIMON MURAN', text: 'Por enquanto, não há motivos para alarmar o faraó.' },
      { speaker: 'SIMON MURAN', text: 'Mas gostaria que permanecesse atento ao que acontece ao nosso redor.' },
      { speaker: 'ATEM', text: 'Compreendo, Simon. Não ignorarei suas palavras.' },
      { speaker: 'SIMON MURAN', text: 'Muito bem, meu príncipe. Agora devemos retornar ao palácio. Há pessoas que aguardam sua presença.' },
    ]);
    expect(SIMON_POST_DUEL_DIALOGUES.filter(({ speaker }) => speaker === 'ATEM')).toHaveLength(2);
  });
});
