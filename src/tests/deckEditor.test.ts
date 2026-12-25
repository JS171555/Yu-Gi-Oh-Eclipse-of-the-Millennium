import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { canAddCardToDeck, deckAddBlockReason, DeckEditor } from '../components/DeckEditor';
import { db } from '../data';
import {
  COLLECTION_STORAGE_KEY,
  defaultCollection,
  deckOwnershipErrors,
  loadCollection,
  useCollectionStore,
  validateCollectionDeck,
} from '../store/collectionStore';

function resetCollection() {
  useCollectionStore.setState(defaultCollection());
}

describe('coleção e deck', () => {
  beforeEach(resetCollection);

  it('começa com o deck inicial de 40 cartas como coleção possuída', () => {
    const { owned, deck, drops } = useCollectionStore.getState();
    expect(deck).toHaveLength(40);
    expect(drops).toEqual([]);
    expect(validateCollectionDeck(deck, owned)).toEqual([]);
    for (const id of deck) expect(owned[id] ?? 0).toBeGreaterThan(0);
  });

  it('adiciona drops à coleção e acumula cópias', () => {
    const first = useCollectionStore.getState().addDrop(2);
    expect(first).toEqual({ copies: 1, isNew: true });
    const second = useCollectionStore.getState().addDrop(2);
    expect(second).toEqual({ copies: 2, isNew: false });
    expect(useCollectionStore.getState().drops).toEqual([2, 2]);
    expect(useCollectionStore.getState().owned[2]).toBe(2);
  });

  it('recusa drops fora da tabela oficial de Simon Muran', () => {
    const before = useCollectionStore.getState().drops;
    expect(() => useCollectionStore.getState().addDrop(1)).toThrow(/tabela de drops/);
    expect(useCollectionStore.getState().drops).toEqual(before);
  });

  it('recusa salvar deck incompleto, com cópias excessivas ou carta não possuída', () => {
    const store = useCollectionStore.getState();
    expect(store.saveDeck(db.starterDeck.cards.slice(0, 39)).length).toBeGreaterThan(0);
    expect(store.saveDeck(Array(40).fill(1)).some((error) => error.includes('cópias'))).toBe(true);

    const withUnowned = [...db.starterDeck.cards.slice(1), 1];
    expect(store.saveDeck(withUnowned).some((error) => error.includes('Blue-eyes'))).toBe(true);
    expect(store.deck).toEqual(db.starterDeck.cards);
  });

  it('permite incluir uma Armadilha suportada obtida por drop', () => {
    useCollectionStore.getState().addDrop(681); // House of Adhesive Tape (armadilha)
    const withTrap = [...db.starterDeck.cards.slice(1), 681];
    const errors = useCollectionStore.getState().saveDeck(withTrap);
    expect(errors).toEqual([]);
    expect(useCollectionStore.getState().deck).toEqual(withTrap);
  });

  it('salva um deck válido e restaura o inicial', () => {
    const custom = [...db.starterDeck.cards.slice(1), db.starterDeck.cards[0] as number];
    expect(useCollectionStore.getState().saveDeck(custom)).toEqual([]);
    expect(useCollectionStore.getState().deck).toEqual(custom);
    useCollectionStore.getState().restoreStarterDeck();
    expect(useCollectionStore.getState().deck).toEqual(db.starterDeck.cards);
  });

  it('restaurar o deck inicial garante todas as cópias necessárias na coleção', () => {
    const counts = new Map<number, number>();
    for (const id of db.starterDeck.cards) counts.set(id, (counts.get(id) ?? 0) + 1);
    // Prefere uma carta com cópias repetidas; o deck inicial atual tem 40 cartas distintas (1 cópia cada).
    const [id, copies] = [...counts].sort((a, b) => b[1] - a[1])[0] as [number, number];
    useCollectionStore.setState({
      owned: { ...useCollectionStore.getState().owned, [id]: 0 },
    });
    useCollectionStore.getState().restoreStarterDeck();
    expect(useCollectionStore.getState().owned[id]).toBeGreaterThanOrEqual(copies);
    expect(validateCollectionDeck(useCollectionStore.getState().deck, useCollectionStore.getState().owned)).toEqual([]);
  });

  it('detecta cópias acima do que o jogador possui', () => {
    expect(deckOwnershipErrors([2, 2], { 2: 1 }).length).toBe(1);
  });

  it('recusa salvar um rascunho incompleto e mantém o último deck válido', () => {
    const partial = db.starterDeck.cards.slice(0, 39);
    const previousDraft = useCollectionStore.getState().draftDeck;
    const errors = useCollectionStore.getState().saveDraft(partial);
    expect(errors.length).toBeGreaterThan(0);
    expect(useCollectionStore.getState().draftDeck).toEqual(previousDraft);
    expect(useCollectionStore.getState().deck).toEqual(db.starterDeck.cards);
  });

  it('salva automaticamente um rascunho válido como deck do duelo', () => {
    const custom = [...db.starterDeck.cards.slice(1), db.starterDeck.cards[0] as number];
    expect(useCollectionStore.getState().saveDraft(custom)).toEqual([]);
    expect(useCollectionStore.getState().draftDeck).toEqual(custom);
    expect(useCollectionStore.getState().deck).toEqual(custom);
  });

  it('preserva todas as cópias de drops duplicados e um rascunho vazio ao recarregar', () => {
    const storage = new Map<string, string>();
    storage.set(COLLECTION_STORAGE_KEY, JSON.stringify({
      version: 1,
      owned: {},
      drops: [2, 2],
      deck: [],
      draftDeck: [],
    }));
    const originalWindow = (globalThis as { window?: unknown }).window;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { localStorage: { getItem: (key: string) => storage.get(key) ?? null } },
    });
    try {
      const snapshot = loadCollection();
      expect(snapshot.owned[2]).toBe(2);
      expect(snapshot.drops).toEqual([2, 2]);
      expect(snapshot.draftDeck).toEqual([]);
    } finally {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow });
      }
    }
  });

  it('preserva rascunhos incompletos para continuar a edição após recarregar', () => {
    const storage = new Map<string, string>();
    storage.set(COLLECTION_STORAGE_KEY, JSON.stringify({
      version: 1,
      owned: {},
      drops: [],
      deck: db.starterDeck.cards,
      draftDeck: db.starterDeck.cards.slice(0, 39),
    }));
    const originalWindow = (globalThis as { window?: unknown }).window;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { localStorage: { getItem: (key: string) => storage.get(key) ?? null } },
    });
    try {
      const snapshot = loadCollection();
      expect(snapshot.deck).toEqual(db.starterDeck.cards);
      expect(snapshot.draftDeck).toEqual(db.starterDeck.cards.slice(0, 39));
    } finally {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow });
      }
    }
  });
});

describe('editor de deck', () => {
  beforeEach(resetCollection);

  it('mostra a coleção de drops acima e o deck abaixo no DOM', () => {
    const markup = renderToStaticMarkup(createElement(DeckEditor, { onBack: vi.fn() }));
    expect(markup).toContain('data-testid="deck-editor"');
    expect(markup).toContain('COLEÇÃO');
    expect(markup).toContain('SEU DECK');
    expect(markup).toContain('data-testid="deck-count"');
    expect(markup).toContain('40<small> / 40</small>');
    expect(markup.match(/data-testid="deck-count"/g)).toHaveLength(1);
    expect(markup).not.toContain('data-testid="deck-save"');
    expect(markup).not.toContain('SALVAR');
    expect(markup).not.toContain('DECK ATUAL');
    expect(markup).not.toContain('data-testid="deck-search"');
    expect(markup).not.toContain('Buscar carta');
    expect(markup).not.toMatch(/ordenar|organizar/i);
    // Magias e equips mostram o ícone de atributo; nada de ícones de estrela/nível.
    expect(markup).toContain('/card-icons/attributes/att_spell.png');
    expect(markup).not.toContain('fm-card-star');
    expect(markup).toContain('data-testid="deck-sort"');
    expect(markup.indexOf('data-testid="deck-collection"')).toBeLessThan(markup.indexOf('data-testid="deck-list"'));
    expect([...markup.matchAll(/data-testid="deck-remove-/g)]).toHaveLength(40);
    expect(markup).toContain('Nenhuma carta dropada ainda');
  });

  it('renderiza o editor sem estados de animação ou saída', () => {
    const markup = renderToStaticMarkup(createElement(DeckEditor, { onBack: vi.fn() }));
    expect(markup).not.toContain('is-leaving');
    expect(markup).not.toContain('is-adding');
    expect(markup).not.toContain('is-removing');
    expect(markup).not.toContain('aria-busy');
    expect(markup).not.toContain('--deck-exit-delay');
  });

  it('bloqueia a quarta cópia de uma carta que já está três vezes no deck', () => {
    expect(canAddCardToDeck(3, 3, 39, true)).toBe(false);
    expect(canAddCardToDeck(4, 2, 39, true)).toBe(true);
  });

  it('não mostra avisos de toque/arrastar, nem a prévia aberta nem a zona de soltar', () => {
    const markup = renderToStaticMarkup(createElement(DeckEditor, { onBack: vi.fn() }));
    expect(markup).not.toContain('Toque para ver a carta ·');
    expect(markup).not.toContain('SOLTE AQUI');
    expect(markup).not.toContain('dk-hint');
    expect(markup).not.toContain('data-testid="deck-card-preview"');
    expect(markup).not.toContain('data-testid="deck-dropzone"');
    expect(markup).not.toContain('data-testid="deck-drag-ghost"');
    expect(markup).not.toContain('is-drop-ready');
    // tocar não remove mais: não há botão X nas cartas do deck
    expect(markup).not.toContain('dk-tile__x');
    expect(markup).toContain('Toque para ver a carta; arraste até a coleção para remover.');
  });

  it('explica por que uma carta não pode entrar no deck', () => {
    const card = { name: 'Kuriboh' };
    expect(deckAddBlockReason(card, 3, 0, 40, true)).toContain('40 cartas');
    expect(deckAddBlockReason(card, 5, 3, 39, true)).toContain('Limite de 3 cópias');
    expect(deckAddBlockReason(card, 1, 1, 39, true)).toContain('Você possui 1 cópia(s)');
    expect(deckAddBlockReason(card, 3, 0, 39, false)).toContain('não tem efeito implementado');
    expect(deckAddBlockReason(card, 3, 1, 39, true)).toBeNull();
  });
});
