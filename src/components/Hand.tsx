import { db } from '../data';
import type { GameState } from '../types/game';
import { useUiStore } from '../ui/uiStore';
import { CardView } from './CardView';

/** Mão do jogador. Tocar escolhe/remove a carta da jogada (a ordem de escolha é a ordem da fusão). */
export function Hand({ game }: { game: GameState }) {
  const hand = game.players.player.hand;
  const selection = useUiStore((s) => s.selection);
  const freshDraw = useUiStore((s) => s.freshDraw);
  const toggleHand = useUiStore((s) => s.toggleHand);
  const setFocus = useUiStore((s) => s.setFocus);
  const myTurn = game.active === 'player' && !game.winner;
  const firstFresh = hand.length - freshDraw.count;

  return (
    <section className="hand-zone flex justify-center -space-x-3 px-1 pb-1 pt-4 sm:space-x-1" aria-label="Sua mão" data-testid="hand" style={{ ['--hand-count' as string]: Math.max(1, hand.length) }}>
      {hand.map((id, i) => {
        const order = selection.indexOf(i);
        const fresh = freshDraw.count > 0 && i >= firstFresh;
        return (
          <div key={`${freshDraw.id}-${i}-${id}`} className="relative" style={{ ['--i' as string]: fresh ? i - firstFresh : 0 }}>
            {order >= 0 ? <span className="order-badge" aria-hidden>{order + 1}</span> : null}
            <button
              type="button"
              className={`hand-card hand-w block ${order >= 0 ? 'is-selected' : ''} ${myTurn ? '' : 'is-dim'} ${fresh ? (game.turn === 1 ? 'fx-deal' : 'fx-draw') : ''}`}
              aria-pressed={order >= 0}
              aria-label={`${db.getCard(id).name}${order >= 0 ? `, selecionada em ${order + 1}º` : ''}`}
              data-testid={`hand-card-${i}`}
              onClick={() => (myTurn ? toggleHand(i) : setFocus({ kind: 'hand', index: i }))}
            >
              <CardView cardId={id} />
            </button>
          </div>
        );
      })}
    </section>
  );
}
