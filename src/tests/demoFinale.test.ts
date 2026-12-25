import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DemoFinale } from '../components/DemoFinale';
import { ROYAL_GUARD_VICTORY_DIALOGUES } from '../data/demoFinale';
import type { GameState } from '../types/game';
import { getDuelReturnStep, shouldShowDemoFinale } from '../ui/storyFlow';

function createGame(winner: GameState['winner'], opponentName = 'Guarda Real'): GameState {
  return { winner, players: { opponent: { name: opponentName } } } as unknown as GameState;
}

describe('finalização da Demo', () => {
  it('só acontece ao vencer o Guarda Real no caminho da história', () => {
    expect(shouldShowDemoFinale('royal-guard-story', createGame('player'))).toBe(true);
    expect(shouldShowDemoFinale('royal-guard-story', createGame('opponent'))).toBe(false);
    expect(shouldShowDemoFinale('royal-guard-story', createGame('player', 'Seto'))).toBe(false);
    expect(shouldShowDemoFinale('free-duel', createGame('player'))).toBe(false);
    expect(shouldShowDemoFinale(null, createGame('player'))).toBe(false);
    expect(shouldShowDemoFinale('royal-guard-story', null)).toBe(false);
  });

  it('não altera o destino dos demais retornos de duelo', () => {
    expect(getDuelReturnStep('royal-guard-story', createGame('opponent'))).toBe('menu');
    expect(getDuelReturnStep('free-duel', createGame('player'))).toBe('free-duel');
  });

  it('tem diálogo só do Guarda Real e de Atem, com a pista do eclipse', () => {
    const speakers = new Set(ROYAL_GUARD_VICTORY_DIALOGUES.map(({ speaker }) => speaker));
    expect([...speakers].sort()).toEqual(['ATEM', 'GUARDA REAL']);
    expect(ROYAL_GUARD_VICTORY_DIALOGUES.some(({ text }) => text.includes('eclipse'))).toBe(true);
  });

  it('começa pelo diálogo, com o Guarda Real animado, e não mostra o botão de menu ainda', () => {
    const markup = renderToStaticMarkup(createElement(DemoFinale, { onComplete: vi.fn() }));
    expect(markup).toContain('data-testid="demo-finale-dialogue"');
    expect(markup).toContain('simon-intro--royal-guard');
    expect(markup).toContain('<canvas');
    expect(markup).not.toContain('demo-finale-menu');
    expect(markup).not.toContain('demo-finale-extra');
    expect(markup).not.toContain('demo-finale-free-duel');
  });
});
