import { useGameStore } from '../store/gameStore';
import type { GameAction } from '../types/game';
import { useUiStore } from './uiStore';

/**
 * Único caminho de ações do jogador humano: a interface monta a ação e o motor decide.
 * Se o motor recusar, mostra o motivo (toast + tremor) e mantém a seleção para o jogador corrigir.
 */
export function dispatchPlayer(action: GameAction): boolean {
  const store = useGameStore.getState();
  const ui = useUiStore.getState();
  const ok = store.dispatch(action);
  if (!ok) {
    ui.showToast(useGameStore.getState().error ?? 'Ação inválida');
    ui.addFx({ panel: 'fx-shake' }, 450);
    return false;
  }
  switch (action.type) {
    case 'play':
    case 'activateSet':
      ui.clearSelection();
      ui.closePanel();
      break;
    case 'attack':
      ui.setAttacker(null);
      ui.closePanel();
      break;
    case 'endTurn':
      ui.clearSelection();
      ui.closePanel();
      break;
    case 'setPosition':
      break;
  }
  return true;
}

export function startNewDuel(): void {
  useUiStore.getState().resetAll();
  useGameStore.getState().startGame();
}
