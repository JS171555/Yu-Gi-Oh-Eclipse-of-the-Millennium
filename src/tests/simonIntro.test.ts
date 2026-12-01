import { describe, expect, it } from 'vitest';
import { SIMON_INTRO_DIALOGUES } from '../data/simonIntro';

describe('diálogos da introdução de Simon Muran', () => {
  it('preserva as nove falas completas e na ordem do arquivo fornecido', () => {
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
});
