import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MonsterSlot } from '../components/MonsterSlot';
import { SpellSlot } from '../components/SpellSlot';
import { db } from '../data';
import type { PlayerId } from '../types/player';
import { mon, baseGame } from './helpers';

const mockUi = vi.hoisted(() => ({ state: {} as Record<string, unknown> }));

vi.mock('../ui/uiStore', () => ({
  useUiStore: (selector: (state: Record<string, unknown>) => unknown) => selector(mockUi.state),
}));

function setMockUiFocus(focus: Record<string, unknown>) {
  mockUi.state = {
    fx: {},
    ghosts: [],
    attackerSlot: null,
    selection: [],
    invocationInProgress: false,
    fusionPreviewPhase: 'idle',
    fieldTarget: null,
    equipActivationTarget: null,
    focus,
    setFocus: vi.fn(),
    toggleFieldTarget: vi.fn(),
    setEquipActivationTarget: vi.fn(),
    showToast: vi.fn(),
  };
}

afterEach(() => {
  mockUi.state = {};
});

describe('seleção visual de cartas viradas para baixo', () => {
  it.each(['magic', 'equip', 'trap'] as const)('marca carta %s oculta como selecionada', (kind) => {
    const game = baseGame();
    const card = db.cards.find((candidate) => candidate.kind === kind);
    expect(card).toBeDefined();
    game.players.player.spells[0] = { uid: 1, cardId: card!.id, faceDown: true, turnsLeft: null };
    setMockUiFocus({ kind: 'spell', owner: 'player', slot: 0 });

    const markup = renderToStaticMarkup(createElement(SpellSlot, { game, owner: 'player', slot: 0 }));
    expect(markup).toMatch(/<button[^>]*class="[^"]*\bis-selected\b[^>]*>[\s\S]*fm-card-back/);
  });

  it.each(['player', 'opponent'] as const)('marca monstro oculto de %s como selecionado', (owner) => {
    const game = baseGame();
    const monster = db.cards.find((candidate) => candidate.kind === 'monster');
    expect(monster).toBeDefined();
    game.players[owner].monsters[0] = mon(monster!.id, { faceDown: true });
    setMockUiFocus(owner === 'player' ? { kind: 'own', slot: 0 } : { kind: 'foe', slot: 0 });

    const markup = renderToStaticMarkup(createElement(MonsterSlot, { game, owner: owner as PlayerId, slot: 0 }));
    expect(markup).toMatch(/<button[^>]*class="[^"]*\bis-selected\b[^>]*>[\s\S]*fm-card-back/);
  });
});
