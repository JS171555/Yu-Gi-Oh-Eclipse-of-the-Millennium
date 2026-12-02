import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { completeSpellEntry } from '../ui/spellFx';
import { useUiStore } from '../ui/uiStore';
import { CardView } from './CardView';

/** Voo visual independente do estado do duelo; a carta apenas aterrissa no slot escolhido. */
export function SpellEntryOverlay() {
  const entry = useUiStore((state) => state.spellEntry);
  const flightRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!entry || entry.phase !== 'flying') return;
    const element = flightRef.current;
    if (!element || typeof window === 'undefined') return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduceMotion || typeof element.animate !== 'function') {
      const timer = window.setTimeout(() => completeSpellEntry(entry.id), reduceMotion ? 80 : 450);
      return () => window.clearTimeout(timer);
    }

    const dx = entry.sourceRect.left - entry.targetRect.left;
    const dy = entry.sourceRect.top - entry.targetRect.top;
    const sx = entry.sourceRect.width / entry.targetRect.width;
    const sy = entry.sourceRect.height / entry.targetRect.height;
    const sameSlot = Math.abs(dx) < 2 && Math.abs(dy) < 2;
    const animation = element.animate(
      sameSlot
        ? [
            { transform: 'perspective(700px) rotateY(78deg) scale(.94)', opacity: 0.72, filter: 'brightness(1.35)' },
            { transform: 'perspective(700px) rotateY(0deg) scale(1)', opacity: 1, filter: 'brightness(1.12)', offset: 0.72 },
            { transform: 'perspective(700px) rotateY(0deg) scale(1)', opacity: 1, filter: 'brightness(1)' },
          ]
        : [
            { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy}) rotate(-3deg)`, opacity: 0.94, filter: 'brightness(1.2)' },
            { transform: `translate3d(${dx * 0.34}px, ${dy * 0.34}px, 0) scale(${1 + (sx - 1) * 0.34}, ${1 + (sy - 1) * 0.34}) rotate(1deg)`, opacity: 1, filter: 'brightness(1.25)', offset: 0.76 },
            { transform: 'translate3d(0, 0, 0) scale(1, 1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
          ],
      { duration: sameSlot ? 420 : 560, easing: 'cubic-bezier(0.18, 0.76, 0.22, 1)', fill: 'both' },
    );
    animation.onfinish = () => completeSpellEntry(entry.id);
    animation.oncancel = () => completeSpellEntry(entry.id);
    return () => animation.cancel();
  }, [entry?.id, entry?.phase]);

  if (!entry || entry.phase !== 'flying' || typeof document === 'undefined') return null;
  return createPortal(
    <div
      ref={flightRef}
      className="spell-entry-flight"
      style={{
        left: entry.targetRect.left,
        top: entry.targetRect.top,
        width: entry.targetRect.width,
        height: entry.targetRect.height,
      }}
      aria-hidden="true"
      data-testid="spell-entry-flight"
    >
      <CardView cardId={entry.faceDown ? null : entry.cardId} useLocalArt={!entry.faceDown} />
    </div>,
    document.body,
  );
}
