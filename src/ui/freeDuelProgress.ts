import type { GameState } from '../types/game';

const SIMON_DEFEATED_KEY = 'eclipse-millennium:simon-defeated';
const SIMON_DEFEAT_COUNT_KEY = 'eclipse-millennium:simon-defeat-count';
const IONA_DEFEATED_KEY = 'eclipse-millennium:iona-defeated';
const IONA_DEFEAT_COUNT_KEY = 'eclipse-millennium:iona-defeat-count';
const ROYAL_GUARD_DEFEATED_KEY = 'eclipse-millennium:royal-guard-defeated';
const ROYAL_GUARD_DEFEAT_COUNT_KEY = 'eclipse-millennium:royal-guard-defeat-count';
const DARTZ_DEFEATED_KEY = 'eclipse-millennium:dartz-defeated';
const DARTZ_DEFEAT_COUNT_KEY = 'eclipse-millennium:dartz-defeat-count';
const GUEST_WELCOME_COMPLETE_KEY = 'eclipse-millennium:millennium-chest-complete';
const USER_WELCOME_COMPLETE_KEY_PREFIX = `${GUEST_WELCOME_COMPLETE_KEY}:user:`;

export interface ProgressSnapshot {
  simonDefeatCount: number;
  ionaDefeatCount: number;
  royalGuardDefeatCount: number;
  dartzDefeatCount: number;
  millenniumChestComplete: boolean;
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

function welcomeCompleteKey(userId?: string): string {
  return userId ? `${USER_WELCOME_COMPLETE_KEY_PREFIX}${encodeURIComponent(userId)}` : GUEST_WELCOME_COMPLETE_KEY;
}

export function hasCompletedMillenniumWelcome(userId?: string, storage: ProgressStorage | null = browserStorage()): boolean {
  try { return storage?.getItem(welcomeCompleteKey(userId)) === 'true'; } catch { return false; }
}

export function markMillenniumWelcomeComplete(userId?: string, storage: ProgressStorage | null = browserStorage()): void {
  try { storage?.setItem(welcomeCompleteKey(userId), 'true'); } catch { /* a sessão continua válida */ }
}

export function readProgress(storage: ProgressStorage | null = browserStorage(), userId?: string): ProgressSnapshot {
  return {
    simonDefeatCount: readCount(SIMON_DEFEAT_COUNT_KEY, SIMON_DEFEATED_KEY, storage),
    ionaDefeatCount: readCount(IONA_DEFEAT_COUNT_KEY, IONA_DEFEATED_KEY, storage),
    royalGuardDefeatCount: readCount(ROYAL_GUARD_DEFEAT_COUNT_KEY, ROYAL_GUARD_DEFEATED_KEY, storage),
    dartzDefeatCount: readCount(DARTZ_DEFEAT_COUNT_KEY, DARTZ_DEFEATED_KEY, storage),
    millenniumChestComplete: hasCompletedMillenniumWelcome(userId, storage),
  };
}

export function applyProgress(progress: ProgressSnapshot, storage: ProgressStorage | null = browserStorage(), userId?: string): void {
  try {
    storage?.setItem(SIMON_DEFEAT_COUNT_KEY, String(progress.simonDefeatCount));
    storage?.setItem(IONA_DEFEAT_COUNT_KEY, String(progress.ionaDefeatCount));
    storage?.setItem(ROYAL_GUARD_DEFEAT_COUNT_KEY, String(progress.royalGuardDefeatCount));
    storage?.setItem(DARTZ_DEFEAT_COUNT_KEY, String(progress.dartzDefeatCount ?? 0));
    storage?.setItem(SIMON_DEFEATED_KEY, String(progress.simonDefeatCount > 0));
    storage?.setItem(IONA_DEFEATED_KEY, String(progress.ionaDefeatCount > 0));
    storage?.setItem(ROYAL_GUARD_DEFEATED_KEY, String(progress.royalGuardDefeatCount > 0));
    storage?.setItem(DARTZ_DEFEATED_KEY, String((progress.dartzDefeatCount ?? 0) > 0));
  } catch { /* a sessão continua válida */ }
  if (progress.millenniumChestComplete || hasCompletedMillenniumWelcome(userId, storage)) {
    markMillenniumWelcomeComplete(userId, storage);
  }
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
      DARTZ_DEFEATED_KEY,
      DARTZ_DEFEAT_COUNT_KEY,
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

export function hasDefeatedDartz(storage: ProgressStorage | null = browserStorage()): boolean { return getDartzDefeatCount(storage) > 0; }
export function getDartzDefeatCount(storage: ProgressStorage | null = browserStorage()): number { return readCount(DARTZ_DEFEAT_COUNT_KEY, DARTZ_DEFEATED_KEY, storage); }
export function recordDartzVictory(game: Pick<GameState, 'winner' | 'players'>, dartzName = 'Dartz', storage: ProgressStorage | null = browserStorage()): boolean {
  if (game.winner !== 'player' || game.players.opponent.name !== dartzName) return false;
  const nextCount = getDartzDefeatCount(storage) + 1;
  try {
    storage?.setItem(DARTZ_DEFEATED_KEY, 'true');
    storage?.setItem(DARTZ_DEFEAT_COUNT_KEY, String(nextCount));
  } catch { /* sessão continua */ }
  return true;
}
