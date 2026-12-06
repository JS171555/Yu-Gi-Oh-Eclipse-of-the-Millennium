import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FreeDuelScreen } from '../components/FreeDuelScreen';
import { getSimonDefeatCount, hasDefeatedSimon, markSimonDefeated, recordSimonVictory } from '../ui/freeDuelProgress';

describe('Free Duel', () => {
  it('começa sem duelistas desbloqueados e não exibe o retrato de Simon', () => {
    const markup = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: false,
      simonDefeatCount: 0,
      onBack: vi.fn(),
      onSelectSimon: vi.fn(),
    }));

    expect(markup).toContain('data-testid="free-duel-empty"');
    expect(markup).not.toContain('data-testid="free-duel-simon"');
    expect(markup).not.toContain('/assets/portraits/simon-muran-centered.webp');
  });

  it('mostra Simon, o retrato centralizado e a quantidade de vitórias após desbloqueá-lo', () => {
    const markup = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: true,
      simonDefeatCount: 2,
      onBack: vi.fn(),
      onSelectSimon: vi.fn(),
    }));

    expect(markup).toContain('data-testid="free-duel-simon"');
    expect(markup).toContain('SIMON MURAN');
    expect(markup).toContain('/assets/portraits/simon-muran-centered.webp');
    expect(markup).toMatch(/data-testid="free-duel-simon-defeats"[^>]*>2<\/span>/);
    expect(markup.indexOf('free-duelist-card__copy')).toBeLessThan(markup.indexOf('free-duel-simon-defeats'));
    expect(markup.indexOf('free-duel-simon-defeats')).toBeLessThan(markup.indexOf('free-duelist-card__action'));
    expect(markup).not.toContain('DERROTADO 2 VEZES');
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
  });
});
