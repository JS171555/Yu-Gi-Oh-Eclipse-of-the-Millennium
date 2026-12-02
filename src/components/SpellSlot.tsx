import { db } from '../data';
import { useUiStore } from '../ui/uiStore';
import { cardIcon } from '../ui/labels';
import type { GameState } from '../types/game';
import type { PlayerId } from '../types/player';
import { CardView } from './CardView';

interface Props {
  game: GameState;
  owner: PlayerId;
  slot: number;
}

const SWORDS_OF_REVEALING_LIGHT_CARD_ID = 348;

/** Espaço de magia/equipamento: ocultas usam o verso; Swords ativa mostra a arte da carta. */
export function SpellSlot({ game, owner, slot }: Props) {
  const spell = game.players[owner].spells[slot] ?? null;
  const setFocus = useUiStore((s) => s.setFocus);
  const fxClass = useUiStore((s) => s.fx[`${owner}:spell:${slot}`]);
  if (!spell) return <div className="slot slot-spell is-empty" data-testid={`${owner}-spell-${slot}`} />;
  const hidden = spell.faceDown;
  const card = db.getCard(spell.cardId);
  const Icon = cardIcon(card);
  return (
    <div className="slot slot-spell" data-testid={`${owner}-spell-${slot}`}>
      <button
        type="button"
        onClick={() => setFocus({ kind: 'spell', owner, slot })}
        aria-label={hidden ? 'Carta virada para baixo' : card.name}
        className={`absolute inset-0 grid place-items-center overflow-hidden rounded-md text-[9px] leading-tight ${hidden ? '' : 'border border-gold-dim'} ${fxClass ?? ''}`}
        style={{
          background: hidden
            ? 'transparent'
            : 'linear-gradient(180deg,#2f8f78,#17493e)',
        }}
      >
        {hidden ? <CardView cardId={null} /> : spell.cardId === SWORDS_OF_REVEALING_LIGHT_CARD_ID ? (
          <>
            <img
              src="/cards/348.jpg"
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-0.5 bg-black/65 px-0.5 py-0.5 text-[8px] leading-tight text-white">
              <span className="hidden min-w-0 line-clamp-1 sm:block">{card.name}</span>
              {spell.turnsLeft !== null ? <span className="shrink-0 rounded bg-black/70 px-1 font-bold text-gold">{spell.turnsLeft}t</span> : null}
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-0.5 px-0.5 text-center text-white">
            <Icon className="h-3.5 w-3.5" aria-hidden />
            <span className="line-clamp-2 hidden sm:block">{card.name}</span>
            {spell.turnsLeft !== null ? <span className="rounded bg-black/60 px-1 font-bold text-gold">{spell.turnsLeft}t</span> : null}
          </span>
        )}
      </button>
    </div>
  );
}
