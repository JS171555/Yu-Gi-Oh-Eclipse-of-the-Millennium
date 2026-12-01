import { useGameStore } from '../store/gameStore';
import type { GameAction, GameEvent } from '../types/game';
import { captureAttackVisual, playAttackVisual } from './attackFx';
import { captureFusionSources, playFusionDiscard, playFusionSequence } from './fusionFx';
import { useUiStore } from './uiStore';

/**
 * Único caminho de ações do jogador humano: a interface monta a ação e o motor decide.
 * Se o motor recusar, mostra o motivo (toast + tremor) e mantém a seleção para o jogador corrigir.
 */
export function dispatchPlayer(action: GameAction): boolean {
  const store = useGameStore.getState();
  const ui = useUiStore.getState();
  const fusionSources = action.type === 'play' ? captureFusionSources(action.handIndices, action.fieldSlot) : [];
  const attackVisual = action.type === 'attack' && action.target !== 'direct'
    ? captureAttackVisual('player', action.attackerSlot, action.target)
    : null;
  const ok = store.dispatch(action);
  if (!ok) {
    ui.showToast(useGameStore.getState().error ?? 'Ação inválida');
    ui.addFx({ panel: 'fx-shake' }, 450);
    return false;
  }
  if (action.type === 'play') {
    const events = useGameStore.getState().lastEvents;
    const failedFusion = events.find((event) => event.type === 'fusion-failed' && event.player === 'player');
    if (failedFusion) {
      playFusionDiscard(fusionSources);
    } else {
      const fusion = events.find((event): event is Extract<GameEvent, { type: 'fusion' }> => event.type === 'fusion' && event.player === 'player');
      if (fusion) {
        const summon = events.find(
          (event): event is Extract<GameEvent, { type: 'summon' }> => event.type === 'summon' && event.player === 'player' && event.cardId === fusion.resultId,
        );
        if (summon) playFusionSequence(fusionSources, summon.slot);
      }
    }
  }
  if (action.type === 'attack' && action.target !== 'direct') {
    try {
      if (attackVisual) playAttackVisual(attackVisual);
      else ui.addFx({ [`player:${action.attackerSlot}`]: 'fx-lunge-up', [`opponent:${action.target}`]: 'fx-hit' }, 900);
    } catch {
      // Efeitos são opcionais; o despacho já foi aceito e a interface deve seguir normalmente.
    }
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
