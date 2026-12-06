import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ResultOverlay } from '../components/ResultOverlay';
import { db } from '../data';
import type { DuelReward } from '../engine/drops';
import { useGameStore } from '../store/gameStore';
import { useUiStore } from '../ui/uiStore';
import { baseGame } from './helpers';

describe('resultado com drop', () => {
  it('mostra o rank e a carta dropada na vitória', () => {
    const game = baseGame();
    game.winner = 'player';
    game.winReason = 'life-points';
    game.players.opponent.lp = 0;
    const reward: DuelReward = {
      cardId: 2,
      rank: { score: 101, skill: 'POW', grade: 'S', pool: 'SAPow' },
      copies: 1,
      isNew: true,
    };

    const markup = renderToStaticMarkup(
      createElement(ResultOverlay, { game, onRestart: vi.fn(), onMenu: vi.fn(), reward }),
    );

    expect(markup).toContain('data-testid="drop-reward"');
    expect(markup).toContain('RANK S POW');
    expect(markup).toContain(db.getCard(2).name);
    expect(markup).toContain('NOVA CARTA');
    expect(markup).toContain('enviada à sua coleção');
  });
});


describe('retorno ao menu', () => {
  it('limpa a partida e o estado visual transitório', () => {
    useGameStore.getState().startGame(123);
    useUiStore.getState().showToast('teste');
    useGameStore.getState().leaveGame();
    expect(useGameStore.getState().game).toBeNull();
    expect(useGameStore.getState().lastReward).toBeNull();
    expect(useUiStore.getState().toast).toBeNull();
  });
});
