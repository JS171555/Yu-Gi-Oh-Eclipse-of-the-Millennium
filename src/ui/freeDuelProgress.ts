import type { GameState } from '../types/game';

const SIMON_DEFEATED_KEY = 'eclipse-millennium:simon-defeated';
const SIMON_DEFEAT_COUNT_KEY = 'eclipse-millennium:simon-defeat-count';
const IONA_DEFEATED_KEY = 'eclipse-millennium:iona-defeated';
const IONA_DEFEAT_COUNT_KEY = 'eclipse-millennium:iona-defeat-count';
const ROYAL_GUARD_DEFEATED_KEY = 'eclipse-millennium:royal-guard-defeated';
const ROYAL_GUARD_DEFEAT_COUNT_KEY = 'eclipse-millennium:royal-guard-defeat-count';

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
    return storage?.getItem(SIMON_DEFEATED_KEY) === 'true' || getSimonDefeatCount(storage) > 0;
  } catch {
    return false;
  }
}

/** Reads old saves that only stored the unlock flag as one recorded win. */
export function getSimonDefeatCount(storage: ProgressStorage | null = browserStorage()): number {
  try {
    const stored = storage?.getItem(SIMON_DEFEAT_COUNT_KEY);
    if (stored !== null && stored !== undefined) {
      const count = Number(stored);
      return Number.isSafeInteger(count) && count >= 0 ? count : 0;
    }
    return storage?.getItem(SIMON_DEFEATED_KEY) === 'true' ? 1 : 0;
  } catch {
    return 0;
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
  const nextCount = getSimonDefeatCount(storage) + 1;
  markSimonDefeated(storage);
  try {
    storage?.setItem(SIMON_DEFEAT_COUNT_KEY, String(nextCount));
  } catch {
    // A vitória ainda conta na sessão; a persistência local pode estar indisponível.
  }
  return true;
}

export function hasDefeatedIona(storage: ProgressStorage | null = browserStorage()): boolean {
  try {
    return storage?.getItem(IONA_DEFEATED_KEY) === 'true' || getIonaDefeatCount(storage) > 0;
  } catch {
    return false;
  }
}

/** Reads old saves that only stored Iona's unlock flag as one recorded win. */
export function getIonaDefeatCount(storage: ProgressStorage | null = browserStorage()): number {
  try {
    const stored = storage?.getItem(IONA_DEFEAT_COUNT_KEY);
    if (stored !== null && stored !== undefined) {
      const count = Number(stored);
      return Number.isSafeInteger(count) && count >= 0 ? count : 0;
    }
    return storage?.getItem(IONA_DEFEATED_KEY) === 'true' ? 1 : 0;
  } catch {
    return 0;
  }
}

export function markIonaDefeated(storage: ProgressStorage | null = browserStorage()): void {
  try {
    storage?.setItem(IONA_DEFEATED_KEY, 'true');
  } catch {
    // O desbloqueio permanece disponível em memória durante a sessão.
  }
}

export function recordIonaVictory(
  game: Pick<GameState, 'winner' | 'players'>,
  ionaName = 'Iona (Demônio)',
  storage: ProgressStorage | null = browserStorage(),
): boolean {
  if (game.winner !== 'player' || game.players.opponent.name !== ionaName) return false;
  const nextCount = getIonaDefeatCount(storage) + 1;
  markIonaDefeated(storage);
  try {
    storage?.setItem(IONA_DEFEAT_COUNT_KEY, String(nextCount));
  } catch {
    // A vitória ainda conta na sessão; a persistência local pode estar indisponível.
  }
  return true;
}

export function hasDefeatedRoyalGuard(storage: ProgressStorage | null = browserStorage()): boolean {
  try {
    return storage?.getItem(ROYAL_GUARD_DEFEATED_KEY) === 'true' || getRoyalGuardDefeatCount(storage) > 0;
  } catch {
    return false;
  }
}

export function getRoyalGuardDefeatCount(storage: ProgressStorage | null = browserStorage()): number {
  try {
    const stored = storage?.getItem(ROYAL_GUARD_DEFEAT_COUNT_KEY);
    if (stored !== null && stored !== undefined) {
      const count = Number(stored);
      return Number.isSafeInteger(count) && count >= 0 ? count : 0;
    }
    return storage?.getItem(ROYAL_GUARD_DEFEATED_KEY) === 'true' ? 1 : 0;
  } catch {
    return 0;
  }
}

export function recordRoyalGuardVictory(
  game: Pick<GameState, 'winner' | 'players'>,
  royalGuardName = 'Guarda Real',
  storage: ProgressStorage | null = browserStorage(),
): boolean {
  if (game.winner !== 'player' || game.players.opponent.name !== royalGuardName) return false;
  const nextCount = getRoyalGuardDefeatCount(storage) + 1;
  try {
    storage?.setItem(ROYAL_GUARD_DEFEATED_KEY, 'true');
    storage?.setItem(ROYAL_GUARD_DEFEAT_COUNT_KEY, String(nextCount));
  } catch {
    // O desbloqueio continua disponível durante a sessão se o armazenamento estiver indisponível.
  }
  return true;
}
