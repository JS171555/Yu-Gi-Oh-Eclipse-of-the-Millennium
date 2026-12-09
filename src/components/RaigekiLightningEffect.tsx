import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties } from 'react';
import type { PlayerId } from '../types/player';

interface Props {
  targetOwner: PlayerId;
  onComplete: () => void;
}

interface StrikePoint {
  slot: number;
  x: number;
  y: number;
}

const LIGHTNING_IMAGE = '/assets/raigeki-lightning.svg';
const STRIKE_ORDER = [4, 3, 2, 1, 0] as const;
const SEQUENCE_DURATION_MS = 1_020;

/** Raios gigantes que entram pela borda superior e atingem os centros das cinco zonas. */
export function RaigekiLightningEffect({ targetOwner, onComplete }: Props) {
  const [points, setPoints] = useState<StrikePoint[]>([]);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useLayoutEffect(() => {
    const slots = Array.from({ length: 5 }, (_, slot) =>
      document.querySelector<HTMLElement>(`[data-testid="${targetOwner}-monster-${slot}"]`),
    );
    const update = () => {
      setPoints(slots.flatMap((element, slot) => {
        if (!element) return [];
        const rect = element.getBoundingClientRect();
        return [{ slot, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }];
      }));
    };

    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    slots.forEach((element) => { if (element) observer?.observe(element); });
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [targetOwner]);

  useEffect(() => {
    const timeout = window.setTimeout(() => onCompleteRef.current(), SEQUENCE_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, []);

  return createPortal(
    <div
      className="raigeki-lightning-overlay"
      aria-hidden="true"
      data-testid="raigeki-lightning-effect"
      data-target-owner={targetOwner}
    >
      {STRIKE_ORDER.map((slot) => {
        const point = points.find((candidate) => candidate.slot === slot);
        if (!point) return null;
        return (
          <span
            className={`raigeki-lightning-strike raigeki-lightning-strike--slot-${slot + 1}`}
            key={slot}
            style={{ left: `${point.x}px`, top: `${point.y}px`, '--impact-y': `${point.y}px` } as CSSProperties}
          >
            <img src={LIGHTNING_IMAGE} alt="" draggable={false} />
            <i className="raigeki-lightning-impact" />
          </span>
        );
      })}
    </div>,
    document.body,
  );
}
