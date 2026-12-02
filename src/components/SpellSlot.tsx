import { db } from '../data';
import { useUiStore } from '../ui/uiStore';
import type { GameState } from '../types/game';
import type { PlayerId } from '../types/player';
import { CardView } from './CardView';

interface Props {
  game: GameState;
  owner: PlayerId;
  slot: number;
}

/** Espaço de magia/equipamento: abertas mostram a carta completa; ocultas usam o verso. */
export function SpellSlot({ game, owner, slot }: Props) {
  const spell = game.players[owner].spells[slot] ?? null;
  const setFocus = useUiStore((s) => s.setFocus);
  const fxClass = useUiStore((s) => s.fx[`${owner}:spell:${slot}`]);
  const spellEntry = useUiStore((s) => s.spellEntry);
  const arrival = spellEntry?.player === owner && spellEntry.slot === slot ? spellEntry : null;
  const transientCard = arrival?.phase === 'landed' && spell?.cardId !== arrival.cardId;
  if (!spell && !transientCard) return <div className="slot slot-spell relative is-empty" data-testid={`${owner}-spell-${slot}`} />;
  const hidden = spell?.faceDown ?? false;
  const cardId = spell?.cardId ?? arrival?.cardId;
  if (cardId === undefined) return <div className="slot slot-spell relative is-empty" data-testid={`${owner}-spell-${slot}`} />;
  const card = db.getCard(cardId);
  return (
    <div className="slot slot-spell relative" data-testid={`${owner}-spell-${slot}`}>
      {transientCard ? (
        <div className="absolute inset-0 grid place-items-center overflow-hidden rounded-sm" aria-hidden="true">
          <CardView cardId={arrival?.faceDown ? null : cardId} useLocalArt={!arrival?.faceDown} />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setFocus({ kind: 'spell', owner, slot })}
          aria-label={hidden ? 'Carta virada para baixo' : card.name}
          className={`absolute inset-0 grid place-items-center overflow-hidden rounded-md text-[9px] leading-tight ${hidden ? '' : 'border border-gold-dim'} ${fxClass ?? ''}`}
          style={{
            opacity: arrival?.phase === 'flying' && spell?.cardId === arrival.cardId ? 0 : 1,
            background: hidden
              ? 'transparent'
              : 'linear-gradient(180deg,#2f8f78,#17493e)',
          }}
        >
          {hidden ? <CardView cardId={null} /> : <CardView cardId={cardId} useLocalArt />}
        </button>
      )}
    </div>
  );
}
