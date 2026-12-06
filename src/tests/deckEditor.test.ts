import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DeckEditor } from '../components/DeckEditor';
import { db } from '../data';
import {
  defaultCollection,
  deckOwnershipErrors,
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

  it('recusa carta não suportada mesmo que possuída por drop', () => {
    useCollectionStore.getState().addDrop(681); // House of Adhesive Tape (armadilha)
    const withTrap = [...db.starterDeck.cards.slice(1), 681];
    const errors = useCollectionStore.getState().saveDeck(withTrap);
    expect(errors.some((error) => error.includes('não suportada'))).toBe(true);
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
    const duplicate = [...counts].find(([, copies]) => copies > 1);
    expect(duplicate).toBeDefined();
    const [id, copies] = duplicate as [number, number];
    useCollectionStore.setState({
      owned: { ...useCollectionStore.getState().owned, [id]: 1 },
    });
    useCollectionStore.getState().restoreStarterDeck();
    expect(useCollectionStore.getState().owned[id]).toBeGreaterThanOrEqual(copies);
    expect(validateCollectionDeck(useCollectionStore.getState().deck, useCollectionStore.getState().owned)).toEqual([]);
  });

  it('detecta cópias acima do que o jogador possui', () => {
    expect(deckOwnershipErrors([2, 2], { 2: 1 }).length).toBe(1);
  });
});

describe('editor de deck', () => {
  beforeEach(resetCollection);

  it('mostra a coleção de drops acima e o deck abaixo no DOM', () => {
    const markup = renderToStaticMarkup(createElement(DeckEditor, { onBack: vi.fn() }));
    expect(markup).toContain('data-testid="deck-editor"');
    expect(markup).toContain('CARTAS DROPADAS');
    expect(markup).toContain('SEU DECK');
    expect(markup).toContain('data-testid="deck-count"');
    expect(markup).toContain('40<i>/</i>40');
    expect(markup.indexOf('data-testid="deck-collection"')).toBeLessThan(markup.indexOf('data-testid="deck-list"'));
    expect([...markup.matchAll(/data-testid="deck-remove-/g)]).toHaveLength(40);
    expect(markup).toContain('Nenhuma carta dropada ainda');
  });

});
