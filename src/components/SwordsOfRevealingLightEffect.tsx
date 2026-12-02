import { useEffect } from 'react';

interface Props {
  activationId: number;
  onComplete: (activationId: number) => void;
}

const SWORD_IMAGE = '/assets/sword_of_revealing_light.svg';

const SWORDS = [
  { position: 'left', label: 'Espada esquerda' },
  { position: 'center', label: 'Espada central' },
  { position: 'right', label: 'Espada direita' },
] as const;

/** Efeito decorativo da magia; não altera cartas, turnos ou estado do duelo. */
export function SwordsOfRevealingLightEffect({ activationId, onComplete }: Props) {
  useEffect(() => {
    const timer = window.setTimeout(() => onComplete(activationId), 2300);
    return () => window.clearTimeout(timer);
  }, [activationId, onComplete]);

  return (
    <div
      className="swords-revealing-light-overlay"
      aria-hidden="true"
      data-testid="swords-revealing-light-effect"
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
