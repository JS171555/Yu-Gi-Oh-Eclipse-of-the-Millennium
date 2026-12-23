import { create } from 'zustand';

/**
 * Cartas recém-adquiridas (drops ou compras) que o jogador ainda não viu no Editor de Deck.
 * Fica separado da coleção: não faz parte do snapshot sincronizado com o servidor, só avisa a interface.
 * Mais recentes primeiro; persistido localmente para sobreviver a recarregamentos.
 */
export const NEW_CARDS_STORAGE_KEY = 'yugioh-eclipse:new-cards:v1';

function load(): number[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const parsed: unknown = JSON.parse(window.localStorage.getItem(NEW_CARDS_STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.map(Number).filter((id) => Number.isInteger(id) && id > 0))];
  } catch {
    return [];
  }
}

function save(ids: readonly number[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(NEW_CARDS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Armazenamento indisponível: o selo vale só nesta sessão.
  }
}

export interface NewCardsStore {
  /** IDs com selo NOVA, do mais recente para o mais antigo. */
  fresh: number[];
  /** Marca (ou remarca como mais recente) uma carta recém-obtida. */
  markNew: (cardId: number) => void;
  /** Remove o selo de uma carta vista/reconhecida. */
  acknowledge: (cardId: number) => void;
  /** Mantém o selo só nas cartas que o jogador ainda possui (ex.: após vender ou trocar de conta). */
  retainOwned: (owned: Readonly<Record<number, number>>) => void;
}

export const useNewCardsStore = create<NewCardsStore>((set, get) => ({
  fresh: load(),
  markNew: (cardId) => {
    const fresh = [cardId, ...get().fresh.filter((id) => id !== cardId)];
    set({ fresh });
    save(fresh);
  },
  acknowledge: (cardId) => {
    if (!get().fresh.includes(cardId)) return;
    const fresh = get().fresh.filter((id) => id !== cardId);
    set({ fresh });
    save(fresh);
  },
  retainOwned: (owned) => {
    const fresh = get().fresh.filter((id) => (owned[id] ?? 0) > 0);
    if (fresh.length === get().fresh.length) return;
    set({ fresh });
    save(fresh);
  },
}));
