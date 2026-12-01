import { STRONG_AGAINST } from '../engine/guardianStars';
import type { Card } from '../types/card';
import type { Placement } from '../types/game';
import { STAR_INFO } from '../ui/labels';
import { useUiStore, type PosChoice } from '../ui/uiStore';

const POS: { id: PosChoice; label: string }[] = [
  { id: 'attack-facedown', label: 'Ataque oculto' },
  { id: 'facedown', label: 'Defesa oculta' },
];

/** Converte as escolhas visuais no pedido de posicionamento enviado ao motor. */
export function buildPlacement(card: Card, pos: PosChoice, starIndex: 0 | 1): Placement {
  return {
    position: pos === 'defense' || pos === 'facedown' ? 'defense' : 'attack',
    faceDown: pos === 'facedown' || pos === 'attack-facedown',
    star: card.stars ? card.stars[starIndex] : undefined,
  };
}

/** Escolha de posição e estrela guardiã do monstro que será invocado. */
export function PlacementPicker({ card }: { card: Card }) {
  const posChoice = useUiStore((s) => s.posChoice);
  const starIndex = useUiStore((s) => s.starIndex);
  const setPosChoice = useUiStore((s) => s.setPosChoice);
  const setStarIndex = useUiStore((s) => s.setStarIndex);
  return (
    <div className="space-y-2" data-testid="placement-picker">
      <div className="flex gap-1" role="group" aria-label="Posição">
        {POS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPosChoice(p.id)}
            className={`btn-ghost flex-1 px-1 py-1.5 text-xs ${posChoice === p.id ? 'is-on' : ''}`}
            aria-pressed={posChoice === p.id}
          >
            {p.label}
          </button>
        ))}
      </div>
      {card.stars ? (
        <div className="flex gap-1" role="group" aria-label="Estrela guardiã">
          {card.stars.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => setStarIndex(i as 0 | 1)}
              className={`btn-ghost flex-1 px-1 py-1 text-xs ${starIndex === i ? 'is-on' : ''}`}
              aria-pressed={starIndex === i}
            >
              {STAR_INFO[s].glyph} {STAR_INFO[s].pt}
              <span className="block text-[10px] text-sand/60">vence {STAR_INFO[STRONG_AGAINST[s]].pt}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
