import { somCartaNaMao } from '../ui/duelSfx';
import { db } from '../data';
import { effectiveStats } from '../engine/fieldEngine';
import { previewChain } from '../engine/gameEngine';
import { matchRitualMaterials } from '../engine/ritualMaterials';
import { playBlockReason } from '../engine/queries';
import type { GameAction, GameState } from '../types/game';
import { dispatchPlayer } from '../ui/actions';
import { canPreviewFusionResult, isSuccessfulFusionResult } from '../ui/fusionPreview';
import { playFusionPreviewSequence } from '../ui/fusionFx';
import { LayerArrowDownIcon, LayerArrowUpIcon } from '../ui/LayerArrowIcons';
import { RefreshCw, Sparkles } from '../ui/icons';
import { useUiStore } from '../ui/uiStore';
import { PlacementFaceToggle, PlacementPicker, buildPlacement } from './PlacementPicker';

const name = (id: number) => db.getCard(id).name;

/** Prévia compacta da jogada; as escolhas continuam ligadas aos mesmos handlers do motor. */
export function PlayBuilder({ game }: { game: GameState }) {
  const selection = useUiStore((s) => s.selection);
  const fieldTarget = useUiStore((s) => s.fieldTarget);
  const posChoice = useUiStore((s) => s.posChoice);
  const starIndex = useUiStore((s) => s.starIndex);
  const fusionMode = useUiStore((s) => s.fusionMode);
  const fusionPreviewPhase = useUiStore((s) => s.fusionPreviewPhase);
  const invocationPreviewActive = useUiStore((s) => s.invocationPreviewActive);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const toggleFieldTarget = useUiStore((s) => s.toggleFieldTarget);
  const enableFusionMode = useUiStore((s) => s.enableFusionMode);
  const startFusionPreview = useUiStore((s) => s.startFusionPreview);
  const finishFusionPreviewAnimation = useUiStore((s) => s.finishFusionPreviewAnimation);
  const setInvocationPreviewActive = useUiStore((s) => s.setInvocationPreviewActive);
  const setInvocationInProgress = useUiStore((s) => s.setInvocationInProgress);
  const invocationInProgress = useUiStore((s) => s.invocationInProgress);

  const hand = game.players.player.hand;
  const sel = selection.filter((i) => i < hand.length);
  const cards = sel.map((i) => db.getCard(hand[i] as number));
  const first = cards[0];
  if (!first) return null;
  const block = playBlockReason(game, 'player');
  const showMaterialSequence = fusionMode || sel.length > 1;
  const materialNames = (
    <div className="play-selected-materials" aria-label="Cartas selecionadas">
      {cards.map((card, index) => <span key={`${card.id}:${index}`}><b>{index + 1}.</b> {card.name}</span>)}
    </div>
  );
  const selectionSummary = (
    <div className="play-selection-summary" data-testid="chain-chips">
      <span>Cartas selecionadas</span>
      {materialNames}
      {fusionPreviewPhase === 'idle' ? (
        <button type="button" disabled={invocationInProgress} onClick={clearSelection} className="play-clear-selection">Limpar</button>
      ) : null}
    </div>
  );

  const chips = (
    <div className="play-selection-summary" data-testid="chain-chips">
      <span>Cartas selecionadas</span>
      {materialNames}
      {fieldTarget !== null && game.players.player.monsters[fieldTarget] ? (
        <button type="button" disabled={invocationInProgress} onClick={() => toggleFieldTarget(fieldTarget)} className="btn-ghost play-target-chip" title="Remover monstro do campo da jogada">
          Campo: {name((game.players.player.monsters[fieldTarget] as { cardId: number }).cardId)} ×
        </button>
      ) : null}
      {sel.length === 1 && first?.kind === 'monster' && !fusionMode ? (
        <button type="button" disabled={invocationInProgress} onClick={enableFusionMode} className="play-clear-selection" data-testid="enter-fusion-mode">Combinar cartas</button>
      ) : null}
      <button type="button" disabled={invocationInProgress} onClick={clearSelection} className="play-clear-selection">Limpar</button>
    </div>
  );

  const blocked = block ? <p className="play-blocked" role="alert">{block}</p> : null;

  // Armadilha só pode ser colocada virada para baixo; a ativação é automática pelo motor.
  if (cards.length === 1 && fieldTarget === null && first.kind === 'trap') {
    return (
      <div className="play-builder" data-testid="play-builder">
        {chips}
        {blocked}
        <div className="play-actions w-full">
          <button
            type="button"
            disabled={invocationInProgress || Boolean(block)}
            className="btn-ghost flex h-10 w-full items-center justify-center p-0"
            aria-label="Baixar armadilha"
            data-testid="set-trap-card"
            data-trap-set-plate="true"
            onClick={() => dispatchPlayer({ type: 'play', handIndices: sel, faceDown: true })}
          >
            <LayerArrowDownIcon className="h-5 w-5" aria-hidden="true" />
            <span className="trap-set-asset" aria-hidden="true" />
            <span className="desktop-button-label">Baixar armadilha</span>
          </button>
        </div>
      </div>
    );
  }

  // Magia ou ritual (carta única, sem monstro do campo)
  if (cards.length === 1 && fieldTarget === null && (first.kind === 'magic' || first.kind === 'ritual')) {
    const isMagic = first.kind === 'magic';
    const ritual = first.kind === 'ritual' ? db.getRitual(first.id) : null;
    const resultCard = ritual ? db.getCard(ritual.result) : null;
    const placement = resultCard ? buildPlacement(resultCard, posChoice, starIndex) : undefined;
    const magicButtonClass = 'flex h-10 flex-1 items-center justify-center p-0';
    return (
      <div className="play-builder" data-testid="play-builder">
        {chips}
        {ritual && resultCard ? (
          <div className="play-ritual-info">
            <p>Ritual → <b>{resultCard.name}</b> <span>({resultCard.atk}/{resultCard.def})</span></p>
            <p className="play-ritual-materials">
              {matchRitualMaterials(ritual.materials, game.players.player.monsters).map((match, index) => {
                const m = ritual.materials[index];
                const ok = match !== null;
                return (
                  <span key={`${m}:${index}`} className={ok ? 'text-emerald-300' : 'text-red-300'}>
                    {ok ? '✓' : '×'} {name(m)}
                  </span>
                );
              })}
            </p>
            <PlacementPicker card={resultCard} disabled={invocationInProgress} />
          </div>
        ) : null}
        {blocked}
        <div className="play-actions">
          <button
            type="button"
            disabled={invocationInProgress}
            className={isMagic ? `btn-gold ${magicButtonClass}` : 'btn-gold flex-1 py-2 text-sm'}
            aria-label={isMagic ? 'Ativar magia' : undefined}
            onClick={() => dispatchPlayer({ type: 'play', handIndices: sel, placement })}
          >
            {isMagic ? <><Sparkles className="h-5 w-5" aria-hidden="true" /><span className="magic-activate-asset" aria-hidden="true" /><span className="desktop-button-label">Ativar magia</span></> : ritual ? 'Realizar ritual' : 'Ativar'}
          </button>
          <button
            type="button"
            disabled={invocationInProgress}
            className={isMagic ? `btn-ghost ${magicButtonClass}` : 'btn-ghost inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm'}
            aria-label={isMagic ? 'Baixar carta de magia' : undefined}
            onClick={() => { somCartaNaMao.tocar(); dispatchPlayer({ type: 'play', handIndices: sel, faceDown: true }); }}
          >
            {isMagic ? <><LayerArrowDownIcon className="h-5 w-5" aria-hidden="true" /><span className="magic-set-asset" aria-hidden="true" /><span className="desktop-button-label">Baixar magia</span></> : (
              <>
                <LayerArrowDownIcon className="h-5 w-5" aria-hidden="true" />
                <span>Baixar</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  // Equipamento sozinho precisa de alvo
  if (cards.length === 1 && fieldTarget === null && first.kind === 'equip') {
    return (
      <div className="play-builder" data-testid="play-builder">
        {chips}
        <p className="play-hint" role="status">Toque em um monstro seu para equipar {first.name}.</p>
        {blocked}
        <div className="play-actions w-full">
          <button
            type="button"
            disabled={invocationInProgress || Boolean(block)}
            className="btn-ghost flex h-10 w-full items-center justify-center p-0"
            aria-label="Baixar carta de equip"
            data-equip-set-plate="true"
            onClick={() => { somCartaNaMao.tocar(); dispatchPlayer({ type: 'play', handIndices: sel, faceDown: true }); }}
          >
            <LayerArrowDownIcon className="h-5 w-5" aria-hidden="true" />
            <span className="equip-set-asset" aria-hidden="true" />
            <span className="desktop-button-label">Baixar equipamento</span>
          </button>
        </div>
      </div>
    );
  }

  // Cadeia de fusão / invocação / equipamento
  const preview = previewChain(game, 'player', sel, fieldTarget ?? undefined);
  const result = preview.valid && preview.resultCardId !== undefined ? db.getCard(preview.resultCardId) : null;
  const resultStats = preview.valid && preview.chain?.monster ? effectiveStats(preview.chain.monster, game.terrain) : null;
  const fused = preview.chain?.steps.some((s) => s.kind === 'fusion') ?? false;
  const lastFusionStep = preview.chain?.steps.at(-1);
  const resultIsFusionResult = isSuccessfulFusionResult({
    hasFusion: fused,
    fallbackPlay: Boolean(preview.fallbackPlay),
    resultCardId: preview.resultCardId,
    resultIsFusionMonster: preview.chain?.monster?.cardId === preview.resultCardId
      && Boolean(preview.chain?.monster?.isFusionResult),
    lastFusionOutput: lastFusionStep?.kind === 'fusion' ? lastFusionStep.output : undefined,
  });
  const equipTargetAttempt = cards.length === 1 && first.kind === 'equip' && fieldTarget !== null;
  const verb = equipTargetAttempt
    ? 'Equipar'
    : preview.fallbackPlay
      ? 'Fundir e invocar'
      : preview.inPlace
        ? 'Equipar'
        : fused
          ? result?.kind === 'monster' ? 'Fundir e invocar' : 'Combinar cartas'
          : 'Invocar';
  const placement = result?.kind === 'monster' && !preview.inPlace ? buildPlacement(result, posChoice, starIndex) : undefined;
  const resultIsSelectedCard = Boolean(
    cards.length === 1 && fieldTarget === null && !fused && result?.id === first.id,
  );
  const resultRepeatsSelection = Boolean(
    resultIsSelectedCard && resultStats?.atk === first.atk && resultStats?.def === first.def,
  );
  const shouldAnimateInvocation = sel.length === 1 && fieldTarget === null && first.kind === 'monster'
    && resultIsSelectedCard && !fused && !preview.fallbackPlay;
  const fusionBlockedByFullField = result?.kind === 'monster' && !preview.inPlace
    && fieldTarget === null && game.players.player.monsters.every((monster) => monster !== null);
  // Falhas sem monstro de resultado continuam no dispatch direto; as demais usam a prévia.
  const fusionPreviewEligible = canPreviewFusionResult({
    hasFusion: fused,
    fallbackPlay: Boolean(preview.fallbackPlay),
    resultKind: result?.kind,
    handCardCount: sel.length,
    hasFieldMaterial: fieldTarget !== null,
    blockedByFullField: fusionBlockedByFullField,
  });
  const discardedInputIndices = new Set(preview.chain?.discardedInputIndices ?? []);
  const discardedHandIndices = sel.filter((_, inputIndex) => discardedInputIndices.has(inputIndex));
  const awaitingPreview = (shouldAnimateInvocation && !invocationPreviewActive)
    || (fusionPreviewEligible && fusionPreviewPhase === 'idle');
  const placementPreviewVisible = fusionPreviewEligible
    ? fusionPreviewPhase === 'result'
    : shouldAnimateInvocation
      ? invocationPreviewActive
      : sel.length === 1 && fieldTarget === null && !preview.fallbackPlay;
  const showPlacementPicker = result?.kind === 'monster' && !preview.inPlace && placementPreviewVisible;
  const buttonLabel = fusionPreviewEligible
    ? fusionPreviewPhase === 'result' ? result?.kind === 'monster' ? 'Confirmar invocação' : 'Confirmar combinação' : fusionPreviewPhase === 'combining' ? 'Unindo cartas' : 'Iniciar fusão'
    : shouldAnimateInvocation
      ? invocationPreviewActive ? 'Confirmar invocação' : 'Pré-visualizar invocação'
      : verb === 'Invocar' || verb === 'Fundir e invocar' ? verb : undefined;
  const isInvokeOrFusionAction = verb !== 'Equipar';

  // Carta que sobra de uma combinação falha (magia, armadilha, equip ou ritual): a prévia mostra os mesmos botões do uso normal da carta.
  const leftoverCard = preview.fallbackPlay && fusionPreviewEligible && fusionPreviewPhase === 'result' && result && result.kind !== 'monster' ? result : null;
  if (leftoverCard) {
    const leftoverRitual = leftoverCard.kind === 'ritual' ? db.getRitual(leftoverCard.id) : null;
    const leftoverRitualResult = leftoverRitual ? db.getCard(leftoverRitual.result) : null;
    const ritualPlacement = leftoverRitualResult ? buildPlacement(leftoverRitualResult, posChoice, starIndex) : undefined;
    const commitLeftover = (extra: Partial<Extract<GameAction, { type: 'play' }>>) => {
      if (invocationInProgress) return;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      setInvocationInProgress(true);
      const accepted = dispatchPlayer({ type: 'play', handIndices: sel, fieldSlot: fieldTarget ?? undefined, ...extra }, { fusionAlreadyPreviewed: true });
      if (!accepted) {
        setInvocationInProgress(false);
        return;
      }
      window.setTimeout(() => setInvocationInProgress(false), reduceMotion ? 50 : 820);
    };
    const magicButtonClass = 'flex h-10 flex-1 items-center justify-center p-0';
    return (
      <div className="play-builder" data-testid="play-builder">
        <p className="play-hint" role="status">Prévia do resultado: {leftoverCard.name}</p>
        {selectionSummary}
        {leftoverRitual && leftoverRitualResult ? (
          <div className="play-ritual-info">
            <p>Ritual → <b>{leftoverRitualResult.name}</b> <span>({leftoverRitualResult.atk}/{leftoverRitualResult.def})</span></p>
            <p className="play-ritual-materials">
              {matchRitualMaterials(leftoverRitual.materials, game.players.player.monsters).map((match, index) => {
                const m = leftoverRitual.materials[index];
                const ok = match !== null;
                return (
                  <span key={`${m}:${index}`} className={ok ? 'text-emerald-300' : 'text-red-300'}>
                    {ok ? '✓' : '×'} {name(m)}
                  </span>
                );
              })}
            </p>
            <PlacementPicker card={leftoverRitualResult} disabled={invocationInProgress} />
          </div>
        ) : null}
        {blocked}
        <div className={leftoverCard.kind === 'magic' || leftoverCard.kind === 'ritual' ? 'play-actions' : 'play-actions w-full'}>
          {leftoverCard.kind === 'magic' ? (
            <>
              <button type="button" disabled={invocationInProgress || Boolean(block)} className={`btn-gold ${magicButtonClass}`} aria-label="Ativar magia" data-testid="leftover-activate" onClick={() => commitLeftover({})}>
                <Sparkles className="h-5 w-5" aria-hidden="true" /><span className="magic-activate-asset" aria-hidden="true" /><span className="desktop-button-label">Ativar magia</span>
              </button>
              <button type="button" disabled={invocationInProgress || Boolean(block)} className={`btn-ghost ${magicButtonClass}`} aria-label="Baixar carta de magia" data-testid="leftover-set" onClick={() => { somCartaNaMao.tocar(); commitLeftover({ faceDown: true }); }}>
                <LayerArrowDownIcon className="h-5 w-5" aria-hidden="true" /><span className="magic-set-asset" aria-hidden="true" /><span className="desktop-button-label">Baixar magia</span>
              </button>
            </>
          ) : leftoverCard.kind === 'ritual' ? (
            <>
              <button type="button" disabled={invocationInProgress || Boolean(block)} className="btn-gold flex-1 py-2 text-sm" data-testid="leftover-activate" onClick={() => commitLeftover({ placement: ritualPlacement })}>
                Realizar ritual
              </button>
              <button type="button" disabled={invocationInProgress || Boolean(block)} className="btn-ghost inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm" data-testid="leftover-set" onClick={() => commitLeftover({ faceDown: true })}>
                <LayerArrowDownIcon className="h-5 w-5" aria-hidden="true" /><span>Baixar</span>
              </button>
            </>
          ) : leftoverCard.kind === 'trap' ? (
            <button type="button" disabled={invocationInProgress || Boolean(block)} className="btn-ghost flex h-10 w-full items-center justify-center p-0" aria-label="Baixar armadilha" data-testid="leftover-set" data-trap-set-plate="true" onClick={() => commitLeftover({ faceDown: true })}>
              <LayerArrowDownIcon className="h-5 w-5" aria-hidden="true" /><span className="trap-set-asset" aria-hidden="true" /><span className="desktop-button-label">Baixar armadilha</span>
            </button>
          ) : (
            <button type="button" disabled={invocationInProgress || Boolean(block)} className="btn-ghost flex h-10 w-full items-center justify-center p-0" aria-label="Baixar carta de equip" data-testid="leftover-set" data-equip-set-plate="true" onClick={() => { somCartaNaMao.tocar(); commitLeftover({ faceDown: true }); }}>
              <LayerArrowDownIcon className="h-5 w-5" aria-hidden="true" /><span className="equip-set-asset" aria-hidden="true" /><span className="desktop-button-label">Baixar equipamento</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="play-builder" data-testid="play-builder">
      {fusionPreviewPhase !== 'idle' ? (
        <>
          <p className="play-hint" role="status">
            {fusionPreviewPhase === 'combining' ? 'Unindo os materiais de fusão…' : `Prévia do resultado: ${result?.name ?? 'monstro fundido'}`}
          </p>
          {selectionSummary}
        </>
      ) : awaitingPreview || showMaterialSequence || shouldAnimateInvocation ? selectionSummary : chips}
      {(preview.fallbackPlay && !fusionPreviewEligible)
        || (sel.length > 1 && !fusionPreviewEligible)
        || ((fused || (preview.fallbackPlay && fusionPreviewEligible)) && fusionPreviewPhase !== 'result')
        ? null : result && resultStats ? (
        resultRepeatsSelection ? null : (
          <div className="play-result" data-testid="fusion-result">
            <span aria-hidden="true">→</span>
            <p>
              {resultIsSelectedCard
                ? <>No terreno: ATK {resultStats.atk} / DEF {resultStats.def}</>
                : <><b>{result.name}</b> · ATK {resultStats.atk} / DEF {resultStats.def}</>}
            </p>
          </div>
        )
      ) : !result ? (
        <p className="play-blocked" role="alert">{preview.reason}</p>
      ) : null}
      {showPlacementPicker
        ? <PlacementPicker card={result} disabled={invocationInProgress} showFaceToggle={false} />
        : null}
      {blocked}
      {fusionBlockedByFullField ? <p className="play-blocked" role="alert">Não há espaço livre para monstros</p> : null}
      <div className={showPlacementPicker ? 'play-invoke-row' : undefined}>
      <button
        type="button"
        disabled={invocationInProgress || fusionPreviewPhase === 'combining' || Boolean(block) || fusionBlockedByFullField || (!preview.valid && !equipTargetAttempt)}
        data-icon-only={buttonLabel === 'Confirmar invocação' ? 'desktop' : undefined}
        data-fusion-plate={!(verb === 'Invocar' || (fusionPreviewEligible && fusionPreviewPhase === 'result' && result?.kind === 'monster')) && (verb === 'Fundir e invocar' || verb === 'Combinar cartas') ? 'true' : undefined}
        data-equip-plate={verb === 'Equipar' ? 'true' : undefined}
        data-invoke-plate={verb === 'Invocar' || (fusionPreviewEligible && fusionPreviewPhase === 'result' && result?.kind === 'monster') ? 'true' : undefined}
        aria-label={buttonLabel}
        title={buttonLabel}
        data-testid={shouldAnimateInvocation || (fusionPreviewEligible && fusionPreviewPhase === 'result') ? 'invoke-card-action' : undefined}
        className={`btn-gold ${showPlacementPicker ? 'play-invoke-primary' : 'w-full'} ${isInvokeOrFusionAction ? 'play-invoke-or-fusion-action' : ''} py-2 text-sm inline-flex items-center justify-center gap-2`}
        onClick={() => {
          const action: GameAction = { type: 'play', handIndices: sel, fieldSlot: fieldTarget ?? undefined, placement };
          if (fusionPreviewEligible) {
            if (fusionPreviewPhase === 'idle') {
              if (preview.resultCardId === undefined) return;
              somCartaNaMao.tocar();
              playFusionPreviewSequence(sel, finishFusionPreviewAnimation, discardedHandIndices, fieldTarget ?? undefined);
              startFusionPreview(preview.resultCardId, resultIsFusionResult);
              return;
            }
            if (fusionPreviewPhase === 'combining' || invocationInProgress) return;
            somCartaNaMao.tocar();

            const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
            setInvocationInProgress(true);
            const accepted = dispatchPlayer(action, { fusionAlreadyPreviewed: true });
            if (!accepted) {
              setInvocationInProgress(false);
              return;
            }
            window.setTimeout(() => setInvocationInProgress(false), reduceMotion ? 50 : 820);
            return;
          }
          if (!shouldAnimateInvocation || invocationInProgress) {
            if (!invocationInProgress) dispatchPlayer(action);
            return;
          }
          if (!invocationPreviewActive) {
            somCartaNaMao.tocar();
            setInvocationPreviewActive(true);
            return;
          }

          somCartaNaMao.tocar();
          const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
          setInvocationInProgress(true);
          const accepted = dispatchPlayer(action);
          if (!accepted) {
            setInvocationInProgress(false);
            return;
          }
          window.setTimeout(() => setInvocationInProgress(false), reduceMotion ? 50 : 820);
        }}
      >
        {verb === 'Invocar' || (fusionPreviewEligible && fusionPreviewPhase === 'result' && result?.kind === 'monster') ? (
          <><LayerArrowUpIcon aria-hidden="true" className="h-5 w-5" /><span className="invoke-plate-asset" aria-hidden="true" /><span className="desktop-button-label">{buttonLabel ?? 'Invocar'}</span></>
        ) : verb === 'Fundir e invocar' || verb === 'Combinar cartas' ? (
          <><RefreshCw aria-hidden="true" className="h-5 w-5" /><span className="fusion-plate-asset" aria-hidden="true" /><span className="desktop-button-label">{buttonLabel ?? verb}</span></>
        ) : <>{verb === 'Equipar' ? <><LayerArrowUpIcon aria-hidden="true" className="h-5 w-5" /><span className="equip-activate-asset" aria-hidden="true" /></> : null}<span className="desktop-button-label">{buttonLabel ?? verb}</span></>}
      </button>
      {showPlacementPicker ? <PlacementFaceToggle disabled={invocationInProgress} /> : null}
      </div>
    </div>
  );
}
