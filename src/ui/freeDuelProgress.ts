import type { GameState } from '../types/game';

const SIMON_DEFEATED_KEY = 'eclipse-millennium:simon-defeated';

type ProgressStorage = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): ProgressStorage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function hasDefeatedSimon(storage: ProgressStorage | null = browserStorage()): boolean {
  try {
    return storage?.getItem(SIMON_DEFEATED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markSimonDefeated(storage: ProgressStorage | null = browserStorage()): void {
  try {
    storage?.setItem(SIMON_DEFEATED_KEY, 'true');
  } catch {
    // O desbloqueio continua disponível durante a sessão se o armazenamento estiver indisponível.
  }
}

export function recordSimonVictory(
  game: Pick<GameState, 'winner' | 'players'>,
  simonName: string,
  storage: ProgressStorage | null = browserStorage(),
): boolean {
  if (game.winner !== 'player' || game.players.opponent.name !== simonName) return false;
  markSimonDefeated(storage);
  return true;
}
