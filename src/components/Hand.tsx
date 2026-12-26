import { somSelecaoCarta } from '../ui/duelSfx';
import { useLayoutEffect, useRef } from 'react';
import { db } from '../data';
import type { GameState } from '../types/game';
import { useUiStore } from '../ui/uiStore';
import { CardView } from './CardView';

/** Mão do jogador. Tocar escolhe/remove a carta (a ordem continua definindo a fusão). */
export function Hand({ game }: { game: GameState }) {
  const hand = game.players.player.hand;
  const selection = useUiStore((s) => s.selection);
  const fusionMode = useUiStore((s) => s.fusionMode);
  const invocationPreviewActive = useUiStore((s) => s.invocationPreviewActive);
  const fusionPreviewPhase = useUiStore((s) => s.fusionPreviewPhase);
  const invocationPreviewReturning = useUiStore((s) => s.invocationPreviewReturning);
  const invocationInProgress = useUiStore((s) => s.invocationInProgress);
  const freshDraw = useUiStore((s) => s.freshDraw);
  const toggleHand = useUiStore((s) => s.toggleHand);
  const setFocus = useUiStore((s) => s.setFocus);
  const myTurn = game.active === 'player' && !game.winner;
  const fusionPreviewActive = fusionPreviewPhase !== 'idle';
  const previewActive = (invocationPreviewActive && selection.length === 1 && !fusionMode) || fusionPreviewActive;
  const selectionLocked = invocationPreviewActive || fusionPreviewActive;
  const firstFresh = hand.length - freshDraw.count;
  const handRef = useRef<HTMLElement>(null);
  const previousRects = useRef(new Map<string, { left: number; top: number }>());

  // Identidades por carta, em vez do índice, preservam os nós restantes ao baixar/jogar uma carta.
  const occurrences = new Map<number, number>();
  const entries = hand.map((id) => {
    const occurrence = occurrences.get(id) ?? 0;
    occurrences.set(id, occurrence + 1);
    return { id, key: `${id}:${occurrence}` };
  });

  useLayoutEffect(() => {
    const root = handRef.current;
    if (!root) return;

    const nextRects = new Map<string, { left: number; top: number }>();
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    root.querySelectorAll<HTMLElement>('[data-hand-card-key]').forEach((element) => {
      const key = element.dataset.handCardKey;
      if (!key) return;
      const rect = element.getBoundingClientRect();
      const next = { left: rect.left, top: rect.top };
      const previous = previousRects.current.get(key);
      if (previous && !reduceMotion && typeof element.animate === 'function') {
        const dx = previous.left - next.left;
        const dy = previous.top - next.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          element.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
            { duration: 360, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)' },
          );
        }
      }
      nextRects.set(key, next);
    });
    previousRects.current = nextRects;
  }, [hand]);

  return (
    <section
      ref={handRef}
      className="hand-zone flex justify-center -space-x-3 px-1 pb-1 pt-4 sm:space-x-1"
      aria-label="Sua mão"
      data-testid="hand"
      style={{ ['--hand-count' as string]: Math.max(1, hand.length) }}
    >
      {entries.map(({ id, key }, i) => {
        const order = selection.indexOf(i);
        const fresh = freshDraw.count > 0 && i >= firstFresh;
        return (
          <div
            key={key}
            className="relative"
            data-hand-card-key={key}
            style={{ ['--i' as string]: fresh ? i - firstFresh : 0 }}
          >
            {order >= 0 && !previewActive ? <span className="order-badge" aria-hidden>{order + 1}</span> : null}
            <button
              type="button"
              className={`hand-card hand-w block ${order >= 0 ? 'is-selected' : ''} ${previewActive && order >= 0 ? 'is-preview-source' : ''} ${myTurn ? '' : 'is-dim'} ${fresh ? (game.turn === 1 ? 'fx-deal' : 'fx-draw') : ''}`}
              disabled={invocationInProgress || invocationPreviewReturning || fusionPreviewActive || (myTurn && selectionLocked && order < 0)}
              aria-pressed={order >= 0}
              aria-label={`${db.getCard(id).name}${order >= 0 ? `, selecionada em ${order + 1}º` : selectionLocked && myTurn ? ', indisponível durante a prévia da carta selecionada' : ''}`}
              data-testid={`hand-card-${i}`}
              onClick={() => { somSelecaoCarta.tocar(); if (myTurn) toggleHand(i); else setFocus({ kind: 'hand', index: i }); }}
            >
              <CardView cardId={id} showIcons={false} />
            </button>
          </div>
        );
      })}
    </section>
  );
}
