import type { PlayerId } from '../types/player';

interface Props {
  targetOwner: PlayerId;
}

const SWORD_IMAGE = '/assets/sword_of_revealing_light.svg';

const SWORDS = [
  { position: 'slot-1', label: 'Espada da primeira zona' },
  { position: 'slot-2', label: 'Espada da segunda zona' },
  { position: 'slot-3', label: 'Espada da zona central' },
  { position: 'slot-4', label: 'Espada da quarta zona' },
  { position: 'slot-5', label: 'Espada da quinta zona' },
] as const;

/** Efeito visual persistente enquanto Swords of Revealing Light estiver ativa. */
export function SwordsOfRevealingLightEffect({ targetOwner }: Props) {
  return (
    <div
      className="swords-revealing-light-overlay"
      aria-hidden="true"
      data-testid="swords-revealing-light-effect"
      data-target-owner={targetOwner}
    >
      {SWORDS.map(({ position, label }) => (
        <span
          className={`swords-revealing-light-sword swords-revealing-light-sword--${position}`}
          key={position}
        >
          <img src={SWORD_IMAGE} alt={label} draggable={false} />
        </span>
      ))}
    </div>
  );
}
