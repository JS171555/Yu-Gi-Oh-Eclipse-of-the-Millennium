import { existsSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DuelistBar } from '../components/DuelistBar';
import { FreeDuelScreen } from '../components/FreeDuelScreen';
import { getDuelScenery } from '../components/ArenaScenery';
import { SpecialEventsScreen } from '../components/SpecialEventsScreen';
import { DARTZ_DUELIST_ID, IONA_DUELIST_ID, db } from '../data';
import { DARTZ_EPILOGUE_DIALOGUES, DARTZ_INTRO_DIALOGUES, DARTZ_INTRO_PROMPT, DARTZ_INTRO_TITLE } from '../data/dartzIntro';
import { isSupported } from '../engine/cardEffects';
import { createDuelistDeck, validateDeck } from '../engine/deckManager';
import { drawDropCard, dropTableCardIds, rollVictoryDrop } from '../engine/drops';
import { createGame } from '../engine/gameEngine';
import { useCollectionStore } from '../store/collectionStore';
import { getDartzDefeatCount, hasDefeatedDartz, readProgress, applyProgress, clearProgress, recordDartzVictory, type ProgressSnapshot } from '../ui/freeDuelProgress';
import { getDuelReturnStep, shouldShowDartzEpilogue } from '../ui/storyFlow';
import { getOpponentPortraitSrc } from '../ui/duelistPortraits';
import { createRng } from '../utils/random';

const POOLS = ['SAPow', 'BCD', 'SATec'] as const;

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

const eventProps = (overrides: Partial<Parameters<typeof SpecialEventsScreen>[0]> = {}) => ({
  ionaUnlocked: false,
  ionaDefeatCount: 0,
  onBack: vi.fn(),
  onStartEvent: vi.fn(),
  onStartDartzEvent: vi.fn(),
  ...overrides,
});

function wonGame(seed = 5) {
  const { state } = createGame({ seed, playerDeck: db.starterDeck.cards, duelistId: DARTZ_DUELIST_ID });
  state.winner = 'player';
  return state;
}

describe('evento de Natal do Dartz', () => {
  it('mostra o card de Dartz na tela Extra ao lado do evento de Iona', () => {
    const markup = renderToStaticMarkup(createElement(SpecialEventsScreen, eventProps()));
    expect(markup).toContain('A Maldição');
    expect(markup).toContain('O Natal Perdido');
    expect(markup).toContain('de Atlântida');
    expect(markup).toContain('Uma noite especial desperta antigas lembranças nas ruínas de Atlântida.');
    expect(markup).toContain('src="/assets/events/dartz-winter-minimap.webp"');
    expect(markup).toContain('data-testid="special-event-dartz-map"');
    expect(markup).toContain('data-testid="special-event-dartz-start"');
    expect(markup).toContain('data-testid="special-event-dartz-progress"');
    expect((markup.match(/class="special-event-card"/g) ?? []).length).toBe(2);
  });

  it('mantém o evento de Iona inalterado e com progresso independente', () => {
    const markup = renderToStaticMarkup(createElement(SpecialEventsScreen, eventProps({ ionaUnlocked: true, ionaDefeatCount: 2, dartzUnlocked: true, dartzDefeatCount: 1 })));
    expect(markup).toContain('ALMA LIBERTA · 2 VITÓRIAS');
    expect(markup).toContain('NATAL RECORDADO · 1 VITÓRIA');
    expect(markup).toContain('data-testid="special-event-map"');
    expect(markup).toContain('data-testid="special-event-start"');
    expect(markup).toContain('aria-label="Jogar novamente A Maldição de Atlântida"');
    expect(markup).toContain('aria-label="Jogar novamente O Natal Perdido de Atlântida"');
    const onlyIona = renderToStaticMarkup(createElement(SpecialEventsScreen, eventProps({ ionaUnlocked: true, ionaDefeatCount: 2 })));
    expect(onlyIona).toContain('ALMA LIBERTA · 2 VITÓRIAS');
    expect(onlyIona).toContain('DESAFIO DISPONÍVEL');
  });

  it('usa a mesma animação com cor configurável: vermelha para Iona, branca para Dartz', () => {
    const css = readFileSync('src/index.css', 'utf8');
    expect(css).toContain('.special-event-transition--white');
    expect(css).toMatch(/\.special-event-transition \{[^}]*--event-transition-bg: radial-gradient\(ellipse at 50% 46%, rgba\(119, 8, 27/);
    expect(css).toMatch(/\.special-event-transition--white \{[^}]*rgba\(255, 255, 255/);
    expect(css.match(/@keyframes special-event-red-suspense/g)?.length).toBe(1);
    const screen = readFileSync('src/components/SpecialEventsScreen.tsx', 'utf8');
    expect(screen).toContain("transitioningEvent === 'dartz' ? ' special-event-transition--white'");
  });

  it('tem introdução independente com título, falas e chamada finais', () => {
    expect(DARTZ_INTRO_TITLE).toBe('ATLÂNTIDA · O NATAL PERDIDO');
    expect(DARTZ_INTRO_PROMPT).toBe('TOQUE PARA COMEÇAR O DUELO');
    expect(DARTZ_INTRO_DIALOGUES).toHaveLength(10);
    expect(DARTZ_INTRO_DIALOGUES[0].text).toBe('Há quanto tempo... Uma noite tão silenciosa quanto esta não era vista em Atlântida há milênios.');
    expect(DARTZ_INTRO_DIALOGUES.at(-1)?.text).toBe('Prepare suas cartas, duelista. Que este seja um duelo digno de uma noite inesquecível!');
    expect(DARTZ_EPILOGUE_DIALOGUES).toHaveLength(5);
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app).toContain('DARTZ_INTRO_DIALOGUES');
    expect(app).toContain('variant="dartz"');
  });

  it('registra o duelista 42 sem alterar os existentes', () => {
    const dartz = db.duelists.find((d) => d.id === 42);
    expect(DARTZ_DUELIST_ID).toBe(42);
    expect(dartz).toEqual({ id: 42, name: 'Dartz', handSize: 14 });
    expect(db.duelists.find((d) => d.id === IONA_DUELIST_ID)?.name).toBe('Iona (Demônio)');
    expect(db.duelists.find((d) => d.id === 1)?.name).toBe('Simon Muran');
  });

  it('monta o deck só com cartas reais e suportadas, válido para várias sementes', () => {
    const pool = db.getDeckPool(DARTZ_DUELIST_ID);
    expect(pool.reduce((sum, [, w]) => sum + w, 0)).toBe(2048);
    for (const [id] of pool) {
      expect(() => db.getCard(id)).not.toThrow();
      expect(isSupported(db.getCard(id))).toBe(true);
    }
    for (let seed = 1; seed <= 30; seed += 1) {
      const deck = createDuelistDeck(DARTZ_DUELIST_ID, createRng(seed));
      expect(validateDeck(deck, { requireSupported: true })).toEqual([]);
    }
  });

  it('tem um deck mediano: sem cartas muito fortes em quantidade e ATK médio moderado', () => {
    const pool = db.getDeckPool(DARTZ_DUELIST_ID);
    const monsters = pool.filter(([id]) => db.getCard(id).kind === 'monster');
    const strong = monsters.filter(([id]) => (db.getCard(id).atk ?? 0) >= 1900).reduce((sum, [, w]) => sum + w, 0);
    expect(strong).toBeLessThanOrEqual(2048 * 0.02);
    const totalW = monsters.reduce((sum, [, w]) => sum + w, 0);
    const avg = monsters.reduce((sum, [id, w]) => sum + (db.getCard(id).atk ?? 0) * w, 0) / totalW;
    expect(avg).toBeGreaterThan(1100);
    expect(avg).toBeLessThan(1500);
    for (const banned of [348, 657, 304, 710]) expect(pool.some(([id]) => id === banned)).toBe(false);
  });

  it('tem os três pools de drop somando 2048, todos dentro do deck de Dartz', () => {
    const deckIds = new Set(db.getDeckPool(DARTZ_DUELIST_ID).map(([id]) => id));
    for (const kind of POOLS) {
      const pool = db.getDropPool(DARTZ_DUELIST_ID, kind);
      expect(pool.reduce((sum, [, p]) => sum + p, 0)).toBe(2048);
      for (const [id] of pool) expect(deckIds.has(id)).toBe(true);
    }
  });

  it('cartas boas dropam raramente: fortes ≤ 8% e médias ≤ 25% em qualquer rank; Umi é rara', () => {
    const chance = (kind: (typeof POOLS)[number], test: (id: number) => boolean) =>
      db.getDropPool(DARTZ_DUELIST_ID, kind).filter(([id]) => test(id)).reduce((s, [, p]) => s + p, 0) / 2048;
    const strong = (id: number) => { const c = db.getCard(id); return c.kind !== 'monster' || c.atk >= 1800 || c.def >= 2000; };
    const mid = (id: number) => strong(id) || db.getCard(id).atk >= 1600;
    for (const kind of POOLS) {
      expect(chance(kind, strong)).toBeLessThanOrEqual(0.08);
      expect(chance(kind, mid)).toBeLessThanOrEqual(0.25);
    }
    // as duas cartas mais fortes (Aqua Dragon e Sea King Dragon) ficam abaixo de 1% juntas
    expect(chance('SAPow', (id) => id === 442 || id === 443)).toBeLessThan(0.01);
    expect(chance('SATec', (id) => id === 334)).toBeLessThanOrEqual(0.03);
  });

  it('a primeira vitória libera o Free Duel, incrementa o contador e persiste após recarregar', () => {
    const storage = memoryStorage();
    expect(hasDefeatedDartz(storage)).toBe(false);
    expect(recordDartzVictory(wonGame(), 'Dartz', storage)).toBe(true);
    expect(hasDefeatedDartz(storage)).toBe(true);
    expect(recordDartzVictory(wonGame(6), 'Dartz', storage)).toBe(true);
    expect(getDartzDefeatCount(storage)).toBe(2);
    const reloaded = memoryStorage();
    for (const [k, v] of storage.values) reloaded.values.set(k, v);
    expect(getDartzDefeatCount(reloaded)).toBe(2);
    const snapshot: ProgressSnapshot = readProgress(storage);
    expect(snapshot.dartzDefeatCount).toBe(2);
    const other = memoryStorage();
    applyProgress(snapshot, other);
    expect(getDartzDefeatCount(other)).toBe(2);
    clearProgress(other);
    expect(getDartzDefeatCount(other)).toBe(0);
  });

  it('não conta derrota nem vitória contra outro duelista e não mistura com Iona', () => {
    const storage = memoryStorage();
    const lost = wonGame();
    lost.winner = 'opponent';
    expect(recordDartzVictory(lost, 'Dartz', storage)).toBe(false);
    const iona = createGame({ seed: 1, playerDeck: db.starterDeck.cards, duelistId: IONA_DUELIST_ID }).state;
    iona.winner = 'player';
    expect(recordDartzVictory(iona, 'Dartz', storage)).toBe(false);
    expect(getDartzDefeatCount(storage)).toBe(0);
  });

  it('epílogo só na primeira vitória; derrota volta para Extra', () => {
    const game = wonGame();
    expect(shouldShowDartzEpilogue(true, game)).toBe(true);
    expect(shouldShowDartzEpilogue(false, game)).toBe(false);
    const lost = wonGame();
    lost.winner = 'opponent';
    expect(shouldShowDartzEpilogue(true, lost)).toBe(false);
    expect(getDuelReturnStep('dartz-intro', lost)).toBe('special-events');
  });

  it('usa o cenário nevado de Atlântida (desktop e mobile) no duelo do Dartz', () => {
    const scenery = getDuelScenery(DARTZ_DUELIST_ID);
    expect(scenery.id).toBe('dartz');
    expect(scenery.desktopSrc).toBe('/assets/intro/dartz-winter-desktop.webp');
    expect(scenery.mobileSrc).toBe('/assets/intro/dartz-winter-mobile.webp');
    expect(existsSync(`public${scenery.desktopSrc}`)).toBe(true);
    expect(existsSync(`public${scenery.mobileSrc}`)).toBe(true);
    expect(getDuelScenery(IONA_DUELIST_ID).id).toBe('iona');
    expect(getDuelScenery(1).id).toBe('simon');
  });

  it('usa o personagem transparente fornecido e o retrato derivado dele', () => {
    for (const file of ['public/assets/intro/dartz-winter.webp', 'public/assets/portraits/dartz-centered.webp']) {
      const bytes = readFileSync(file);
      expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
      expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
      // VP8X com o bit de alfa (0x10) ou quadro VP8L/ALPH indicam canal transparente.
      const chunk = bytes.subarray(12, 16).toString();
      const hasAlpha = chunk === 'VP8L' || (chunk === 'VP8X' && (bytes[20] & 0x10) !== 0);
      expect(hasAlpha).toBe(true);
    }
    expect(getOpponentPortraitSrc(DARTZ_DUELIST_ID)).toBe('/assets/portraits/dartz-centered.webp');
    const state = createGame({ seed: 3, playerDeck: db.starterDeck.cards, duelistId: DARTZ_DUELIST_ID }).state;
    expect(renderToStaticMarkup(createElement(DuelistBar, { game: state, owner: 'opponent' }))).toContain('/assets/portraits/dartz-centered.webp');
  });

  it('Free Duel mostra Dartz só após a primeira vitória, com nome, rótulo e contador', () => {
    const locked = renderToStaticMarkup(createElement(FreeDuelScreen, { simonUnlocked: false, simonDefeatCount: 0, onBack: vi.fn(), onSelectDuelist: vi.fn() }));
    expect(locked).not.toContain('free-duel-dartz');
    const open = renderToStaticMarkup(createElement(FreeDuelScreen, { simonUnlocked: false, simonDefeatCount: 0, dartzUnlocked: true, dartzDefeatCount: 3, onBack: vi.fn(), onSelectDuelist: vi.fn() }));
    expect(open).toContain('data-testid="free-duel-dartz"');
    expect(open).toContain('<strong>DARTZ</strong>');
    expect(open).toContain('REI DE ATLÂNTIDA');
    expect(open).toContain('data-testid="free-duel-dartz-defeats"');
    expect(open).toContain('/assets/portraits/dartz-centered.webp');
    expect(open).toContain('/assets/duel-buttons/mobile/attack.webp');
    expect(open).not.toContain('free-duel-empty-state');
  });

  it('duelos repetidos concedem cartas do pool de Dartz e registram na coleção', () => {
    const allowed = new Set(dropTableCardIds(DARTZ_DUELIST_ID));
    for (const kind of POOLS) {
      for (let seed = 1; seed <= 25; seed += 1) expect(allowed.has(drawDropCard(DARTZ_DUELIST_ID, kind, createRng(seed)))).toBe(true);
    }
    const state = wonGame(11);
    const drop = rollVictoryDrop(state);
    expect(allowed.has(drop.cardId)).toBe(true);
    const before = useCollectionStore.getState().drops.length;
    const { copies } = useCollectionStore.getState().addDrop(drop.cardId, DARTZ_DUELIST_ID);
    expect(copies).toBeGreaterThan(0);
    expect(useCollectionStore.getState().drops.length).toBe(before + 1);
    expect(useCollectionStore.getState().owned[drop.cardId]).toBeGreaterThan(0);
    expect(() => useCollectionStore.getState().addDrop(1, DARTZ_DUELIST_ID)).toThrow();
  });

  it('não altera drops nem decks dos demais duelistas', () => {
    expect(db.getDropPool(IONA_DUELIST_ID, 'SAPow')).toEqual([[97, 2048]]);
    for (const d of db.duelists) {
      if (d.id === DARTZ_DUELIST_ID) continue;
      for (const kind of POOLS) expect(db.getDropPool(d.id, kind).reduce((s, [, p]) => s + p, 0)).toBe(2048);
    }
  });
});

describe('Extra: fundo acompanha o card do evento', () => {
  it('renderiza um fundo por evento e começa no fundo do primeiro card (Natal)', () => {
    const markup = renderToStaticMarkup(createElement(SpecialEventsScreen, eventProps()));
    expect(markup).toContain('data-active-event="0"');
    expect(markup).toContain('data-testid="special-events-bg-atlantis"');
    expect(markup.match(/special-events-screen__landscape/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('o Natal vem primeiro (com neve) e a Maldição de Atlântida em segundo', () => {
    const markup = renderToStaticMarkup(createElement(SpecialEventsScreen, eventProps()));
    expect(markup.indexOf('special-events-slide-0')).toBeLessThan(markup.indexOf('special-events-slide-1'));
    const slide0 = markup.slice(markup.indexOf('special-events-slide-0'), markup.indexOf('special-events-slide-1'));
    expect(slide0).toContain('O Natal Perdido');
    expect(markup.slice(markup.indexOf('special-events-slide-1'))).toContain('A Maldição');
    expect(markup).toContain('data-testid="menu-snow"');
  });
});
