import { describe, expect, it } from 'vitest';
import type { GameState } from '../types/game';
import { shouldShowSimonPostDuelDialogue } from '../ui/storyFlow';

function createGame(winner: GameState['winner'], opponentName = 'Simon Muran'): GameState {
  return {
    winner,
    players: { opponent: { name: opponentName } },
  } as unknown as GameState;
}

describe('fluxo do epílogo de Simon', () => {
  it('abre o diálogo pós-duelo somente após vencer Simon na Demo', () => {
    expect(shouldShowSimonPostDuelDialogue('demo', createGame('player'))).toBe(true);
    expect(shouldShowSimonPostDuelDialogue('demo', createGame('opponent'))).toBe(false);
    expect(shouldShowSimonPostDuelDialogue('demo', createGame('player', 'Seto'))).toBe(false);
    expect(shouldShowSimonPostDuelDialogue('free-duel', createGame('player'))).toBe(false);
    expect(shouldShowSimonPostDuelDialogue('demo', null)).toBe(false);
  });
});
