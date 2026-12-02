import type { PlayerId } from '../types/player';

interface Props {
  targetOwner: PlayerId;
}

const SWORD_IMAGE = '/assets/sword_of_revealing_light.svg';

const SWORDS = [
  { position: 'left', label: 'Espada esquerda' },
  { position: 'center', label: 'Espada central' },
  { position: 'right', label: 'Espada direita' },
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
