import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PlayerId } from '../types/player';

interface Props {
  targetOwner: PlayerId;
  onComplete: () => void;
}

const SLOT_COUNT = 5;
const BOLT_DURATION_MS = 460;
const TOTAL_DURATION_MS = BOLT_DURATION_MS * SLOT_COUNT;
const RIGHT_TO_LEFT_SLOTS = [5, 4, 3, 2, 1] as const;
const BOLT_IMAGE = '/assets/effects/raigeki-lightning.webp';

interface OverlayBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Sequencia um raio por vez, da zona mais à direita até a mais à esquerda. */
export function RaigekiLightningEffect({ targetOwner, onComplete }: Props) {
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [overlayBounds, setOverlayBounds] = useState<OverlayBounds | null>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useIsomorphicLayoutEffect(() => {
    const targetRow = document.querySelector<HTMLElement>(`.field-side--${targetOwner} .field-row--monsters`);
    if (!targetRow) return;

    const updateBounds = () => {
      const rect = targetRow.getBoundingClientRect();
      setOverlayBounds({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    };

    updateBounds();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateBounds);
    observer?.observe(targetRow);
    window.addEventListener('resize', updateBounds);
    window.addEventListener('scroll', updateBounds, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateBounds);
      window.removeEventListener('scroll', updateBounds, true);
    };
  }, [targetOwner]);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reducedMotion) {
      const timeout = window.setTimeout(() => onCompleteRef.current(), 0);
      return () => window.clearTimeout(timeout);
    }

    setActiveSlot(RIGHT_TO_LEFT_SLOTS[0]);
    const timers: number[] = [];
    RIGHT_TO_LEFT_SLOTS.slice(1).forEach((slot, index) => {
      timers.push(window.setTimeout(() => setActiveSlot(slot), BOLT_DURATION_MS * (index + 1)));
    });
    timers.push(window.setTimeout(() => onCompleteRef.current(), TOTAL_DURATION_MS));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const overlay = (
    <div
      className="raigeki-lightning-overlay"
      aria-hidden="true"
      data-testid="raigeki-lightning-effect"
      data-target-owner={targetOwner}
      data-slot-order={RIGHT_TO_LEFT_SLOTS.join(',')}
      style={overlayBounds ?? undefined}
    >
      {Array.from({ length: SLOT_COUNT }, (_, index) => {
        const slot = index + 1;
        return (
          <span
            className={`raigeki-lightning-bolt raigeki-lightning-bolt--slot-${slot}`}
            key={slot}
            data-testid={`raigeki-lightning-slot-${slot}`}
          >
            {activeSlot === slot ? <img src={BOLT_IMAGE} alt="" draggable={false} /> : null}
          </span>
        );
      })}
    </div>
  );

  return overlayBounds ? createPortal(overlay, document.body) : overlay;
}
