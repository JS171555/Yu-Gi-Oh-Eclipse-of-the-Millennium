import { useGameStore } from '../store/gameStore';
import type { GameAction } from '../types/game';
import { captureAttackVisual, playAttackVisual } from './attackFx';
import { captureFusionSources, playFusionDiscard, playFusionSequence } from './fusionFx';
import { cancelPreparedEquipActivations, getEquipRejectionAttempt, newlyAttachedEquips, playEquipRejection, prepareEquipActivations, retainAppliedEquipActivations } from './equipFx';
import { useUiStore } from './uiStore';

/**
 * Único caminho de ações do jogador humano: a interface monta a ação e o motor decide.
 * Se o motor recusar, mostra o motivo (toast + tremor) e mantém a seleção para o jogador corrigir.
 */
export function dispatchPlayer(action: GameAction, options: { fusionAlreadyPreviewed?: boolean } = {}): boolean {
  const store = useGameStore.getState();
  const ui = useUiStore.getState();
  const fusionAlreadyPreviewed = options.fusionAlreadyPreviewed ?? false;
  if (fusionAlreadyPreviewed) ui.setFusionPreviewCommitPending(true);
  const fusionSources = action.type === 'play' && !fusionAlreadyPreviewed
    ? captureFusionSources(action.handIndices, action.fieldSlot)
    : [];
  const preparedEquipActivations = store.game ? prepareEquipActivations(action, store.game) : [];
  const attackVisual = action.type === 'attack' && action.target !== 'direct'
    ? captureAttackVisual('player', action.attackerSlot, action.target)
    : null;
  const ok = store.dispatch(action);
  if (!ok) {
    if (fusionAlreadyPreviewed) ui.setFusionPreviewCommitPending(false);
    cancelPreparedEquipActivations(preparedEquipActivations);
    try {
      const rejection = store.game ? getEquipRejectionAttempt(store.game, action) : null;
      if (rejection) playEquipRejection(rejection);
    } catch {
      // A recusa visual não pode interferir na mensagem nem na ação rejeitada.
    }
    ui.showToast(useGameStore.getState().error ?? 'Ação inválida');
    ui.addFx({ panel: 'fx-shake' }, 450);
    return false;
  }
  if (store.game && preparedEquipActivations.length > 0) {
    const after = useGameStore.getState().game;
    const appliedEquipIds = after ? newlyAttachedEquips(store.game, after, 'player').map((equip) => equip.equipId) : [];
    retainAppliedEquipActivations(preparedEquipActivations, appliedEquipIds);
  }
  if (action.type === 'play') {
    const events = useGameStore.getState().lastEvents;
    const failedFusion = events.some(
      (event) => event.type === 'fusion-failed' && event.player === 'player',
    );
    if (failedFusion) {
      playFusionDiscard(fusionSources);
    } else {
      const fusion = events.find((event) => event.type === 'fusion' && event.player === 'player');
      if (fusion?.type === 'fusion') {
        const summon = events.find(
          (event) => event.type === 'summon' && event.player === 'player' && event.cardId === fusion.resultId,
        );
        const resultSlot = (summon?.type === 'summon' ? summon.slot : undefined) ?? action.fieldSlot;
        if (resultSlot !== undefined && !fusionAlreadyPreviewed) playFusionSequence(fusionSources, resultSlot);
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
