import { X } from '../ui/icons';
import { useUiStore } from '../ui/uiStore';
import type { GameState } from '../types/game';
import { CardDetail } from './CardDetail';
import { MonsterActions } from './MonsterActions';
import { PlayBuilder } from './PlayBuilder';
import { CardView } from './CardView';

const HINT =
  'Toque numa carta da mão para escolher a jogada do turno. Selecione várias, na ordem, para fundir. Toque num monstro seu para atacar ou mudar de posição.';

/** Painel de detalhes e ações: lateral no desktop, faixa compacta acima da mão no celular. */
export function ActionPanel({ game, compact }: { game: GameState; compact: boolean }) {
  const focus = useUiStore((s) => s.focus);
  const selection = useUiStore((s) => s.selection);
  const closePanel = useUiStore((s) => s.closePanel);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const fxClass = useUiStore((s) => s.fx['panel']);

  const hand = game.players.player.hand;
  const selectionActive = selection.some((i) => i < hand.length);

  let body: React.ReactNode = <p className="text-xs text-sand/70">{HINT}</p>;
  let open = !compact;

  if (selectionActive) {
    open = true;
    const focusedHand = focus?.kind === 'hand' ? hand[focus.index] : undefined;
    body = (
      <div className="space-y-2">
        {focusedHand !== undefined ? <CardDetail cardId={focusedHand} game={game} compact={compact} /> : null}
        <PlayBuilder game={game} />
      </div>
    );
  } else if (focus?.kind === 'own' && game.players.player.monsters[focus.slot]) {
    open = true;
    body = <MonsterActions game={game} slot={focus.slot} compact={compact} />;
  } else if (focus?.kind === 'foe') {
    const m = game.players.opponent.monsters[focus.slot];
    open = true;
    body = m ? (
      m.faceDown ? (
        <div className="flex items-center gap-3">
          <div className="w-16 shrink-0">
            <CardView cardId={null} />
          </div>
          <p className="text-sm">Monstro virado para baixo. Você só vai descobrir o que é ao atacá-lo.</p>
        </div>
      ) : (
        <CardDetail cardId={m.cardId} game={game} monster={m} compact={compact} />
      )
    ) : null;
  } else if (focus?.kind === 'spell') {
    const s = game.players[focus.owner].spells[focus.slot];
    open = true;
    body =
      s && !(s.faceDown && focus.owner === 'opponent') ? (
        <CardDetail cardId={s.cardId} game={game} compact={compact} />
      ) : (
        <p className="text-sm">Carta oculta do oponente.</p>
      );
  } else if (focus?.kind === 'hand' && hand[focus.index] !== undefined) {
    open = true;
    body = <CardDetail cardId={hand[focus.index] as number} game={game} compact={compact} />;
  }

  if (!open) return null;
  return (
    <aside className={`panel relative p-3 ${fxClass ?? ''}`} aria-label="Detalhes e ações" data-testid="action-panel">
      <button
        type="button"
        aria-label="Fechar painel"
        className="absolute right-1.5 top-1.5 rounded p-1 text-sand/70 hover:text-gold"
        onClick={() => {
          clearSelection();
          closePanel();
        }}
      >
        <X className="h-4 w-4" />
      </button>
      <div className="pr-5">{body}</div>
    </aside>
  );
}
