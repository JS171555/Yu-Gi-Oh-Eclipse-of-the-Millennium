import type { GameState } from '../types/game';

const SIMON_DEFEATED_KEY = 'eclipse-millennium:simon-defeated';
const SIMON_DEFEAT_COUNT_KEY = 'eclipse-millennium:simon-defeat-count';
const IONA_DEFEATED_KEY = 'eclipse-millennium:iona-defeated';
const IONA_DEFEAT_COUNT_KEY = 'eclipse-millennium:iona-defeat-count';
const ROYAL_GUARD_DEFEATED_KEY = 'eclipse-millennium:royal-guard-defeated';
const ROYAL_GUARD_DEFEAT_COUNT_KEY = 'eclipse-millennium:royal-guard-defeat-count';

export interface ProgressSnapshot {
  simonDefeatCount: number;
  ionaDefeatCount: number;
  royalGuardDefeatCount: number;
}

type ProgressStorage = Pick<Storage, 'getItem' | 'setItem'>;
type ClearProgressStorage = Pick<Storage, 'removeItem'>;

function browserStorage(): ProgressStorage | null {
  try { return typeof window !== 'undefined' ? window.localStorage : null; } catch { return null; }
}

function browserClearStorage(): ClearProgressStorage | null {
  try { return typeof window !== 'undefined' ? window.localStorage : null; } catch { return null; }
}

function readCount(key: string, legacyKey: string, storage: ProgressStorage | null): number {
  try {
    const stored = storage?.getItem(key);
    if (stored !== null && stored !== undefined) {
      const count = Number(stored);
      return Number.isSafeInteger(count) && count >= 0 ? count : 0;
    }
    return storage?.getItem(legacyKey) === 'true' ? 1 : 0;
  } catch { return 0; }
}

export function readProgress(storage: ProgressStorage | null = browserStorage()): ProgressSnapshot {
  return {
    simonDefeatCount: readCount(SIMON_DEFEAT_COUNT_KEY, SIMON_DEFEATED_KEY, storage),
    ionaDefeatCount: readCount(IONA_DEFEAT_COUNT_KEY, IONA_DEFEATED_KEY, storage),
    royalGuardDefeatCount: readCount(ROYAL_GUARD_DEFEAT_COUNT_KEY, ROYAL_GUARD_DEFEATED_KEY, storage),
  };
}

export function applyProgress(progress: ProgressSnapshot, storage: ProgressStorage | null = browserStorage()): void {
  try {
    storage?.setItem(SIMON_DEFEAT_COUNT_KEY, String(progress.simonDefeatCount));
    storage?.setItem(IONA_DEFEAT_COUNT_KEY, String(progress.ionaDefeatCount));
    storage?.setItem(ROYAL_GUARD_DEFEAT_COUNT_KEY, String(progress.royalGuardDefeatCount));
    storage?.setItem(SIMON_DEFEATED_KEY, String(progress.simonDefeatCount > 0));
    storage?.setItem(IONA_DEFEATED_KEY, String(progress.ionaDefeatCount > 0));
    storage?.setItem(ROYAL_GUARD_DEFEATED_KEY, String(progress.royalGuardDefeatCount > 0));
  } catch { /* a sessão continua válida */ }
}

export function clearProgress(storage: ClearProgressStorage | null = browserClearStorage()): void {
  try {
    for (const key of [
      SIMON_DEFEATED_KEY,
      SIMON_DEFEAT_COUNT_KEY,
      IONA_DEFEATED_KEY,
      IONA_DEFEAT_COUNT_KEY,
      ROYAL_GUARD_DEFEATED_KEY,
      ROYAL_GUARD_DEFEAT_COUNT_KEY,
    ]) storage?.removeItem(key);
  } catch { /* a sessão continua válida */ }
}

export function hasDefeatedSimon(storage: ProgressStorage | null = browserStorage()): boolean { return getSimonDefeatCount(storage) > 0; }
export function getSimonDefeatCount(storage: ProgressStorage | null = browserStorage()): number { return readCount(SIMON_DEFEAT_COUNT_KEY, SIMON_DEFEATED_KEY, storage); }
export function markSimonDefeated(storage: ProgressStorage | null = browserStorage()): void { try { storage?.setItem(SIMON_DEFEATED_KEY, 'true'); } catch { /* sessão continua */ } }
export function recordSimonVictory(game: Pick<GameState, 'winner' | 'players'>, simonName: string, storage: ProgressStorage | null = browserStorage()): boolean {
  if (game.winner !== 'player' || game.players.opponent.name !== simonName) return false;
  const nextCount = getSimonDefeatCount(storage) + 1;
  markSimonDefeated(storage);
  try { storage?.setItem(SIMON_DEFEAT_COUNT_KEY, String(nextCount)); } catch { /* sessão continua */ }
  return true;
}

export function hasDefeatedIona(storage: ProgressStorage | null = browserStorage()): boolean { return getIonaDefeatCount(storage) > 0; }
export function getIonaDefeatCount(storage: ProgressStorage | null = browserStorage()): number { return readCount(IONA_DEFEAT_COUNT_KEY, IONA_DEFEATED_KEY, storage); }
export function markIonaDefeated(storage: ProgressStorage | null = browserStorage()): void { try { storage?.setItem(IONA_DEFEATED_KEY, 'true'); } catch { /* sessão continua */ } }
export function recordIonaVictory(game: Pick<GameState, 'winner' | 'players'>, ionaName = 'Iona (Demônio)', storage: ProgressStorage | null = browserStorage()): boolean {
  if (game.winner !== 'player' || game.players.opponent.name !== ionaName) return false;
  const nextCount = getIonaDefeatCount(storage) + 1;
  markIonaDefeated(storage);
  try { storage?.setItem(IONA_DEFEAT_COUNT_KEY, String(nextCount)); } catch { /* sessão continua */ }
  return true;
}

export function hasDefeatedRoyalGuard(storage: ProgressStorage | null = browserStorage()): boolean { return getRoyalGuardDefeatCount(storage) > 0; }
export function getRoyalGuardDefeatCount(storage: ProgressStorage | null = browserStorage()): number { return readCount(ROYAL_GUARD_DEFEAT_COUNT_KEY, ROYAL_GUARD_DEFEATED_KEY, storage); }
export function recordRoyalGuardVictory(game: Pick<GameState, 'winner' | 'players'>, royalGuardName = 'Guarda Real', storage: ProgressStorage | null = browserStorage()): boolean {
  if (game.winner !== 'player' || game.players.opponent.name !== royalGuardName) return false;
  const nextCount = getRoyalGuardDefeatCount(storage) + 1;
  try {
    storage?.setItem(ROYAL_GUARD_DEFEATED_KEY, 'true');
    storage?.setItem(ROYAL_GUARD_DEFEAT_COUNT_KEY, String(nextCount));
  } catch { /* sessão continua */ }
  return true;
}
