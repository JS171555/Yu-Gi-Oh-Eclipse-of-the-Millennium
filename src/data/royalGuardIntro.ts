import type { DialogueLine } from './simonIntro';

/** Conversa do Corredor Principal do Palácio após o epílogo de Simon na Demo. */
export const ROYAL_GUARD_INTRO_DIALOGUES = [
  { speaker: 'GUARDA REAL', text: 'Príncipe Atem! Finalmente o encontrei.' },
  { speaker: 'ATEM', text: 'O que houve?' },
  { speaker: 'GUARDA REAL', text: 'Um mensageiro trouxe notícias urgentes: há algo estranho perto das antigas ruínas.' },
  { speaker: 'SIMON MURAN', text: 'O que ele encontrou?' },
  { speaker: 'GUARDA REAL', text: 'Viajantes viram luzes misteriosas e uma criatura vagando entre as pedras.' },
  { speaker: 'ATEM', text: 'Uma criatura? O mensageiro tem certeza?' },
  { speaker: 'GUARDA REAL', text: 'Ele estava assustado. O faraó já foi avisado e ordenou uma investigação.' },
  { speaker: 'ATEM', text: 'Então precisamos agir. Nosso povo pode estar em perigo.' },
  { speaker: 'GUARDA REAL', text: 'Meu príncipe, ainda não sabemos o que há lá. Devo garantir sua segurança.' },
  { speaker: 'SIMON MURAN', text: 'Ele tem razão. Um duelo pode mostrar se você está pronto para partir.' },
  { speaker: 'GUARDA REAL', text: 'Proponho um duelo. Se deseja ir às ruínas, prove que está preparado para o inesperado.' },
  { speaker: 'ATEM', text: 'Aceito o desafio.' },
  { speaker: 'GUARDA REAL', text: 'Prepare seu baralho, príncipe. Não pegarei leve.' },
  { speaker: 'ATEM', text: 'Não espero menos. Que as cartas decidam!' },
] as const satisfies readonly DialogueLine[];
