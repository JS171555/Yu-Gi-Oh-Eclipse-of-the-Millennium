import { db } from '../data';
import { useUiStore } from '../ui/uiStore';
import { cardIcon } from '../ui/labels';
import type { GameState } from '../types/game';
import type { PlayerId } from '../types/player';

interface Props {
  game: GameState;
  owner: PlayerId;
  slot: number;
}

/** Espaço de mágica/equipamento: carta oculta aparece como verso; aberta, como etiqueta compacta. */
export function SpellSlot({ game, owner, slot }: Props) {
  const spell = game.players[owner].spells[slot] ?? null;
  const setFocus = useUiStore((s) => s.setFocus);
  const fxClass = useUiStore((s) => s.fx[`${owner}:spell:${slot}`]);
  if (!spell) return <div className="slot slot-spell is-empty" data-testid={`${owner}-spell-${slot}`} />;
  const hidden = spell.faceDown && owner === 'opponent';
  const card = db.getCard(spell.cardId);
  const Icon = cardIcon(card);
  return (
    <div className="slot slot-spell" data-testid={`${owner}-spell-${slot}`}>
      <button
        type="button"
        onClick={() => setFocus({ kind: 'spell', owner, slot })}
        aria-label={hidden ? 'Carta oculta do oponente' : card.name}
        className={`absolute inset-0 grid place-items-center overflow-hidden rounded-md border border-gold-dim text-[9px] leading-tight ${fxClass ?? ''}`}
        style={{
          background: hidden
            ? 'repeating-linear-gradient(45deg,#3a1f12 0 4px,#5a2f18 4px 8px)'
            : 'linear-gradient(180deg,#2f8f78,#17493e)',
        }}
      >
        {hidden ? null : (
          <span className="flex flex-col items-center gap-0.5 px-0.5 text-center text-white">
            <Icon className="h-3.5 w-3.5" aria-hidden />
            <span className="line-clamp-2 hidden sm:block">{card.name}</span>
            {spell.turnsLeft !== null ? <span className="rounded bg-black/60 px-1 font-bold text-gold">{spell.turnsLeft}t</span> : null}
          </span>
        )}
        {spell.faceDown && owner === 'player' ? <span className="absolute bottom-0 w-full bg-black/60 text-[8px] text-sand">virada</span> : null}
      </button>
    </div>
  );
}
