import type { GameState } from '../types/game';

export type DuelOrigin = 'demo' | 'free-duel' | 'iona-intro' | 'dartz-intro' | 'royal-guard-story' | null;
export type DuelReturnStep = 'simon-post-duel' | 'special-events' | 'free-duel' | 'menu';

/** O diálogo posterior pertence apenas à conclusão vitoriosa da Demo contra Simon. */
export function shouldShowSimonPostDuelDialogue(origin: DuelOrigin, game: GameState | null): boolean {
  return origin === 'demo'
    && game?.winner === 'player'
    && game.players.opponent.name === 'Simon Muran';
}

/** O epílogo de libertação só acontece na primeira vitória do jogador contra Iona. */
export function shouldShowIonaRedemptionDialogue(firstIonaVictory: boolean, game: GameState | null): boolean {
  return firstIonaVictory
    && game?.winner === 'player'
    && game.players.opponent.name === 'Iona (Demônio)';
}

/** O epílogo de Dartz só acontece na primeira vitória do jogador contra ele (evento narrativo). */
export function shouldShowDartzEpilogue(firstDartzVictory: boolean, game: GameState | null): boolean {
  return firstDartzVictory
    && game?.winner === 'player'
    && game.players.opponent.name === 'Dartz';
}

/** A finalização da Demo acontece ao derrotar o Guarda Real no caminho da história (não nos duelos livres). */
export function shouldShowDemoFinale(origin: DuelOrigin, game: GameState | null): boolean {
  return origin === 'royal-guard-story'
    && game?.winner === 'player'
    && game.players.opponent.name === 'Guarda Real';
}

/** Após fechar o resultado, retorna à tela de seleção que iniciou o duelo. */
export function getDuelReturnStep(origin: DuelOrigin, game: GameState | null): DuelReturnStep {
  if (shouldShowSimonPostDuelDialogue(origin, game)) return 'simon-post-duel';
  if ((origin === 'iona-intro' || origin === 'dartz-intro') && game?.winner === 'opponent') return 'special-events';
  if (origin === 'free-duel') return 'free-duel';
  return 'menu';
}
