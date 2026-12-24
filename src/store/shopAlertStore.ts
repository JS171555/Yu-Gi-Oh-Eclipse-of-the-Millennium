import { create } from 'zustand';

/**
 * Bolinha vermelha do botão Shop: cartas que o admin colocou na loja e o jogador ainda não viu.
 * Guarda, por conta, os ids do catálogo que ele já viu (ao tocar em Shop ou abrir a loja).
 * O catálogo vem sempre do servidor; aqui só fica o que foi visto, para sobreviver a recarregamentos.
 */
export const SHOP_SEEN_STORAGE_KEY = 'yugioh-eclipse:shop-seen:v1';
const GUEST_SCOPE = 'guest';

const keyFor = (scope: string) => `${SHOP_SEEN_STORAGE_KEY}:${scope}`;

function load(scope: string): number[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const parsed: unknown = JSON.parse(window.localStorage.getItem(keyFor(scope)) ?? '[]');
    return Array.isArray(parsed) ? [...new Set(parsed.map(Number).filter((id) => Number.isInteger(id) && id > 0))] : [];
  } catch {
    return [];
  }
}

function save(scope: string, ids: readonly number[]): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(keyFor(scope), JSON.stringify(ids));
  } catch {
    // Armazenamento indisponível: vale só nesta sessão.
  }
}

/** Há alguma carta no catálogo que o jogador ainda não viu? */
export function hasUnseenShopCards(catalogIds: readonly number[], seen: readonly number[]): boolean {
  const known = new Set(seen);
  return catalogIds.some((id) => !known.has(id));
}

export interface ShopAlertStore {
  scope: string;
  seen: number[];
  setScope: (userId: string | null) => void;
  /** Marca as cartas do catálogo como vistas. */
  markSeen: (catalogIds: readonly number[]) => void;
}

export const useShopAlertStore = create<ShopAlertStore>((set, get) => ({
  scope: GUEST_SCOPE,
  seen: load(GUEST_SCOPE),
  setScope: (userId) => {
    const scope = userId ?? GUEST_SCOPE;
    if (scope === get().scope) return;
    set({ scope, seen: load(scope) });
  },
  markSeen: (catalogIds) => {
    const known = new Set(get().seen);
    if (catalogIds.every((id) => known.has(id))) return;
    const seen = [...new Set([...get().seen, ...catalogIds])];
    set({ seen });
    save(get().scope, seen);
  },
}));
