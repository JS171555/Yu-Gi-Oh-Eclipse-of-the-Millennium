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
  const invocationPreviewActive = useUiStore((s) => s.invocationPreviewActive);
  const posChoice = useUiStore((s) => s.posChoice);
  const cardIndex = invocationPreviewActive && selection.length === 1 && !fusionMode ? selection[0] : null;
  const cardId = cardIndex === null ? undefined : game.players.player.hand[cardIndex];
  const card = cardId === undefined ? undefined : db.getCard(cardId);
  const isMonster = card?.kind === 'monster';
  const faceDown = isMonster && (posChoice === 'attack-facedown' || posChoice === 'facedown');
  const overlayRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay || cardIndex === null || cardId === undefined) return;

    const source = document.querySelector<HTMLElement>(`[data-testid="hand-card-${cardIndex}"]`);
    const sourceRect = source?.getBoundingClientRect();
    const sourceWidth = sourceRect?.width ?? 0;
    const sourceHeight = sourceRect?.height ?? 0;
    const field = document.querySelector<HTMLElement>('.duel-board-surface');
    const fieldRect = field?.getBoundingClientRect();
    const bounds = fieldRect ?? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const width = Math.max(64, Math.min(148, window.innerWidth * 0.34, bounds.width * 0.4, bounds.height * 0.62 * 59 / 86));
    const height = width * 86 / 59;
    const left = bounds.left + (bounds.width - width) / 2;
    const top = Math.max(bounds.top, Math.min(bounds.top + bounds.height - height, bounds.top + (bounds.height - height) / 2));
    Object.assign(overlay.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });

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
  }, [cardIndex, cardId]);

  if (typeof document === 'undefined' || cardIndex === null || cardId === undefined) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className="card-preview-overlay"
      data-testid="card-preview-overlay"
      data-card-id={cardId}
      aria-hidden="true"
    >
      <div className={`card-preview-flipper ${faceDown ? 'is-face-down' : ''}`}>
        <div className="card-preview-face card-preview-front">
          <CardView cardId={cardId} />
        </div>
        <div className="card-preview-face card-preview-back">
          <CardView cardId={null} faceDown />
        </div>
      </div>
    </div>,
    document.body,
  );
}
