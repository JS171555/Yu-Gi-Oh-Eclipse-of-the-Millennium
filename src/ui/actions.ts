import { ATRASO_SOM_ATAQUE_S, somAtaque } from './duelSfx';
import { FIRST_OPPONENT_ID, deferOnlineEffects, useGameStore } from '../store/gameStore';
import { previewChain } from '../engine/gameEngine';
import type { GameAction } from '../types/game';
import { captureAttackVisual, playAttackVisual } from './attackFx';
import { prepareStarBoost } from './starBoostFx';
import { attackCanceledByTrap } from './trapFx';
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
  const starBoost = action.type === 'attack' ? prepareStarBoost(store.game, 'player', action.attackerSlot, action.target) : null;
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
  // Efeitos visuais da jogada aceita. Offline rodam já; online esperam o snapshot do servidor,
  // pois só nele chegam os eventos e o estado novos (e a jogada ainda pode ser rejeitada).
  const playAcceptedEffects = () => {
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
        const discardedInputIndices = playPreview?.chain?.discardedInputIndices ?? [];
        const discardedSources = fusionSources.filter((source) => {
          if (source.isFieldMaterial) return discardedInputIndices.includes(-1);
          const inputIndex = source.handIndex === undefined ? -1 : action.handIndices.indexOf(source.handIndex);
          return inputIndex >= 0 && discardedInputIndices.includes(inputIndex);
        });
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
    if (action.type === 'attack' && action.target !== 'direct' && !attackCanceledByTrap(useGameStore.getState().lastEvents)) {
      try {
        starBoost?.play();
        const attackerSlot = action.attackerSlot;
        const target = action.target;
        const launch = () => {
          somAtaque.tocar(ATRASO_SOM_ATAQUE_S);
          if (attackVisual) playAttackVisual(attackVisual);
          else ui.addFx({ [`player:${attackerSlot}`]: 'fx-lunge-up', [`opponent:${target}`]: 'fx-hit' }, 900);
        };
        if (starBoost) setTimeout(launch, starBoost.lead); else launch();
      } catch {
        // Efeitos são opcionais; o despacho já foi aceito e a interface deve seguir normalmente.
      }
    }
  };
  if (store.online) {
    deferOnlineEffects(playAcceptedEffects, () => {
      if (fusionAlreadyPreviewed) ui.setFusionPreviewCommitPending(false);
      cancelPreparedEquipActivations(preparedEquipActivations);
    });
  } else {
    playAcceptedEffects();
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

export function startNewDuel(duelistId = FIRST_OPPONENT_ID): void {
  useUiStore.getState().resetAll();
  useGameStore.getState().startGame(undefined, undefined, duelistId);
}
