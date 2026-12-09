import { useEffect, useRef } from 'react';
import type { PlayerId } from '../types/player';

interface Props {
  targetOwner: PlayerId;
  onComplete: () => void;
}

const LIGHTNING_IMAGE = '/assets/raigeki-lightning.svg';
const STRIKE_ORDER = [4, 3, 2, 1, 0] as const;
const SEQUENCE_DURATION_MS = 1_020;

/** Raios que atingem as cinco zonas de monstros em sequência, da direita para a esquerda. */
export function RaigekiLightningEffect({ targetOwner, onComplete }: Props) {
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const timeout = window.setTimeout(() => onCompleteRef.current(), SEQUENCE_DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <div
      className="raigeki-lightning-overlay"
      aria-hidden="true"
      data-testid="raigeki-lightning-effect"
      data-target-owner={targetOwner}
    >
      {STRIKE_ORDER.map((slot) => (
        <span
          className={`raigeki-lightning-strike raigeki-lightning-strike--slot-${slot + 1}`}
          key={slot}
        >
          <img src={LIGHTNING_IMAGE} alt="" draggable={false} />
          <i className="raigeki-lightning-impact" />
        </span>
      ))}
    </div>
  );
}
