import type { DialogueLine } from './simonIntro';

/** Conversa logo após derrotar o Guarda Real: ele libera o caminho e a demo se encerra. */
export const ROYAL_GUARD_VICTORY_DIALOGUES = [
  { speaker: 'GUARDA REAL', text: 'Impressionante, Príncipe Atem. Há muito tempo ninguém me fazia recuar em um duelo.' },
  { speaker: 'ATEM', text: 'Você lutou com honra. Saber que o palácio é protegido por alguém assim me traz tranquilidade.' },
  { speaker: 'GUARDA REAL', text: 'Não impedirei sua partida. Se o destino o chama às ruínas, não cabe a mim detê-lo.' },
  { speaker: 'GUARDA REAL', text: 'Mas ouça, meu príncipe: os sacerdotes dizem que um eclipse se aproxima, e que as relíquias antigas já o sentem.' },
  { speaker: 'ATEM', text: 'Então o que dorme sob aquelas pedras pode estar despertando.' },
  { speaker: 'GUARDA REAL', text: 'É o que receio. Seja o que for, não o enfrente sozinho.' },
  { speaker: 'ATEM', text: 'Não estarei. Tenho minhas cartas, meus amigos e a lembrança do que aprendi hoje.' },
  { speaker: 'GUARDA REAL', text: 'Então vá. Que os deuses guiem seus passos. Os portões do palácio estão abertos.' },
] as const satisfies readonly DialogueLine[];

/** Duelistas enfrentados no caminho da demo, mostrados na tela final. */
export const DEMO_DEFEATED_DUELISTS = ['Simon Muran', 'Guarda Real'] as const;
