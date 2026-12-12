const PLAYER_NAME_STORAGE_KEY = 'eclipse:pvp-name';
const DEFAULT_PLAYER_NAME = 'Duelista';

export function readPvpPlayerName(): string {
  try {
    if (typeof window === 'undefined') return DEFAULT_PLAYER_NAME;
    return window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY) ?? DEFAULT_PLAYER_NAME;
  } catch {
    // Armazenamento pode estar bloqueado por privacidade, contexto ou cota.
    return DEFAULT_PLAYER_NAME;
  }
}

export function savePvpPlayerName(name: string): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name);
  } catch {
    // O nome continua utilizável nesta sessão mesmo sem persistência local.
  }
}
