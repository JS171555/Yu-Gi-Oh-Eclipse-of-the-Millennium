import { useRef, useState } from 'react';
import { db } from '../data';
import { effectiveStats } from '../engine/fieldEngine';
import { previewChain } from '../engine/gameEngine';
import { playBlockReason } from '../engine/queries';
import type { GameAction, GameState } from '../types/game';
import { dispatchPlayer } from '../ui/actions';
import { ArrowUp, RefreshCw } from '../ui/icons';
import { useUiStore } from '../ui/uiStore';
import { PlacementPicker, buildPlacement } from './PlacementPicker';

const name = (id: number) => db.getCard(id).name;

/** Prévia compacta da jogada; as escolhas continuam ligadas aos mesmos handlers do motor. */
export function PlayBuilder({ game }: { game: GameState }) {
  const selection = useUiStore((s) => s.selection);
  const fieldTarget = useUiStore((s) => s.fieldTarget);
  const posChoice = useUiStore((s) => s.posChoice);
  const starIndex = useUiStore((s) => s.starIndex);
  const fusionMode = useUiStore((s) => s.fusionMode);
  const invocationPreviewActive = useUiStore((s) => s.invocationPreviewActive);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const toggleFieldTarget = useUiStore((s) => s.toggleFieldTarget);
  const enableFusionMode = useUiStore((s) => s.enableFusionMode);
  const setInvocationPreviewActive = useUiStore((s) => s.setInvocationPreviewActive);
  const setInvocationInProgress = useUiStore((s) => s.setInvocationInProgress);
  const [invoking, setInvoking] = useState(false);
  const invocationLock = useRef(false);

  const hand = game.players.player.hand;
  const sel = selection.filter((i) => i < hand.length);
  const cards = sel.map((i) => db.getCard(hand[i] as number));
  const first = cards[0];
  if (!first) return null;
  const block = playBlockReason(game, 'player');

  const chips = (
    <div className="play-selection-summary" data-testid="chain-chips">
      <span>{sel.length} {sel.length === 1 ? 'carta' : 'cartas'} selecionada{sel.length === 1 ? '' : 's'}</span>
      {fieldTarget !== null && game.players.player.monsters[fieldTarget] ? (
        <button type="button" disabled={invoking} onClick={() => toggleFieldTarget(fieldTarget)} className="btn-ghost play-target-chip" title="Remover monstro do campo da jogada">
          Campo: {name((game.players.player.monsters[fieldTarget] as { cardId: number }).cardId)} ×
        </button>
      ) : null}
      {sel.length === 1 && first?.kind === 'monster' && !fusionMode ? (
        <button type="button" disabled={invoking} onClick={enableFusionMode} className="play-clear-selection" data-testid="enter-fusion-mode">Combinar cartas</button>
      ) : null}
      <button type="button" disabled={invoking} onClick={clearSelection} className="play-clear-selection">Limpar</button>
    </div>
  );

  const blocked = block ? <p className="play-blocked" role="alert">{block}</p> : null;

  // Magia ou ritual (carta única, sem monstro do campo)
  if (cards.length === 1 && fieldTarget === null && (first.kind === 'magic' || first.kind === 'ritual')) {
    const ritual = first.kind === 'ritual' ? db.getRitual(first.id) : null;
    const resultCard = ritual ? db.getCard(ritual.result) : null;
    const placement = resultCard ? buildPlacement(resultCard, posChoice, starIndex) : undefined;
    return (
      <div className="play-builder" data-testid="play-builder">
        {chips}
        {ritual && resultCard ? (
          <div className="play-ritual-info">
            <p>Ritual → <b>{resultCard.name}</b> <span>({resultCard.atk}/{resultCard.def})</span></p>
            <p className="play-ritual-materials">
              {ritual.materials.map((m) => {
                const ok = game.players.player.monsters.some((x) => x && !x.faceDown && x.cardId === m);
                return (
                  <span key={m} className={ok ? 'text-emerald-300' : 'text-red-300'}>
                    {ok ? '✓' : '×'} {name(m)}
                  </span>
                );
              })}
            </p>
            <PlacementPicker card={resultCard} disabled={invoking} />
          </div>
        ) : null}
        {blocked}
        <div className="play-actions">
          <button
            type="button"
            disabled={invoking}
            className="btn-gold flex-1 py-2 text-sm"
            onClick={() => dispatchPlayer({ type: 'play', handIndices: sel, placement })}
          >
            {ritual ? 'Realizar ritual' : 'Ativar'}
          </button>
          <button type="button" disabled={invoking} className="btn-ghost px-3 py-2 text-sm" onClick={() => dispatchPlayer({ type: 'play', handIndices: sel, faceDown: true })}>
            Baixar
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
      </div>
    );
  }

  // Cadeia de fusão / invocação / equipamento
  const preview = previewChain(game, 'player', sel, fieldTarget ?? undefined);
  const result = preview.valid && preview.resultCardId !== undefined ? db.getCard(preview.resultCardId) : null;
  const resultStats = preview.valid && preview.chain?.monster ? effectiveStats(preview.chain.monster, game.terrain) : null;
  const fused = preview.chain?.steps.some((s) => s.kind === 'fusion') ?? false;
  const equipTargetAttempt = cards.length === 1 && first.kind === 'equip' && fieldTarget !== null;
  const verb = equipTargetAttempt
    ? 'Equipar'
    : preview.fallbackPlay
      ? 'Jogar última carta'
      : preview.inPlace
        ? 'Equipar'
        : fused
          ? 'Fundir e invocar'
          : 'Invocar';
  const placement = result && !preview.inPlace ? buildPlacement(result, posChoice, starIndex) : undefined;
  const resultIsSelectedCard = Boolean(
    cards.length === 1 && fieldTarget === null && !fused && result?.id === first.id,
  );
  const resultRepeatsSelection = Boolean(
    resultIsSelectedCard && resultStats?.atk === first.atk && resultStats?.def === first.def,
  );
  const shouldAnimateInvocation = sel.length === 1 && fieldTarget === null && first.kind === 'monster'
    && resultIsSelectedCard && !fused && !preview.fallbackPlay;

  return (
    <div className="play-builder" data-testid="play-builder">
      {chips}
      {preview.fallbackPlay ? (
        <p className="play-discard-warning" role="status">Combinação incompatível. Ao confirmar, as cartas anteriores serão descartadas e a última seleção será jogada normalmente.</p>
      ) : result && resultStats ? (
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
      ) : (
        <p className="play-blocked" role="alert">{preview.reason}</p>
      )}
      {result && !preview.inPlace ? <PlacementPicker card={result} disabled={invoking} /> : null}
      {blocked}
      <button
        type="button"
        disabled={invoking || Boolean(block) || (!preview.valid && !equipTargetAttempt)}
        aria-label={shouldAnimateInvocation
          ? invocationPreviewActive ? 'Confirmar invocação' : 'Pré-visualizar invocação'
          : verb === 'Invocar' || verb === 'Fundir e invocar' ? verb : undefined}
        title={shouldAnimateInvocation
          ? invocationPreviewActive ? 'Confirmar invocação' : 'Pré-visualizar invocação'
          : verb === 'Invocar' || verb === 'Fundir e invocar' ? verb : undefined}
        data-testid={shouldAnimateInvocation ? 'invoke-card-action' : undefined}
        className={`${preview.fallbackPlay ? 'btn-discard' : 'btn-gold'} w-full py-2 text-sm`}
        onClick={() => {
          const action: GameAction = { type: 'play', handIndices: sel, fieldSlot: fieldTarget ?? undefined, placement };
          if (!shouldAnimateInvocation || invocationLock.current) {
            if (!invocationLock.current) dispatchPlayer(action);
            return;
          }
          if (!invocationPreviewActive) {
            setInvocationPreviewActive(true);
            return;
          }

          const targetSlot = placement?.slot ?? game.players.player.monsters.findIndex((monster) => monster === null);
          const cardElement = document.querySelector<HTMLElement>('[data-testid="card-preview-overlay"]');
          const targetElement = targetSlot >= 0
            ? document.querySelector<HTMLElement>(`[data-testid="player-monster-${targetSlot}"]`)
            : null;
          const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
          if (!cardElement || !targetElement || reduceMotion || typeof cardElement.animate !== 'function') {
            dispatchPlayer(action);
            return;
          }

          const from = cardElement.getBoundingClientRect();
          const slot = targetElement.getBoundingClientRect();
          const targetWidth = Math.min(from.width, slot.width * 0.686);
          const targetHeight = targetWidth * 86 / 59;
          const left = slot.left + (slot.width - targetWidth) / 2;
          const top = slot.top + (slot.height - targetHeight) / 2;
          invocationLock.current = true;
          setInvoking(true);
          setInvocationInProgress(true);

          // Cancela o voo de entrada, fixa a posição visual atual e então anima ao slot.
          cardElement.getAnimations().forEach((animation) => animation.cancel());
          Object.assign(cardElement.style, {
            left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`,
          });
          const animation = cardElement.animate(
            [
              { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` },
              { left: `${left}px`, top: `${top}px`, width: `${targetWidth}px`, height: `${targetHeight}px` },
            ],
            { duration: 500, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)' },
          );
          let finished = false;
          animation.onfinish = () => {
            if (finished) return;
            finished = true;
            dispatchPlayer(action);
            invocationLock.current = false;
            setInvoking(false);
            setInvocationInProgress(false);
          };
          animation.oncancel = () => {
            if (finished) return;
            finished = true;
            invocationLock.current = false;
            setInvoking(false);
            setInvocationInProgress(false);
          };
        }}
      >
        {verb === 'Invocar' ? (
          <span className="flex justify-center"><ArrowUp aria-hidden="true" className="h-5 w-5" /></span>
        ) : verb === 'Fundir e invocar' ? (
          <span className="flex justify-center"><RefreshCw aria-hidden="true" className="h-5 w-5" /></span>
        ) : verb}
      </button>
    </div>
  );
}
