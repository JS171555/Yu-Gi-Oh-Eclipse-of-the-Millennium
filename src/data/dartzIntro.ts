import type { DialogueLine } from './simonIntro';

/** Título do capítulo do evento de Natal de Dartz. */
export const DARTZ_INTRO_TITLE = 'ATLÂNTIDA · O NATAL PERDIDO';
export const DARTZ_INTRO_PROMPT = 'TOQUE PARA COMEÇAR O DUELO';

/** Introdução narrativa de Dartz antes do duelo do evento. */
export const DARTZ_INTRO_DIALOGUES = [
  { speaker: 'DARTZ', text: 'Há quanto tempo... Uma noite tão silenciosa quanto esta não era vista em Atlântida há milênios.' },
  { speaker: 'ATEM', text: 'Dartz?! O que está fazendo aqui? Pensei que sua alma finalmente tivesse encontrado a paz!' },
  { speaker: 'DARTZ', text: 'Talvez tenha encontrado, Faraó... Mas existem lembranças das quais nem mesmo a eternidade consegue nos libertar.' },
  { speaker: 'ATEM', text: 'Você está falando de Iona?' },
  { speaker: 'DARTZ', text: 'Minha amada Iona... Houve um tempo em que caminhávamos juntos pelos jardins de nosso reino. Chris corria entre nós, enquanto Atlântida brilhava sob as estrelas.' },
  { speaker: 'DARTZ', text: 'Antes do Orichalcos... Antes da escuridão... Antes que eu perdesse tudo aquilo que mais amava.' },
  { speaker: 'ATEM', text: 'Você teve a oportunidade de reencontrá-las. Não permita que as lembranças do passado o aprisionem novamente.' },
  { speaker: 'DARTZ', text: 'Eu sei... Mas esta noite não desejo falar sobre o passado. Quero apenas recordar aquilo que um dia me fez feliz.' },
  { speaker: 'DARTZ', text: 'Entretanto, sua presença aqui não pode ser ignorada. Se deseja permanecer nesta Atlântida, deverá provar que seu coração não carrega a mesma escuridão que um dia consumiu o meu.' },
  { speaker: 'DARTZ', text: 'Prepare suas cartas, duelista. Que este seja um duelo digno de uma noite inesquecível!' },
] as const satisfies readonly DialogueLine[];

/** Epílogo exibido somente após a primeira vitória narrativa contra Dartz. */
export const DARTZ_EPILOGUE_DIALOGUES = [
  { speaker: 'DARTZ', text: 'Você venceu... E, ainda assim, não sinto a necessidade de odiar sua vitória.' },
  { speaker: 'DARTZ', text: 'Por muito tempo, acreditei que o mundo havia perdido toda a sua luz. Mas talvez eu estivesse errado.' },
  { speaker: 'DARTZ', text: 'Esta noite me fez recordar algo que o Orichalcos jamais conseguiu destruir...' },
  { speaker: 'DARTZ', text: 'O amor que senti por Iona... e a felicidade de ter sido pai de Chris.' },
  { speaker: 'DARTZ', text: 'Obrigado, duelista. Que a luz desta noite acompanhe você, mesmo quando as estrelas desaparecerem.' },
] as const satisfies readonly DialogueLine[];
