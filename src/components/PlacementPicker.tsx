import { STRONG_AGAINST } from '../engine/guardianStars';
import type { Card } from '../types/card';
import type { Placement } from '../types/game';
import { somCartaNaMao } from '../ui/duelSfx';
import { RotateCcw } from '../ui/icons';
import { STAR_INFO } from '../ui/labels';
import { useUiStore, type PosChoice } from '../ui/uiStore';

export function nextPreviewPosition(pos: PosChoice): PosChoice {
  return pos === 'attack-facedown' ? 'attack' : 'attack-facedown';
}

export function PlacementFaceToggle({ disabled = false }: { disabled?: boolean }) {
  const posChoice = useUiStore((s) => s.posChoice);
  const setPosChoice = useUiStore((s) => s.setPosChoice);
  const faceDown = posChoice === 'attack-facedown' || posChoice === 'facedown';
  const label = faceDown ? 'Girar para Invocação Normal' : 'Girar para Ataque Oculto';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => { somCartaNaMao.tocar(); setPosChoice(nextPreviewPosition(posChoice)); }}
      className="btn-ghost preview-face-toggle"
      aria-label={label}
      title={label}
      aria-pressed={faceDown}
      data-testid="toggle-card-preview-face"
    >
      <RotateCcw aria-hidden="true" className="h-4 w-4" />
      <span className="face-toggle-asset" aria-hidden="true" />
    </button>
  );
}

/** Converte as escolhas visuais no pedido de posicionamento enviado ao motor. */
export function buildPlacement(card: Card, pos: PosChoice, starIndex: 0 | 1): Placement {
  return {
    position: pos === 'defense' || pos === 'facedown' ? 'defense' : 'attack',
    faceDown: pos === 'facedown' || pos === 'attack-facedown',
    star: card.stars ? card.stars[starIndex] : undefined,
  };
}

/** Escolha de posição e estrela guardiã do monstro que será invocado. */
export function PlacementPicker({ card, disabled = false, showFaceToggle = true }: { card: Card; disabled?: boolean; showFaceToggle?: boolean }) {
  const starIndex = useUiStore((s) => s.starIndex);
  const setStarIndex = useUiStore((s) => s.setStarIndex);
  return (
    <div className="space-y-2" data-testid="placement-picker">
      {card.stars && showFaceToggle ? (
        <div className="flex justify-end">
          <PlacementFaceToggle disabled={disabled} />
        </div>
      ) : null}
      {card.stars ? (
        <div className="flex gap-1" role="group" aria-label="Estrela guardiã">
          {card.stars.map((s, i) => (
            <button
              key={s}
              type="button"
              disabled={disabled}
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
