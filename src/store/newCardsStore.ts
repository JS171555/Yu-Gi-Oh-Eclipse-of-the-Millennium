import { create } from 'zustand';

/**
 * Cartas recém-adquiridas (drops ou compras) que o jogador ainda não viu no Editor de Deck.
 * Fica separado da coleção: não faz parte do snapshot sincronizado com o servidor, só avisa a interface.
 * Mais recentes primeiro. Persistido localmente POR CONTA: sobrevive a recarregamentos e nunca vaza para outra conta.
 *
 * Dois níveis de aviso:
 *  - `fresh`: selo NOVA de cada carta; só some quando o jogador toca na carta no Editor de Deck.
 *  - `deckAlert`: bolinha vermelha do botão Deck no menu; some ao tocar no botão (as cartas continuam com NOVA).
 */
export const NEW_CARDS_STORAGE_KEY = 'yugioh-eclipse:new-cards:v1';
const GUEST_SCOPE = 'guest';

function storageKey(scope: string): string {
  return scope === GUEST_SCOPE ? NEW_CARDS_STORAGE_KEY : `${NEW_CARDS_STORAGE_KEY}:u:${scope}`;
}

function cleanIds(value: unknown): number[] {
  return Array.isArray(value) ? [...new Set(value.map(Number).filter((id) => Number.isInteger(id) && id > 0))] : [];
}

interface Saved { fresh: number[]; deckAlert: boolean }

function load(scope: string): Saved {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return { fresh: [], deckAlert: false };
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey(scope)) ?? '[]');
    // Formato antigo: só a lista de ids.
    if (Array.isArray(parsed)) { const fresh = cleanIds(parsed); return { fresh, deckAlert: fresh.length > 0 }; }
    if (parsed && typeof parsed === 'object') {
      const record = parsed as { fresh?: unknown; deckAlert?: unknown };
      const fresh = cleanIds(record.fresh);
      return { fresh, deckAlert: record.deckAlert === true && fresh.length > 0 };
    }
  } catch {
    // Dados corrompidos: começa limpo.
  }
  return { fresh: [], deckAlert: false };
}

function save(scope: string, state: Saved): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(storageKey(scope), JSON.stringify(state));
  } catch {
    // Armazenamento indisponível: o selo vale só nesta sessão.
  }
}

export interface NewCardsStore {
  /** Conta dona da lista atual ('guest' sem login). */
  scope: string;
  /** IDs com selo NOVA, do mais recente para o mais antigo. */
  fresh: number[];
  /** Bolinha vermelha do botão Deck no menu. */
  deckAlert: boolean;
  /** Troca a conta ativa e carrega a lista salva dela. */
  setScope: (userId: string | null) => void;
  /** Marca (ou remarca como mais recente) uma carta recém-obtida. */
  markNew: (cardId: number) => void;
  /** Remove o selo de uma carta vista/reconhecida. */
  acknowledge: (cardId: number) => void;
  /** Apaga a bolinha do menu (o jogador tocou em Deck); os selos NOVA das cartas permanecem. */
  clearDeckAlert: () => void;
  /** Mantém o selo só nas cartas que o jogador ainda possui (ex.: após vender ou carregar a conta). */
  retainOwned: (owned: Readonly<Record<number, number>>) => void;
}

export const useNewCardsStore = create<NewCardsStore>((set, get) => {
  const persist = (patch: Partial<Saved>) => {
    const next: Saved = { fresh: get().fresh, deckAlert: get().deckAlert, ...patch };
    set(next);
    save(get().scope, next);
  };
  return {
    scope: GUEST_SCOPE,
    ...load(GUEST_SCOPE),
    setScope: (userId) => {
      const scope = userId ?? GUEST_SCOPE;
      if (scope === get().scope) return;
      set({ scope, ...load(scope) });
    },
    markNew: (cardId) => persist({ fresh: [cardId, ...get().fresh.filter((id) => id !== cardId)], deckAlert: true }),
    acknowledge: (cardId) => {
      if (!get().fresh.includes(cardId)) return;
      const fresh = get().fresh.filter((id) => id !== cardId);
      persist({ fresh, deckAlert: get().deckAlert && fresh.length > 0 });
    },
    clearDeckAlert: () => {
      if (get().deckAlert) persist({ deckAlert: false });
    },
    retainOwned: (owned) => {
      const fresh = get().fresh.filter((id) => (owned[id] ?? 0) > 0);
      if (fresh.length === get().fresh.length) return;
      persist({ fresh, deckAlert: get().deckAlert && fresh.length > 0 });
    },
  };
});
