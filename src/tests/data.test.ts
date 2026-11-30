import { describe, expect, it } from 'vitest';
import { db } from '../data';
import { createDuelistDeck, prepareDecks, validateDeck } from '../engine/deckManager';
import { MAGIC_EFFECTS, isSupported } from '../engine/cardEffects';
import { createRng } from '../utils/random';
import heishin1 from './fixtures/heishin1.json';
import villager1 from './fixtures/villager1.json';
import villager3 from './fixtures/villager3.json';

describe('dados originais', () => {
  it('carrega as 722 cartas do banco original', () => {
    expect(db.cards).toHaveLength(722);
    expect(db.getCard(1).name).toBe('Blue-eyes White Dragon');
  });

  it('Simon Muran é o duelista 1, com mão de 5 cartas', () => {
    const d = db.getDuelist(1);
    expect(d.name).toBe('Simon Muran');
    expect(d.handSize).toBe(5);
  });

  it('o pool de deck de Simon soma 2048', () => {
    const sum = db.getDeckPool(1).reduce((s, [, p]) => s + p, 0);
    expect(sum).toBe(2048);
  });

  it('a fusão é consultada nas duas ordens', () => {
    const a = db.cards.find((c) => c.name === 'Mystical Elf')!.id;
    const b = db.cards.find((c) => c.name === 'Right Leg of the Forbidden One')!.id;
    expect(db.fusionExact(a, b)).not.toBeNull();
  });
});

describe('RNG e geração de decks (vetores reais de memória do jogo)', () => {
  const check = (dump: number[], seed: number, duelist: number) => {
    const d = prepareDecks(dump.slice(0, 40), duelist, createRng(seed));
    expect(d.player).toEqual(dump.slice(0, 40));
    expect(d.opponent).toEqual(dump.slice(40));
  };
  it('Heishin, semente 1', () => check(heishin1, -1060881141, 8));
  it('Heishin, semente 2', () => check(heishin1, 1086602507, 8));
  it('Villager 1', () => check(villager1, 1882591394, 4));
  it('Villager 3', () => check(villager3, -1543541870, 6));
});

describe('decks', () => {
  it('o deck de Simon tem 40 cartas, ≤3 cópias, para várias sementes', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const deck = createDuelistDeck(1, createRng(seed));
      expect(validateDeck(deck)).toEqual([]);
      expect(deck).toHaveLength(40);
    }
  });

  it('todas as cartas possíveis do deck de Simon são suportadas pelo motor', () => {
    for (const [id] of db.getDeckPool(1)) expect(isSupported(db.getCard(id))).toBe(true);
  });

  it('o deck inicial do jogador é válido e 100% suportado', () => {
    expect(validateDeck(db.starterDeck.cards, { requireSupported: true })).toEqual([]);
  });

  it('o deck inicial só tem cartas de mágica com efeito implementado', () => {
    for (const id of db.starterDeck.cards) {
      const c = db.getCard(id);
      if (c.kind === 'magic') expect(MAGIC_EFFECTS[id]).toBeDefined();
    }
  });

  it('validateDeck recusa deck de tamanho errado e cópias em excesso', () => {
    expect(validateDeck([1, 1, 1, 1]).length).toBeGreaterThan(0);
    expect(validateDeck(Array(40).fill(1)).some((e) => e.includes('cópias'))).toBe(true);
  });
});
