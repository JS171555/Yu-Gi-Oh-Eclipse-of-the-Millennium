import { create } from 'zustand';
import { db } from '../data';
import { validateDeck } from '../engine/deckManager';
import { isSupported } from '../engine/cardEffects';
import { dropTableCardIds } from '../engine/drops';
import { useNewCardsStore } from './newCardsStore';

/**
 * Coleção do jogador (cartas possuídas) + deck atual.
 *
 * A coleção começa com o deck inicial do app e cresce apenas com drops
 * oficiais dos duelistas. O deck é mantido separado: remover uma carta do
 * deck não a remove da coleção. Persistência local (localStorage) para que
 * drops e edições sobrevivam a recarregamentos.
 */

export const COLLECTION_STORAGE_KEY = 'yugioh-eclipse:collection:v1';
export const MAX_OWNED_COPIES = 999;

export interface CollectionSnapshot {
  owned: Record<number, number>;
  /** IDs na ordem em que foram obtidos por drops (duplicatas incluídas). */
  drops: number[];
  deck: number[];
  /**
   * Rascunho do editor. Só guarda decks válidos de 40 cartas; uma edição
   * incompleta permanece apenas na tela até ser completada, para que o
   * jogador nunca saia do editor com um deck inválido salvo.
   */
  draftDeck: number[];
}

export interface AddDropResult {
  copies: number;
  isNew: boolean;
}

export interface CollectionStore extends CollectionSnapshot {
  /** Adiciona uma carta dropada; só aceita IDs da tabela oficial do duelista. */
  addDrop: (cardId: number, duelistId?: number) => AddDropResult;
  /** Salva um rascunho válido e o promove a deck; recusa decks incompletos. */
  saveDraft: (cardIds: readonly number[]) => string[];
  /** Persiste cada alteração do editor; só promove o rascunho quando fica completo. */
  saveDraftChanges: (cardIds: readonly number[]) => string[];
  saveDeck: (cardIds: readonly number[]) => string[];
  restoreStarterDeck: () => void;
  replaceCollection: (snapshot: CollectionSnapshot) => void;
  /**
   * Espelha localmente uma compra (+1) ou venda (-1) JÁ confirmada pelo servidor.
   * Uma venda também remove uma ocorrência do histórico de drops. Nunca altera
   * o deck: o servidor recusa vendas que deixariam o deck sem cópias.
   */
  applyShopChange: (change: { cardId: number; delta: 1 | -1 }) => void;
}

type DropListener = (cardId: number) => void;
let dropListener: DropListener | null = null;
/** A loja registra aqui o envio de drops ao servidor (livro-razão de proveniência). */
export function setDropListener(listener: DropListener | null): void { dropListener = listener; }

/** Quantidade inicial: cada cópia do deck inicial é uma carta possuída. */
export function starterOwned(): Record<number, number> {
  const owned: Record<number, number> = {};
  for (const id of db.starterDeck.cards) owned[id] = (owned[id] ?? 0) + 1;
  return owned;
}

export function defaultCollection(): CollectionSnapshot {
  const deck = [...db.starterDeck.cards];
  return {
    owned: starterOwned(),
    drops: [],
    deck,
    draftDeck: [...deck],
  };
}

/** Erros de propriedade: o deck não pode usar mais cópias do que o jogador possui. */
export function deckOwnershipErrors(cardIds: readonly number[], owned: Readonly<Record<number, number>>): string[] {
  const errors: string[] = [];
  const counts = new Map<number, number>();
  for (const id of cardIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const [id, copies] of counts) {
    const available = owned[id] ?? 0;
    if (copies > available) {
      const card = db.getCard(id);
      errors.push(`${card.name}: ${copies} no deck, mas você possui ${available}`);
    }
  }
  return errors;
}

/** Validação completa usada pelo editor e pelo início do duelo. */
export function validateCollectionDeck(
  cardIds: readonly number[],
  owned: Readonly<Record<number, number>>,
): string[] {
  return [...validateDeck(cardIds, { requireSupported: true }), ...deckOwnershipErrors(cardIds, owned)];
}

export function isDeckUsable(cardIds: readonly number[], owned: Readonly<Record<number, number>>): boolean {
  return validateCollectionDeck(cardIds, owned).length === 0;
}

/** Validação do rascunho: permite menos de 40 cartas, mas não dados impossíveis. */
export function validateCollectionDraft(cardIds: readonly number[], owned: Readonly<Record<number, number>>): string[] {
  const errors: string[] = [];
  const counts = new Map<number, number>();
  for (const id of cardIds) {
    let card: ReturnType<typeof db.getCard>;
    try { card = db.getCard(id); } catch { errors.push(`Carta ${id} inválida`); continue; }
    counts.set(id, (counts.get(id) ?? 0) + 1);
    if (!isSupported(card)) errors.push(`${card.name}: carta não suportada pelo motor`);
  }
  for (const [id, copies] of counts) {
    const card = db.getCard(id);
    if (copies > 3) errors.push(`${card.name}: ${copies} cópias (máx. 3)`);
    if (copies > (owned[id] ?? 0)) errors.push(`${card.name}: ${copies} no deck, mas você possui ${owned[id] ?? 0}`);
  }
  return errors;
}

function sanitizeOwned(raw: unknown): Record<number, number> {
  const owned = starterOwned();
  if (!raw || typeof raw !== 'object') return owned;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const id = Number(key);
    const copies = Number(value);
    if (!Number.isInteger(id) || !Number.isInteger(copies) || copies <= 0) continue;
    try {
      db.getCard(id);
    } catch {
      continue;
    }
    // O deck inicial continua garantido mesmo se o armazenamento for antigo.
    owned[id] = Math.max(owned[id] ?? 0, Math.min(MAX_OWNED_COPIES, copies));
  }
  return owned;
}

function sanitizeDrops(raw: unknown, owned: Record<number, number>): number[] {
  if (!Array.isArray(raw)) return [];
  const drops: number[] = [];
  const counts = new Map<number, number>();
  for (const value of raw) {
    const id = Number(value);
    if (!Number.isInteger(id)) continue;
    try {
      db.getCard(id);
    } catch {
      continue;
    }
    drops.push(id);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  // O histórico pode conter mais cópias do que o campo `owned` (por exemplo,
  // após uma gravação antiga ou corrompida); garanta ao menos uma por drop.
  for (const [id, copies] of counts) {
    owned[id] = Math.max(owned[id] ?? 0, copies);
  }
  return drops;
}

function sanitizeDraft(raw: unknown, fallback: readonly number[]): number[] {
  if (!Array.isArray(raw)) return [...fallback];
  const draft: number[] = [];
  for (const value of raw) {
    if (draft.length >= 40) break;
    const id = Number(value);
    if (!Number.isInteger(id)) continue;
    try {
      db.getCard(id);
    } catch {
      continue;
    }
    draft.push(id);
  }
  return draft;
}

export function loadCollection(): CollectionSnapshot {
  const fallback = defaultCollection();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(COLLECTION_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CollectionSnapshot> | null;
    if (!parsed || typeof parsed !== 'object') return fallback;
    const owned = sanitizeOwned(parsed.owned);
    const drops = sanitizeDrops(parsed.drops, owned);
    const deck = Array.isArray(parsed.deck) ? parsed.deck.filter((id): id is number => Number.isInteger(id)) : [];
    const activeDeck = isDeckUsable(deck, owned) ? deck : [...db.starterDeck.cards];
    const draftDeck = sanitizeDraft(parsed.draftDeck, activeDeck);
    return {
      owned,
      drops,
      deck: activeDeck,
      draftDeck: validateCollectionDraft(draftDeck, owned).length === 0 ? draftDeck : [...activeDeck],
    };
  } catch {
    return fallback;
  }
}

function persist(snapshot: CollectionSnapshot): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify({ version: 1, ...snapshot }));
  } catch {
    // Armazenamento indisponível (modo privado/cota): a sessão continua em memória.
  }
}

export function getCollectionSnapshot(): CollectionSnapshot {
  const { owned, drops, deck, draftDeck } = useCollectionStore.getState();
  return { owned: { ...owned }, drops: [...drops], deck: [...deck], draftDeck: [...draftDeck] };
}

const initial = loadCollection();

export const useCollectionStore = create<CollectionStore>((set, get) => ({
  ...initial,

  addDrop: (cardId, duelistId = 1) => {
    db.getCard(cardId);
    if (!dropTableCardIds(duelistId).includes(cardId)) {
      throw new Error(`Carta ${cardId} não pertence à tabela de drops do duelista ${duelistId}`);
    }
    const before = get().owned[cardId] ?? 0;
    const owned = { ...get().owned, [cardId]: Math.min(MAX_OWNED_COPIES, before + 1) };
    const drops = [...get().drops, cardId];
    const deck = get().deck;
    set({ owned, drops });
    persist({ owned, drops, deck, draftDeck: get().draftDeck });
    useNewCardsStore.getState().markNew(cardId);
    try { dropListener?.(cardId); } catch { /* o registro remoto nunca pode quebrar a recompensa */ }
    return { copies: owned[cardId], isNew: before === 0 };
  },

  saveDraft: (cardIds) => {
    const owned = get().owned;
    const errors = validateCollectionDeck(cardIds, owned);
    if (errors.length > 0) return errors;
    const nextDeck = [...cardIds];
    set({ draftDeck: nextDeck, deck: nextDeck });
    persist({ owned, drops: get().drops, deck: nextDeck, draftDeck: nextDeck });
    return [];
  },

  saveDraftChanges: (cardIds) => {
    const owned = get().owned;
    const errors = validateCollectionDraft(cardIds, owned);
    if (errors.length > 0) return errors;
    const draftDeck = [...cardIds];
    const deck = isDeckUsable(draftDeck, owned) ? draftDeck : get().deck;
    set({ draftDeck, deck });
    persist({ owned, drops: get().drops, deck, draftDeck });
    return [];
  },

  saveDeck: (cardIds) => {
    const owned = get().owned;
    const errors = validateCollectionDeck(cardIds, owned);
    if (errors.length > 0) return errors;
    const nextDeck = [...cardIds];
    set({ deck: nextDeck, draftDeck: nextDeck });
    persist({ owned, drops: get().drops, deck: nextDeck, draftDeck: nextDeck });
    return [];
  },

  restoreStarterDeck: () => {
    const owned = { ...get().owned };
    const starterCounts = new Map<number, number>();
    for (const id of db.starterDeck.cards) starterCounts.set(id, (starterCounts.get(id) ?? 0) + 1);
    for (const [id, copies] of starterCounts) owned[id] = Math.max(owned[id] ?? 0, copies);
    const deck = [...db.starterDeck.cards];
    const draftDeck = [...deck];
    set({ owned, deck, draftDeck });
    persist({ owned, drops: get().drops, deck, draftDeck });
  },

  applyShopChange: ({ cardId, delta }) => {
    db.getCard(cardId);
    const owned = { ...get().owned };
    const next = Math.max(0, Math.min(MAX_OWNED_COPIES, (owned[cardId] ?? 0) + delta));
    if (next > 0) owned[cardId] = next; else delete owned[cardId];
    let drops = get().drops;
    if (delta < 0) {
      const index = drops.indexOf(cardId);
      if (index >= 0) drops = [...drops.slice(0, index), ...drops.slice(index + 1)];
    }
    set({ owned, drops });
    persist({ owned, drops, deck: get().deck, draftDeck: get().draftDeck });
    // Compra marca a carta como nova; qualquer venda tira o selo.
    if (delta > 0) useNewCardsStore.getState().markNew(cardId);
    else useNewCardsStore.getState().acknowledge(cardId);
  },

  replaceCollection: (snapshot) => {
    const owned = sanitizeOwned(snapshot.owned);
    const drops = sanitizeDrops(snapshot.drops, owned);
    const deck = isDeckUsable(snapshot.deck, owned) ? [...snapshot.deck] : [...db.starterDeck.cards];
    const draftDeck = validateCollectionDraft(snapshot.draftDeck, owned).length === 0 ? [...snapshot.draftDeck] : [...deck];
    set({ owned, drops, deck, draftDeck });
    persist({ owned, drops, deck, draftDeck });
    // Os selos NOVA são por conta e não dependem desta troca (que também roda ao limpar/recarregar a sessão).
  },
}));
