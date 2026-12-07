import { beforeEach, describe, expect, it } from 'vitest';
import { db, IONA_DUELIST_ID } from '../data';
import { createGame } from '../engine/gameEngine';
import { defaultCollection, useCollectionStore } from '../store/collectionStore';
import { useGameStore } from '../store/gameStore';
import type { GameState } from '../types/game';
import { asActive, idOf, mon } from './helpers';

const bewd = idOf('Blue-eyes White Dragon');
const ryuKishin = idOf('Ryu-kishin');

function lethalIonaState(): GameState {
  const { state } = createGame({
    seed: 4096,
    playerDeck: db.starterDeck.cards,
    duelistId: IONA_DUELIST_ID,
  });
  asActive(state, 'player');
  state.players.player.monsters.fill(null);
  state.players.player.monsters[0] = mon(bewd, { star: 'Sun' });
  state.players.opponent.monsters.fill(null);
  return state;
}

function loadState(state: GameState): void {
  useGameStore.setState({
    game: state,
    prevGame: null,
    lastEvents: [],
    error: null,
    lastReward: null,
    rewardAwarded: false,
  });
}

beforeEach(() => {
  useCollectionStore.setState(defaultCollection());
  useGameStore.setState({
    game: null,
    prevGame: null,
    lastEvents: [],
    error: null,
    lastReward: null,
    rewardAwarded: false,
  });
});

describe('duelo contra Iona', () => {
  it('executa o ataque direto final, vence e concede o drop da tabela de Iona', () => {
    const state = lethalIonaState();
    state.players.opponent.lp = 2500;
    loadState(state);

    const ok = useGameStore.getState().dispatch({
      type: 'attack',
      attackerSlot: 0,
      target: 'direct',
    });

    expect(ok).toBe(true);
    const after = useGameStore.getState();
    expect(after.game?.winner).toBe('player');
    expect(after.game?.winReason).toBe('life-points');
    expect(after.game?.players.opponent.lp).toBe(0);
    expect(after.lastReward?.cardId).toBe(97);
    expect(useCollectionStore.getState().drops).toEqual([97]);
  });

  it('executa o ataque final contra um monstro no campo e conclui a vitória', () => {
    const state = lethalIonaState();
    state.players.opponent.monsters[0] = mon(ryuKishin, { star: 'Sun', position: 'attack' });
    state.players.opponent.lp = 1500;
    loadState(state);

    const ok = useGameStore.getState().dispatch({
      type: 'attack',
      attackerSlot: 0,
      target: 0,
    });

    expect(ok).toBe(true);
    const after = useGameStore.getState();
    expect(after.game?.winner).toBe('player');
    expect(after.game?.winReason).toBe('life-points');
    expect(after.game?.players.opponent.monsters[0]).toBeNull();
    expect(after.lastReward?.cardId).toBe(97);
    expect(useCollectionStore.getState().drops).toEqual([97]);
  });
});
