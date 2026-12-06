import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FreeDuelScreen } from '../components/FreeDuelScreen';
import { hasDefeatedSimon, markSimonDefeated, recordSimonVictory } from '../ui/freeDuelProgress';

describe('Free Duel', () => {
  it('começa sem duelistas desbloqueados e não exibe o retrato de Simon', () => {
    const markup = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: false,
      onBack: vi.fn(),
      onSelectSimon: vi.fn(),
    }));

    expect(markup).toContain('data-testid="free-duel-empty"');
    expect(markup).not.toContain('data-testid="free-duel-simon"');
    expect(markup).not.toContain('/assets/portraits/simon-muran-centered.webp');
  });

  it('mostra Simon Muran com o retrato já existente após o desbloqueio', () => {
    const markup = renderToStaticMarkup(createElement(FreeDuelScreen, {
      simonUnlocked: true,
      onBack: vi.fn(),
      onSelectSimon: vi.fn(),
    }));

    expect(markup).toContain('data-testid="free-duel-simon"');
    expect(markup).toContain('SIMON MURAN');
    expect(markup).toContain('/assets/portraits/simon-muran-centered.webp');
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
    expect(recordSimonVictory(winAgainstSimon, 'Simon Muran', storage)).toBe(true);
    expect(hasDefeatedSimon(storage)).toBe(true);
  });
});
