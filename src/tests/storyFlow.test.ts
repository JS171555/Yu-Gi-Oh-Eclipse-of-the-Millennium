import { describe, expect, it } from 'vitest';
import type { GameState } from '../types/game';
import { getDuelReturnStep, shouldShowIonaRedemptionDialogue, shouldShowSimonPostDuelDialogue } from '../ui/storyFlow';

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

  it('retorna à tela Free Duel após qualquer resultado iniciado nesse modo', () => {
    expect(getDuelReturnStep('free-duel', createGame('player'))).toBe('free-duel');
    expect(getDuelReturnStep('free-duel', createGame('opponent'))).toBe('free-duel');
  });

  it('preserva os destinos da Demo e do menu principal', () => {
    expect(getDuelReturnStep('demo', createGame('player'))).toBe('simon-post-duel');
    expect(getDuelReturnStep('demo', createGame('opponent'))).toBe('menu');
    expect(getDuelReturnStep(null, null)).toBe('menu');
    expect(getDuelReturnStep('iona-intro', createGame('player', 'Iona (Demônio)'))).toBe('menu');
    expect(getDuelReturnStep('iona-intro', createGame('opponent', 'Iona (Demônio)'))).toBe('special-events');
    expect(getDuelReturnStep('royal-guard-story', createGame('player', 'Guarda Real'))).toBe('menu');
    expect(getDuelReturnStep('royal-guard-story', createGame('opponent', 'Guarda Real'))).toBe('menu');
  });
});

describe('fluxo de libertação de Iona', () => {
  it('exibe a cena apenas ao vencer Iona pela primeira vez', () => {
    expect(shouldShowIonaRedemptionDialogue(true, createGame('player', 'Iona (Demônio)'))).toBe(true);
    expect(shouldShowIonaRedemptionDialogue(false, createGame('player', 'Iona (Demônio)'))).toBe(false);
    expect(shouldShowIonaRedemptionDialogue(true, createGame('opponent', 'Iona (Demônio)'))).toBe(false);
    expect(shouldShowIonaRedemptionDialogue(true, createGame('player', 'Simon Muran'))).toBe(false);
    expect(shouldShowIonaRedemptionDialogue(true, null)).toBe(false);
  });
});
