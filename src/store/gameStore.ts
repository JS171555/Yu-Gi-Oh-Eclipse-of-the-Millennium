import { create } from 'zustand';
import { playAITurn, stepAI } from '../ai/opponentAI';
import { db } from '../data';
import { createGame, tryAction } from '../engine/gameEngine';
import type { GameAction, GameEvent, GameState } from '../types/game';
import { captureAttackVisual, playAttackVisual } from '../ui/attackFx';
import { useUiStore } from '../ui/uiStore';
import { randomSeed } from '../utils/random';

/** Primeiro duelista do jogo (Simon Muran, id 1 nos dados originais). */
export const FIRST_OPPONENT_ID = 1;

export interface GameStore {
  game: GameState | null;
  /** Estado imediatamente anterior à última ação (a interface usa para nomear cartas nos eventos). */
  prevGame: GameState | null;
  /** Eventos da última ação (para a camada de animação da Etapa 2). */
  lastEvents: GameEvent[];
  /** Mensagem de erro da última ação inválida (feedback visual). */
  error: string | null;

  startGame: (seed?: number) => void;
  /** Ação do jogador humano. Devolve false (e preenche `error`) se for inválida. */
  dispatch: (action: GameAction) => boolean;
  /** Executa UMA ação da IA (para animar passo a passo). */
  stepOpponent: () => GameAction | null;
  /** Executa o turno inteiro da IA de uma vez. */
  runOpponentTurn: () => void;
  clearError: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  game: null,
  prevGame: null,
  lastEvents: [],
  error: null,

  startGame: (seed = randomSeed()) => {
    const { state, events } = createGame({
      seed,
      playerDeck: db.starterDeck.cards,
      duelistId: FIRST_OPPONENT_ID,
    });
    set({ game: state, prevGame: null, lastEvents: events, error: null });
  },

  dispatch: (action) => {
    const game = get().game;
    if (!game || game.active !== 'player') {
      set({ error: 'Não é o seu turno' });
      return false;
    }
    const r = tryAction(game, action);
    if (!r.ok) {
      set({ error: r.error });
      return false;
    }
    set({ game: r.result.state, prevGame: game, lastEvents: r.result.events, error: null });
    return true;
  },

  stepOpponent: () => {
    const game = get().game;
    if (!game || game.active !== 'opponent' || game.winner) return null;
    const step = stepAI(game, 'opponent');
    const attackVisual = step.action.type === 'attack' && step.action.target !== 'direct'
      ? captureAttackVisual('opponent', step.action.attackerSlot, step.action.target)
      : null;
    set({ game: step.state, prevGame: game, lastEvents: step.events, error: null });
    if (step.action.type === 'attack' && step.action.target !== 'direct') {
      try {
        if (attackVisual) playAttackVisual(attackVisual);
        else useUiStore.getState().addFx({ [`opponent:${step.action.attackerSlot}`]: 'fx-lunge-down', [`player:${step.action.target}`]: 'fx-hit' }, 900);
      } catch {
        // A ação da IA já foi aplicada; falha visual não pode interromper os próximos passos.
      }
    }
    return step.action;
  },

  runOpponentTurn: () => {
    const game = get().game;
    if (!game || game.active !== 'opponent' || game.winner) return;
    const r = playAITurn(game, 'opponent');
    set({ game: r.state, prevGame: game, lastEvents: r.events, error: null });
  },

  clearError: () => set({ error: null }),
}));
