import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PlayerId } from '../types/player';

interface Props {
  targetOwner: PlayerId;
  onComplete: () => void;
}

const SLOT_COUNT = 5;
const FRAME_COUNT = 16;
// 16 quadros a 24 ms = 384 ms por zona; cinco zonas concluem em 1,92 s.
const FRAME_DURATION_MS = 24;
const IMPACT_DURATION_MS = FRAME_COUNT * FRAME_DURATION_MS;
const TOTAL_DURATION_MS = IMPACT_DURATION_MS * SLOT_COUNT;
const RIGHT_TO_LEFT_SLOTS = [5, 4, 3, 2, 1] as const;
const LEFT_TO_RIGHT_SLOTS = [1, 2, 3, 4, 5] as const;
// Quadros estáticos extraídos do WEBP do Drive para impedir repetição do loop nativo.
const IMPACT_FRAMES = Array.from(
  { length: FRAME_COUNT },
  (_, frame) => `/assets/effects/raigeki-lightning-purple-yellow-frames/frame-${frame}.png`,
);

interface OverlayBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Sequencia um impacto por vez, da zona mais à direita até a mais à esquerda. */
export function RaigekiLightningEffect({ targetOwner, onComplete }: Props) {
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [activeFrame, setActiveFrame] = useState<number | null>(null);
  const [overlayBounds, setOverlayBounds] = useState<OverlayBounds | null>(null);
  const onCompleteRef = useRef(onComplete);
  const slotOrder = targetOwner === 'player' ? LEFT_TO_RIGHT_SLOTS : RIGHT_TO_LEFT_SLOTS;

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useIsomorphicLayoutEffect(() => {
    // A fileira de monstros define o centro de cada zona de invocação atingida.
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

    let cancelled = false;
    const timers: number[] = [];
    const startSequence = () => {
      if (cancelled) return;
      setActiveSlot(slotOrder[0]);
      setActiveFrame(0);
      for (let step = 1; step < SLOT_COUNT * FRAME_COUNT; step += 1) {
        timers.push(window.setTimeout(() => {
          const slotIndex = Math.floor(step / FRAME_COUNT);
          setActiveSlot(slotOrder[slotIndex] ?? null);
          setActiveFrame(step % FRAME_COUNT);
        }, step * FRAME_DURATION_MS));
      }
      timers.push(window.setTimeout(() => onCompleteRef.current(), TOTAL_DURATION_MS));
    };
    const preload = IMPACT_FRAMES.map((src) => new Promise<void>((resolve) => {
      const image = new Image();
      image.onload = () => resolve();
      image.onerror = () => resolve();
      image.src = src;
      if (image.complete) resolve();
    }));
    Promise.all(preload).then(startSequence);

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [slotOrder]);

  const overlay = (
    <div
      className="raigeki-lightning-overlay"
      aria-hidden="true"
      data-testid="raigeki-lightning-effect"
      data-target-owner={targetOwner}
      data-target-row="monsters"
      data-slot-order={slotOrder.join(',')}
      data-frame-count={FRAME_COUNT}
      data-frame-duration-ms={FRAME_DURATION_MS}
      data-impact-duration-ms={IMPACT_DURATION_MS}
      data-total-duration-ms={TOTAL_DURATION_MS}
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
            {activeSlot === slot && activeFrame !== null ? (
              <img src={IMPACT_FRAMES[activeFrame]} alt="" draggable={false} data-frame={activeFrame} />
            ) : null}
          </span>
        );
      })}
    </div>
  );

  return overlayBounds ? createPortal(overlay, document.body) : overlay;
}
