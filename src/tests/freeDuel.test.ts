import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FreeDuelScreen } from '../components/FreeDuelScreen';
import { DuelistBar } from '../components/DuelistBar';
import { createGame } from '../engine/gameEngine';
import { db, IONA_DUELIST_ID, ROYAL_GUARD_DUELIST_ID } from '../data';
import { createDuelistDeck, validateDeck } from '../engine/deckManager';
import { isSupported } from '../engine/cardEffects';
import { drawDropCard } from '../engine/drops';
import { getIonaDefeatCount, getRoyalGuardDefeatCount, getSimonDefeatCount, hasDefeatedIona, hasDefeatedRoyalGuard, hasDefeatedSimon, markSimonDefeated, recordIonaVictory, recordRoyalGuardVictory, recordSimonVictory } from '../ui/freeDuelProgress';
import { createRng } from '../utils/random';

describe('Free Duel', () => {
  it('mantém Iona bloqueada no Free Duel até vencer seu duelo narrativo', () => {
    const markup = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: false,
      simonDefeatCount: 0,
      onBack: vi.fn(),
      onSelectDuelist: vi.fn(),
    }));

    expect(markup).not.toContain('data-testid="free-duel-iona"');
    expect(markup).toContain('data-testid="free-duel-empty-state"');
    expect(markup).toContain('NENHUM DUELISTA LIBERADO');
    expect(markup).not.toContain('data-testid="free-duel-simon"');
    expect(markup).not.toContain('data-testid="free-duel-royal-guard"');
  });

  it('renderiza a seleção de duelistas sem classes de animação ou botões desabilitados', () => {
    const markup = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: true,
      simonDefeatCount: 0,
      onBack: vi.fn(),
      onSelectDuelist: vi.fn(),
    }));

    expect(markup).not.toContain('is-leaving');
    expect(markup).not.toContain('disabled=""');
  });

  it('exibe Iona no Free Duel somente após marcar o desbloqueio', () => {
    const markup = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: false,
      simonDefeatCount: 0,
      ionaUnlocked: true,
      onBack: vi.fn(),
      onSelectDuelist: vi.fn(),
    }));
    expect(markup).toContain('data-testid="free-duel-iona"');
    expect(markup).toContain('IONA');
    expect(markup).toContain('DEMÔNIO · SENHORA DOS MORTOS');
    expect(markup).toContain('/assets/portraits/iona-demon-centered.webp');
  });

  it('mostra o contador de vitórias da Iona separado do contador de Simon', () => {
    const markup = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: true,
      simonDefeatCount: 7,
      ionaUnlocked: true,
      ionaDefeatCount: 3,
      onBack: vi.fn(),
      onSelectDuelist: vi.fn(),
    }));

    expect(markup).toMatch(/data-testid="free-duel-iona-defeats"[^>]*>3<\/span>/);
    expect(markup).toMatch(/data-testid="free-duel-simon-defeats"[^>]*>7<\/span>/);
    expect(markup).toContain('Iniciar duelo contra Iona, Demônio. Derrotada 3 vezes');
    expect(markup.indexOf('free-duel-iona-defeats')).toBeLessThan(markup.indexOf('free-duel-simon-defeats'));
  });

  it('mostra Simon, o retrato centralizado e a quantidade de vitórias após desbloqueá-lo', () => {
    const markup = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: true,
      simonDefeatCount: 2,
      ionaUnlocked: false,
      onBack: vi.fn(),
      onSelectDuelist: vi.fn(),
    }));

    expect(markup).toContain('data-testid="free-duel-simon"');
    expect(markup).toContain('SIMON MURAN');
    expect(markup).toContain('/assets/portraits/simon-muran-centered.webp');
    expect(markup).toMatch(/data-testid="free-duel-simon-defeats"[^>]*>2<\/span>/);
    expect(markup.indexOf('free-duelist-card__copy')).toBeLessThan(markup.indexOf('free-duel-simon-defeats'));
    expect(markup.indexOf('free-duel-simon-defeats')).toBeLessThan(markup.lastIndexOf('free-duelist-card__action'));
    expect(markup).not.toContain('DERROTADO 2 VEZES');
    expect(markup).not.toContain('data-testid="free-duel-iona"');
  });

  it('exibe o Guarda Real no Free Duel somente após o desbloqueio', () => {
    const locked = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: false,
      simonDefeatCount: 0,
      royalGuardUnlocked: false,
      onBack: vi.fn(),
      onSelectDuelist: vi.fn(),
    }));
    expect(locked).not.toContain('data-testid="free-duel-royal-guard"');

    const unlocked = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: false,
      simonDefeatCount: 0,
      royalGuardUnlocked: true,
      royalGuardDefeatCount: 2,
      onBack: vi.fn(),
      onSelectDuelist: vi.fn(),
    }));
    expect(unlocked).toContain('data-testid="free-duel-royal-guard"');
    expect(unlocked).toContain('GUARDA REAL');
    expect(unlocked).toContain('PROTETOR DO PALÁCIO');
    expect(unlocked).toContain('/assets/portraits/royal-guard-centered.webp');
    expect(unlocked).toMatch(/data-testid="free-duel-royal-guard-defeats"[^>]*>2<\/span>/);
    expect(unlocked).not.toContain('data-testid="free-duel-empty-state"');
  });

  it('inicia um duelo funcional contra o Guarda Real com deck médio de cartas suportadas', () => {
    const { state } = createGame({ seed: 4101, playerDeck: db.starterDeck.cards, duelistId: ROYAL_GUARD_DUELIST_ID });
    expect(db.getDuelist(ROYAL_GUARD_DUELIST_ID)).toEqual({ id: 41, name: 'Guarda Real', handSize: 5 });
    expect(state.opponentId).toBe(ROYAL_GUARD_DUELIST_ID);
    expect(state.players.opponent.name).toBe('Guarda Real');

    const pool = db.getDeckPool(ROYAL_GUARD_DUELIST_ID);
    expect(pool.reduce((total, [, weight]) => total + weight, 0)).toBe(2048);
    const cardsInPool = pool.map(([id]) => db.getCard(id));
    expect(cardsInPool.some((card) => card.kind === 'monster' && card.type === 'Warrior')).toBe(true);
    expect(cardsInPool.some((card) => card.kind === 'equip')).toBe(true);
    expect(cardsInPool.some((card) => card.kind === 'magic')).toBe(true);
    expect(cardsInPool.every(isSupported)).toBe(true);

    const monsters = cardsInPool.filter((card) => card.kind === 'monster');
    const averageAttack = monsters.reduce((sum, card) => sum + card.atk, 0) / monsters.length;
    expect(averageAttack).toBeGreaterThan(1200);
    expect(averageAttack).toBeLessThan(1500);
    expect(Math.max(...monsters.map((card) => card.atk))).toBe(1900);
    for (let seed = 1; seed <= 100; seed += 1) {
      const deck = createDuelistDeck(ROYAL_GUARD_DUELIST_ID, createRng(seed));
      expect(deck).toHaveLength(40);
      expect(validateDeck(deck, { requireSupported: true })).toEqual([]);
    }
  });

  it('sorteia em todos os ranks apenas drops do pool oficial do Guarda Real', () => {
    for (const kind of ['SAPow', 'BCD', 'SATec'] as const) {
      const pool = db.getDropPool(ROYAL_GUARD_DUELIST_ID, kind);
      expect(pool.reduce((total, [, weight]) => total + weight, 0)).toBe(2048);
      const poolCards = new Set(pool.map(([cardId]) => cardId));
      expect(poolCards.size).toBe(pool.length);
      for (const cardId of poolCards) expect(db.getCard(cardId)).toBeDefined();
      for (let seed = 1; seed <= 100; seed += 1) {
        expect(poolCards.has(drawDropCard(ROYAL_GUARD_DUELIST_ID, kind, createRng(seed)))).toBe(true);
      }
    }
  });

  it('inicia o motor contra Iona com um deck temático de 40 cartas suportadas', () => {
    const { state } = createGame({ seed: 4096, playerDeck: db.starterDeck.cards, duelistId: IONA_DUELIST_ID });
    expect(db.getDuelist(IONA_DUELIST_ID).name).toBe('Iona (Demônio)');
    expect(state.opponentId).toBe(IONA_DUELIST_ID);
    expect(state.players.opponent.name).toBe('Iona (Demônio)');

    const pool = db.getDeckPool(IONA_DUELIST_ID);
    expect(pool.reduce((total, [, weight]) => total + weight, 0)).toBe(2048);
    const cardsInPool = pool.map(([id]) => db.getCard(id));
    const monsters = cardsInPool.filter((card) => card.kind === 'monster');
    expect(monsters.length).toBeGreaterThan(0);
    expect(monsters.every((card) => card.type === 'Zombie' || card.type === 'Fiend')).toBe(true);
    expect(Math.max(...monsters.map((card) => card.atk ?? 0))).toBeLessThanOrEqual(1600);
    const monsterEntries = pool.filter(([id]) => db.getCard(id).kind === 'monster');
    const monsterWeight = monsterEntries.reduce((total, [, weight]) => total + weight, 0);
    const weightedMonsterAttack = monsterEntries.reduce((total, [id, weight]) => total + db.getCard(id).atk! * weight, 0) / monsterWeight;
    expect(weightedMonsterAttack).toBeLessThan(1100);
    expect(cardsInPool.some((card) => card.kind === 'magic')).toBe(true);
    expect(cardsInPool.some((card) => card.kind === 'equip')).toBe(true);

    const deck = createDuelistDeck(IONA_DUELIST_ID, createRng(4096));
    expect(deck).toHaveLength(40);
    expect(validateDeck(deck, { requireSupported: true })).toEqual([]);
  });

  it('mostra o retrato correspondente na barra de LP sem alterar o de Simon', () => {
    const iona = createGame({ seed: 77, playerDeck: db.starterDeck.cards, duelistId: IONA_DUELIST_ID }).state;
    const simon = createGame({ seed: 77, playerDeck: db.starterDeck.cards, duelistId: 1 }).state;
    const royalGuard = createGame({ seed: 77, playerDeck: db.starterDeck.cards, duelistId: ROYAL_GUARD_DUELIST_ID }).state;
    const ionaMarkup = renderToStaticMarkup(createElement(DuelistBar, { game: iona, owner: 'opponent' }));
    const simonMarkup = renderToStaticMarkup(createElement(DuelistBar, { game: simon, owner: 'opponent' }));
    const royalGuardMarkup = renderToStaticMarkup(createElement(DuelistBar, { game: royalGuard, owner: 'opponent' }));

    expect(ionaMarkup).toContain('/assets/portraits/iona-demon-centered.webp');
    expect(ionaMarkup).not.toContain('/assets/portraits/simon-muran-centered.webp');
    expect(simonMarkup).toContain('/assets/portraits/simon-muran-centered.webp');
    expect(royalGuardMarkup).toContain('/assets/portraits/royal-guard-centered.webp');
    expect(royalGuardMarkup).not.toContain('/assets/portraits/simon-muran-centered.webp');
  });

  it('usa Dragon Zombie como único drop em todos os ranks e sementes', () => {
    const pools = db.getDropPools(IONA_DUELIST_ID);
    for (const kind of ['SAPow', 'BCD', 'SATec'] as const) {
      expect(pools[kind]).toEqual([[97, 2048]]);
      for (let seed = 1; seed <= 20; seed += 1) {
        expect(drawDropCard(IONA_DUELIST_ID, kind, createRng(seed))).toBe(97);
      }
    }
    expect(db.getCard(97)).toMatchObject({ name: 'Dragon Zombie', type: 'Zombie', atk: 1600, def: 0 });
  });

  it('persiste o desbloqueio da primeira vitória', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };

    expect(hasDefeatedSimon(storage)).toBe(false);
    markSimonDefeated(storage);
    expect(hasDefeatedSimon(storage)).toBe(true);
  });

  it('conta vitórias contra Simon e migra o desbloqueio antigo como uma vitória', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    const winAgainstSimon = {
      winner: 'player',
      players: { opponent: { name: 'Simon Muran' } },
    } as Parameters<typeof recordSimonVictory>[0];

    expect(getSimonDefeatCount(storage)).toBe(0);
    expect(recordSimonVictory(winAgainstSimon, 'Simon Muran', storage)).toBe(true);
    expect(getSimonDefeatCount(storage)).toBe(1);
    expect(recordSimonVictory(winAgainstSimon, 'Simon Muran', storage)).toBe(true);
    expect(getSimonDefeatCount(storage)).toBe(2);

    const legacyValues = new Map<string, string>([['eclipse-millennium:simon-defeated', 'true']]);
    const legacyStorage = {
      getItem: (key: string) => legacyValues.get(key) ?? null,
      setItem: (key: string, value: string) => { legacyValues.set(key, value); },
    };
    expect(getSimonDefeatCount(legacyStorage)).toBe(1);
  });

  it('persiste o desbloqueio da Iona apenas após uma vitória contra ela', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    const winAgainstIona = { winner: 'player', players: { opponent: { name: 'Iona (Demônio)' } } } as Parameters<typeof recordIonaVictory>[0];
    const lossAgainstIona = { winner: 'opponent', players: { opponent: { name: 'Iona (Demônio)' } } } as Parameters<typeof recordIonaVictory>[0];
    const winAgainstOther = { winner: 'player', players: { opponent: { name: 'Outro duelista' } } } as Parameters<typeof recordIonaVictory>[0];

    expect(hasDefeatedIona(storage)).toBe(false);
    expect(getIonaDefeatCount(storage)).toBe(0);
    expect(recordIonaVictory(lossAgainstIona, undefined, storage)).toBe(false);
    expect(recordIonaVictory(winAgainstOther, undefined, storage)).toBe(false);
    expect(hasDefeatedIona(storage)).toBe(false);
    expect(getIonaDefeatCount(storage)).toBe(0);
    expect(recordIonaVictory(winAgainstIona, undefined, storage)).toBe(true);
    expect(hasDefeatedIona(storage)).toBe(true);
    expect(getIonaDefeatCount(storage)).toBe(1);
    expect(values.get('eclipse-millennium:iona-defeated')).toBe('true');
    expect(values.get('eclipse-millennium:iona-defeat-count')).toBe('1');
    expect(getSimonDefeatCount(storage)).toBe(0);

    expect(recordIonaVictory(winAgainstIona, undefined, storage)).toBe(true);
    expect(getIonaDefeatCount(storage)).toBe(2);

    const legacyValues = new Map<string, string>([['eclipse-millennium:iona-defeated', 'true']]);
    const legacyStorage = {
      getItem: (key: string) => legacyValues.get(key) ?? null,
      setItem: (key: string, value: string) => { legacyValues.set(key, value); },
    };
    expect(getIonaDefeatCount(legacyStorage)).toBe(1);
  });

  it('desbloqueia o Guarda Real na primeira vitória e conta as revanches', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    const winAgainstGuard = { winner: 'player', players: { opponent: { name: 'Guarda Real' } } } as Parameters<typeof recordRoyalGuardVictory>[0];
    const lossAgainstGuard = { winner: 'opponent', players: { opponent: { name: 'Guarda Real' } } } as Parameters<typeof recordRoyalGuardVictory>[0];
    const winAgainstOther = { winner: 'player', players: { opponent: { name: 'Simon Muran' } } } as Parameters<typeof recordRoyalGuardVictory>[0];

    expect(hasDefeatedRoyalGuard(storage)).toBe(false);
    expect(getRoyalGuardDefeatCount(storage)).toBe(0);
    expect(recordRoyalGuardVictory(lossAgainstGuard, undefined, storage)).toBe(false);
    expect(recordRoyalGuardVictory(winAgainstOther, undefined, storage)).toBe(false);
    expect(hasDefeatedRoyalGuard(storage)).toBe(false);
    expect(recordRoyalGuardVictory(winAgainstGuard, undefined, storage)).toBe(true);
    expect(hasDefeatedRoyalGuard(storage)).toBe(true);
    expect(getRoyalGuardDefeatCount(storage)).toBe(1);
    expect(values.get('eclipse-millennium:royal-guard-defeated')).toBe('true');
    expect(values.get('eclipse-millennium:royal-guard-defeat-count')).toBe('1');
    expect(recordRoyalGuardVictory(winAgainstGuard, undefined, storage)).toBe(true);
    expect(getRoyalGuardDefeatCount(storage)).toBe(2);
    expect(getSimonDefeatCount(storage)).toBe(0);
  });

  it('registra apenas vitórias contra Simon Muran', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    const winAgainstSimon = {
      winner: 'player',
      players: { opponent: { name: 'Simon Muran' } },
    } as Parameters<typeof recordSimonVictory>[0];
    const winAgainstOther = {
      winner: 'player',
      players: { opponent: { name: 'Outro duelista' } },
    } as Parameters<typeof recordSimonVictory>[0];
    const lossAgainstSimon = {
      winner: 'opponent',
      players: { opponent: { name: 'Simon Muran' } },
    } as Parameters<typeof recordSimonVictory>[0];

    expect(recordSimonVictory(winAgainstOther, 'Simon Muran', storage)).toBe(false);
    expect(recordSimonVictory(lossAgainstSimon, 'Simon Muran', storage)).toBe(false);
    expect(hasDefeatedSimon(storage)).toBe(false);
    expect(getSimonDefeatCount(storage)).toBe(0);
    expect(recordSimonVictory(winAgainstSimon, 'Simon Muran', storage)).toBe(true);
    expect(hasDefeatedSimon(storage)).toBe(true);
    expect(getSimonDefeatCount(storage)).toBe(1);
    expect(getIonaDefeatCount(storage)).toBe(0);
  });
});
