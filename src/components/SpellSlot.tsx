import { somDialogo } from '../ui/duelSfx';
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
  const fusionPreviewPhase = useUiStore((s) => s.fusionPreviewPhase);
  const focus = useUiStore((s) => s.focus);
  const fxClass = useUiStore((s) => s.fx[`${owner}:spell:${slot}`]);
  const reveal = useUiStore((s) => s.trapReveal);
  const allGhosts = useUiStore((s) => s.ghosts);
  // Magia/armadilha destruída após ativação: mesmo fantasma (`fx-ghost`) usado nos monstros destruídos.
  const ghosts = allGhosts.filter((g) => g.zone === 'spell' && g.player === owner && g.slot === slot).map((g) => (
    <div key={g.id} className="fx-ghost absolute inset-0 z-10" style={{ animationDelay: '0.3s' }}>
      <CardView cardId={g.cardId} useLocalArt showIcons={false} />
    </div>
  ));
  // Fake Trap: a carta do campo é revelada com a mesma rotação (`fx-flip`) das demais cartas viradas.
  if (reveal && reveal.owner === owner && reveal.slot === slot) {
    return (
      <div className="slot slot-spell" data-testid={`${owner}-spell-${slot}`}>
        <button
          type="button"
          disabled
          aria-label={db.findCard(reveal.cardId)?.name ?? 'Carta revelada'}
          className="absolute inset-0 grid place-items-center overflow-hidden rounded-md text-[9px] leading-tight fx-flip"
          style={{ background: 'transparent', border: 0 }}
        >
          <CardView cardId={reveal.cardId} useLocalArt showIcons={false} />
        </button>
      </div>
    );
  }
  if (!spell) return <div className="slot slot-spell is-empty" data-testid={`${owner}-spell-${slot}`}>{ghosts}</div>;
  const hidden = spell.faceDown;
  // No PvP o servidor envia as cartas ocultas do oponente com cardId 0 (redactForSeat).
  // Só consulte o catálogo para cartas visíveis; db.getCard(0) lança e derruba a Arena (tela preta).
  const card = hidden ? null : db.findCard(spell.cardId) ?? null;
  const selected = focus?.kind === 'spell' && focus.owner === owner && focus.slot === slot;
  return (
    <div className="slot slot-spell" data-testid={`${owner}-spell-${slot}`}>
      <button
        type="button"
        disabled={fusionPreviewPhase !== 'idle'}
        onClick={() => { somDialogo.tocar(); setFocus({ kind: 'spell', owner, slot }); }}
        aria-label={hidden || !card ? 'Carta virada para baixo' : card.name}
        className={`absolute inset-0 grid place-items-center overflow-hidden rounded-md text-[9px] leading-tight ${selected ? 'is-selected' : ''} ${fxClass ?? ''}`}
        style={{ background: 'transparent', border: 0 }}
      >
        {hidden || !card ? <CardView cardId={null} /> : <CardView cardId={spell.cardId} useLocalArt showIcons={false} isFusionResult={spell.isFusionResult} />}
      </button>
      {ghosts}
    </div>
  );
}
