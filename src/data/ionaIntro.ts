import type { DialogueLine } from './simonIntro';

/** Introdução narrativa de Iona antes do duelo do presente no menu. */
export const IONA_INTRO_DIALOGUES = [
  { speaker: 'IONA', text: 'Você caminhou fundo demais nas memórias esquecidas de Atlântida, duelista... Este lugar não pertence mais aos vivos.' },
  { speaker: 'ATEM', text: 'Quem é você?! Essa aura... é o poder do Orichalcos!' },
  { speaker: 'IONA', text: 'Eu já fui uma rainha. Já conheci a luz do sol sobre um reino pacífico, ao lado de quem eu amava...' },
  { speaker: 'IONA', text: 'Mas a pedra mostrou a verdadeira face da humanidade! Ela me libertou da fraqueza da carne!' },
  { speaker: 'ATEM', text: 'Você é Iona, a esposa de Dartz! Mas você morreu há dez mil anos!' },
  { speaker: 'IONA', text: 'Meu corpo pereceu pela lâmina de meu próprio rei, mas minha alma ficou presa nas correntes do Grande Leviatã... consumida pela escuridão que corrompeu meu povo.' },
  { speaker: 'IONA', text: 'Se você deseja avançar e desafiar o destino de Atlântida, terá que enfrentar o pesadelo que o Orichalcos criou!' },
  { speaker: 'IONA', text: 'Prepare seu deck! Vamos ver se a luz no seu coração é forte o suficiente para sobreviver à maldição de Atlântida! É hora do duelo!' },
] as const satisfies readonly DialogueLine[];

/** Epílogo exclusivo da primeira vitória contra Iona: sua alma é libertada. */
export const IONA_REDEMPTION_DIALOGUES = [
  { speaker: 'IONA', text: '...' },
  { speaker: 'IONA', text: 'O brilho das suas cartas... me lembra de como Atlântida era antes da escuridão. Obrigada por libertar minha alma, duelista...' },
] as const satisfies readonly DialogueLine[];
