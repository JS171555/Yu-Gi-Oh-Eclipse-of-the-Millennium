import { useGameStore } from '../store/gameStore';
import { previewChain } from '../engine/gameEngine';
import type { GameAction } from '../types/game';
import { captureAttackVisual, playAttackVisual } from './attackFx';
import { captureFusionSources, playFusionDiscard, playFusionSequence } from './fusionFx';
import { cancelPreparedEquipActivations, getEquipRejectionAttempt, newlyAttachedEquips, playEquipRejection, prepareEquipActivations, retainAppliedEquipActivations } from './equipFx';
import { useUiStore } from './uiStore';

function sourcesDiscardedByChain(
  sources: ReturnType<typeof captureFusionSources>,
  discardedCardIds: readonly number[],
) {
  const counts = new Map<number, number>();
  for (const id of discardedCardIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  return sources.filter((source) => {
    const id = source.cardIds.find((cardId) => (counts.get(cardId) ?? 0) > 0);
    if (id === undefined) return false;
    counts.set(id, (counts.get(id) ?? 1) - 1);
    return true;
  });
}

/**
 * Único caminho de ações do jogador humano: a interface monta a ação e o motor decide.
 * Se o motor recusar, mostra o motivo (toast + tremor) e mantém a seleção para o jogador corrigir.
 */
export function dispatchPlayer(action: GameAction, options: { fusionAlreadyPreviewed?: boolean } = {}): boolean {
  const store = useGameStore.getState();
  const ui = useUiStore.getState();
  const fusionAlreadyPreviewed = options.fusionAlreadyPreviewed ?? false;
  if (fusionAlreadyPreviewed) ui.setFusionPreviewCommitPending(true);
  const playerBefore = store.game?.players.player;
  const playPreview = action.type === 'play' && store.game
    ? previewChain(store.game, 'player', action.handIndices, action.fieldSlot)
    : null;
  const fieldMaterial = action.type === 'play' && action.fieldSlot !== undefined
    ? playerBefore?.monsters[action.fieldSlot]
    : null;
  const fusionSources = action.type === 'play' && !fusionAlreadyPreviewed
    ? captureFusionSources(action.handIndices, action.fieldSlot, {
        handCardIds: playerBefore ? action.handIndices.map((index) => playerBefore.hand[index]) : [],
        fieldCardIds: fieldMaterial ? [fieldMaterial.cardId, ...fieldMaterial.equipCardIds] : [],
      })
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
      const lastHandIndex = action.handIndices.at(-1);
      playFusionDiscard(fusionSources.filter((source) => source.isFieldMaterial || source.handIndex !== lastHandIndex));
    } else {
      const discardedSources = sourcesDiscardedByChain(fusionSources, playPreview?.chain?.discarded ?? []);
      if (discardedSources.length > 0) playFusionDiscard(discardedSources);
      const fusion = events.find((event) => event.type === 'fusion' && event.player === 'player');
      if (fusion?.type === 'fusion') {
        const summon = events.find(
          (event) => event.type === 'summon' && event.player === 'player' && event.cardId === fusion.resultId,
        );
        const resultSlot = (summon?.type === 'summon' ? summon.slot : undefined) ?? action.fieldSlot;
        const mergedSources = fusionSources.filter((source) => !discardedSources.includes(source));
        if (resultSlot !== undefined && !fusionAlreadyPreviewed) playFusionSequence(mergedSources, resultSlot);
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
