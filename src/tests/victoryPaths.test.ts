import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, IONA_DUELIST_ID } from '../data';
import { dropTableCardIds } from '../engine/drops';
import { createGame } from '../engine/gameEngine';
import { defaultCollection, useCollectionStore } from '../store/collectionStore';
import { useGameStore } from '../store/gameStore';
import type { GameAction, GameState, WinReason } from '../types/game';
import { asActive, idOf, mon } from './helpers';

const bewd = idOf('Blue-eyes White Dragon');
const ryuKishin = idOf('Ryu-kishin');
const damageSpell = 343; // Sparks: 50 de dano, efeito suportado pelo motor.
const exodiaPieces = [17, 18, 19, 20, 21];

function newGame(duelistId: number): GameState {
  const { state } = createGame({
    seed: 4096 + duelistId,
    playerDeck: db.starterDeck.cards,
    duelistId,
  });
  asActive(state, 'player');
  state.players.player.monsters.fill(null);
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

function dispatch(action: GameAction): boolean {
  return useGameStore.getState().dispatch(action);
}

function expectPlayerVictory(duelistId: number, reason: WinReason): void {
  const after = useGameStore.getState();
  expect(after.game?.winner).toBe('player');
  expect(after.game?.winReason).toBe(reason);
  expect(after.rewardAwarded).toBe(true);

  const reward = after.lastReward;
  expect(reward).not.toBeNull();
  if (!reward) throw new Error('A vitória não concedeu recompensa');
  expect(dropTableCardIds(duelistId)).toContain(reward.cardId);
  expect(useCollectionStore.getState().drops).toEqual([reward.cardId]);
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

describe.each(db.duelists.map(({ id, name }) => ({ id, name })))(
  'vitória contra $name ($id)',
  ({ id }) => {
    it('conclui LP zerado por ataque direto e concede drop da tabela do oponente', () => {
      const state = newGame(id);
      state.players.player.monsters[0] = mon(bewd, { star: 'Sun' });
      state.players.opponent.lp = 1;
      loadState(state);

      expect(dispatch({ type: 'attack', attackerSlot: 0, target: 'direct' })).toBe(true);
      expect(useGameStore.getState().game?.players.opponent.lp).toBe(0);
      expectPlayerVictory(id, 'life-points');
    });

    it('conclui LP zerado em batalha contra monstro e concede drop da tabela do oponente', () => {
      const state = newGame(id);
      state.players.player.monsters[0] = mon(bewd, { star: 'Sun' });
      state.players.opponent.monsters[0] = mon(ryuKishin, { star: 'Sun', position: 'attack' });
      state.players.opponent.lp = 1;
      loadState(state);

      expect(dispatch({ type: 'attack', attackerSlot: 0, target: 0 })).toBe(true);
      expect(useGameStore.getState().game?.players.opponent.lp).toBe(0);
      expect(useGameStore.getState().game?.players.opponent.monsters[0]).toBeNull();
      expectPlayerVictory(id, 'life-points');
    });

    it('conclui LP zerado por dano de magia e concede drop da tabela do oponente', () => {
      const state = newGame(id);
      state.players.player.hand = [damageSpell];
      state.players.opponent.lp = 50;
      loadState(state);

      expect(dispatch({ type: 'play', handIndices: [0] })).toBe(true);
      expect(useGameStore.getState().game?.players.opponent.lp).toBe(0);
      expectPlayerVictory(id, 'life-points');
    });

    it('conclui vitória por deck-out e concede drop da tabela do oponente', () => {
      const state = newGame(id);
      state.players.opponent.hand = [];
      state.players.opponent.deck = [];
      loadState(state);

      expect(dispatch({ type: 'endTurn' })).toBe(true);
      expectPlayerVictory(id, 'deck-out');
    });

    it('conclui vitória por Exodia e concede drop da tabela do oponente', () => {
      const state = newGame(id);
      state.players.player.hand = [...exodiaPieces];
      loadState(state);

      expect(dispatch({ type: 'endTurn' })).toBe(true);
      expectPlayerVictory(id, 'exodia');
    });
  },
);

describe('fim de duelo sem recompensa', () => {
  it('aplica a derrota quando o LP do jogador chega a zero', () => {
    const state = newGame(IONA_DUELIST_ID);
    state.players.player.monsters[0] = mon(ryuKishin, { star: 'Sun', position: 'attack' });
    state.players.opponent.monsters[0] = mon(bewd, { star: 'Sun', position: 'attack' });
    state.players.player.lp = 1;
    loadState(state);

    expect(dispatch({ type: 'attack', attackerSlot: 0, target: 0 })).toBe(true);
    const after = useGameStore.getState();
    expect(after.game?.winner).toBe('opponent');
    expect(after.game?.winReason).toBe('life-points');
    expect(after.lastReward).toBeNull();
    expect(after.rewardAwarded).toBe(false);
    expect(useCollectionStore.getState().drops).toEqual([]);
  });

  it('preserva a vitória mesmo se a tabela de drop estiver indisponível', () => {
    const state = newGame(IONA_DUELIST_ID);
    state.opponentId = 999; // simula dados de recompensa ausentes/corrompidos
    state.players.player.monsters[0] = mon(bewd, { star: 'Sun' });
    state.players.opponent.lp = 1;
    loadState(state);

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(dispatch({ type: 'attack', attackerSlot: 0, target: 'direct' })).toBe(true);
      const after = useGameStore.getState();
      expect(after.game?.winner).toBe('player');
      expect(after.game?.winReason).toBe('life-points');
      expect(after.rewardAwarded).toBe(true);
      expect(after.lastReward).toBeNull();
      expect(useCollectionStore.getState().drops).toEqual([]);
      expect(errorSpy).toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });
});
