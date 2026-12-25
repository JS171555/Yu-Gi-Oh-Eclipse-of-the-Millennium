import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { db } from '../data';
import type { GameState } from '../types/game';
import { useUiStore } from '../ui/uiStore';
import { CardView } from './CardView';

/** Carta flutuante de prévia. A UI não altera o estado do duelo até a ação ser confirmada. */
export function CardPreviewOverlay({ game }: { game: GameState }) {
  const selection = useUiStore((s) => s.selection);
  const fusionMode = useUiStore((s) => s.fusionMode);
  const fusionPreviewPhase = useUiStore((s) => s.fusionPreviewPhase);
  const fusionPreviewCardId = useUiStore((s) => s.fusionPreviewCardId);
  const fusionPreviewIsFusionResult = useUiStore((s) => s.fusionPreviewIsFusionResult);
  const invocationPreviewActive = useUiStore((s) => s.invocationPreviewActive);
  const invocationPreviewReturning = useUiStore((s) => s.invocationPreviewReturning);
  const finishPreviewReturn = useUiStore((s) => s.finishInvocationPreviewReturn);
  const posChoice = useUiStore((s) => s.posChoice);
  const fusionPreviewResultActive = fusionPreviewPhase === 'result' && fusionPreviewCardId !== null;
  const fusionResultTextureActive = fusionPreviewResultActive && fusionPreviewIsFusionResult;
  const cardIndex = invocationPreviewActive && selection.length === 1 && !fusionMode ? selection[0] : null;
  const cardId: number | undefined = fusionPreviewResultActive
    ? fusionPreviewCardId ?? undefined
    : cardIndex === null ? undefined : game.players.player.hand[cardIndex];
  const card = cardId === undefined ? undefined : db.findCard(cardId);
  const isMonster = card?.kind === 'monster';
  // Carta que sobra de uma fusão falha (magia, armadilha, equip ou ritual) usa o mesmo modelo grande do editor de deck.
  const officialLayout = fusionPreviewResultActive && !fusionPreviewIsFusionResult && card !== undefined && !isMonster;
  const faceDown = isMonster && (posChoice === 'attack-facedown' || posChoice === 'facedown');
  const overlayRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay || cardId === undefined) return;
    if (invocationPreviewReturning) return;

    const field = document.querySelector<HTMLElement>('.duel-board-surface');
    const fieldRect = field?.getBoundingClientRect();
    const bounds = fieldRect ?? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const width = Math.max(1, Math.min(148, window.innerWidth * 0.34, bounds.width * 0.4, bounds.height * 0.62 * 59 / 86));
    const height = width * 86 / 59;
    const left = bounds.left + (bounds.width - width) / 2;
    const top = Math.max(bounds.top, Math.min(bounds.top + bounds.height - height, bounds.top + (bounds.height - height) / 2));
    Object.assign(overlay.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });

    if (fusionPreviewResultActive) {
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      if (reduceMotion || typeof overlay.animate !== 'function') return;
      const animation = overlay.animate(
        [
          { transform: 'scale(.2) rotateY(-80deg)', opacity: 0, filter: 'brightness(2.2)' },
          { transform: 'scale(1.06) rotateY(8deg)', opacity: 1, filter: 'brightness(1.35)', offset: 0.76 },
          { transform: 'scale(1) rotateY(0deg)', opacity: 1, filter: 'brightness(1)' },
        ],
        { duration: 480, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)' },
      );
      return () => animation.cancel();
    }
    if (cardIndex === null) return;

    const source = document.querySelector<HTMLElement>(`[data-testid="hand-card-${cardIndex}"]`);
    const sourceRect = source?.getBoundingClientRect();
    const sourceWidth = sourceRect?.width ?? 0;
    const sourceHeight = sourceRect?.height ?? 0;
    if (!sourceRect || sourceWidth <= 0 || sourceHeight <= 0) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduceMotion || typeof overlay.animate !== 'function') return;
    const animation = overlay.animate(
      [
        {
          transform: `translate(${sourceRect.left - left}px, ${sourceRect.top - top}px) scale(${sourceWidth / width}, ${sourceHeight / height})`,
        },
        { transform: 'translate(0, 0) scale(1, 1)' },
      ],
      { duration: 480, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)' },
    );
    return () => animation.cancel();
  }, [cardIndex, cardId, fusionPreviewResultActive, invocationPreviewReturning]);

  useLayoutEffect(() => {
    if (!invocationPreviewReturning) return;
    const overlay = overlayRef.current;
    const source = cardIndex === null
      ? null
      : document.querySelector<HTMLElement>(`[data-testid="hand-card-${cardIndex}"]`);
    const sourceRect = source?.getBoundingClientRect();
    if (!overlay || !sourceRect || sourceRect.width <= 0 || sourceRect.height <= 0) {
      finishPreviewReturn();
      return;
    }

    const from = overlay.getBoundingClientRect();
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduceMotion || typeof overlay.animate !== 'function') {
      finishPreviewReturn();
      return;
    }

    Object.assign(overlay.style, {
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      height: `${from.height}px`,
      transform: 'none',
    });
    const animation = overlay.animate(
      [
        { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` },
        { left: `${sourceRect.left}px`, top: `${sourceRect.top}px`, width: `${sourceRect.width}px`, height: `${sourceRect.height}px` },
      ],
      { duration: 380, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)' },
    );
    animation.onfinish = finishPreviewReturn;
    return () => animation.cancel();
  }, [invocationPreviewReturning, cardIndex, cardId, finishPreviewReturn]);

  if (typeof document === 'undefined' || cardId === undefined) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className={`card-preview-overlay ${fusionResultTextureActive ? 'is-fusion-result-preview' : ''} ${officialLayout ? 'card-preview-overlay--official' : ''}`}
      data-testid="card-preview-overlay"
      data-card-id={cardId}
      aria-hidden="true"
    >
      <div className={`card-preview-flipper ${faceDown ? 'is-face-down' : ''}`}>
        <div className="card-preview-face card-preview-front">
          <CardView cardId={cardId} showStatLabels={!officialLayout} hideMagicMetadata={!officialLayout} showLevelStars={officialLayout} isFusionResult={fusionResultTextureActive} />
        </div>
        <div className="card-preview-face card-preview-back">
          <CardView cardId={null} faceDown />
        </div>
      </div>
    </div>,
    document.body,
  );
}
