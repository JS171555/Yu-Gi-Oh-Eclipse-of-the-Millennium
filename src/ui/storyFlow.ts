import type { GameState } from '../types/game';

export type DuelOrigin = 'demo' | 'free-duel' | null;

/** O diálogo posterior pertence apenas à conclusão vitoriosa da Demo contra Simon. */
export function shouldShowSimonPostDuelDialogue(origin: DuelOrigin, game: GameState | null): boolean {
  return origin === 'demo'
    && game?.winner === 'player'
    && game.players.opponent.name === 'Simon Muran';
}
