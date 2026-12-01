import { useEffect } from 'react';
import { X } from '../ui/icons';
import { useUiStore, type Focus } from '../ui/uiStore';
import type { GameState } from '../types/game';
import { CardDetail } from './CardDetail';
import { MonsterActions } from './MonsterActions';
import { PlayBuilder } from './PlayBuilder';

/** Janela não modal: acompanha a última carta focada sem bloquear os cliques no campo. */
export function ActionPanel({ game, embedded = false, mobile = false }: { game: GameState; embedded?: boolean; mobile?: boolean }) {
  const focus = useUiStore((s) => s.focus);
  const selection = useUiStore((s) => s.selection);
  const panelOpen = useUiStore((s) => s.panelOpen);
  const dismissPanel = useUiStore((s) => s.dismissPanel);
  const fxClass = useUiStore((s) => s.fx['panel']);

  const hand = game.players.player.hand;
  const selectionActive = selection.some((i) => i < hand.length);
  const open = panelOpen && (selectionActive || focus !== null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismissPanel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, dismissPanel]);

  if (!open) {
    return mobile ? (
      <div className="card-panel-slot mobile-panel-slot">
        <div className="mobile-info-empty" aria-live="polite">
          <span className="font-display text-xs font-bold uppercase tracking-[0.12em] text-gold">Detalhes da carta</span>
          <span className="mt-1 text-xs text-sand/70">Toque em uma carta para consultar as informações.</span>
        </div>
      </div>
    ) : null;
  }

  let title = 'Detalhes da carta';
  let body: React.ReactNode = null;

  if (selectionActive) {
    title = 'Detalhes e jogada';
    const lastSelected = selection[selection.length - 1];
    const detailFocus = focus ?? { kind: 'hand' as const, index: lastSelected as number };
    body = (
      <div className="card-modal-selection">
        <CardInformation focus={detailFocus} game={game} />
        <div className="card-modal-actions">
          <PlayBuilder game={game} />
        </div>
      </div>
    );
  } else if (focus?.kind === 'own' && game.players.player.monsters[focus.slot]) {
    title = 'Carta no seu campo';
    body = <MonsterActions game={game} slot={focus.slot} compact />;
  } else {
    body = <CardInformation focus={focus} game={game} />;
    if (focus?.kind === 'foe') title = 'Carta do oponente';
    else if (focus?.kind === 'spell') title = 'Carta de magia ou equipamento';
  }

  const panel = (
      <section
        className={`card-modal panel ${embedded ? 'card-modal-embedded' : ''} ${mobile ? 'card-modal-mobile' : ''} ${fxClass ?? ''}`}
        role="dialog"
        aria-labelledby="card-modal-title"
        aria-live="polite"
        data-testid="action-panel"
      >
        <header className="card-modal-header">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dim">Forbidden Memories · Duelo</p>
            <h2 id="card-modal-title" className="mt-1 truncate font-display text-lg font-bold text-gold sm:text-xl">{title}</h2>
          </div>
          <button
            type="button"
            aria-label="Fechar detalhes"
            className="btn-ghost grid h-10 w-10 shrink-0 place-items-center rounded-full"
            onClick={dismissPanel}
            data-testid="close-action-modal"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="card-modal-content">{body}</div>
      </section>
  );
  return embedded ? <div className={`card-panel-slot ${mobile ? 'mobile-panel-slot' : ''}`}>{panel}</div> : (
    <div className="card-modal-backdrop" data-testid="action-modal-backdrop">{panel}</div>
  );
}

function CardInformation({ focus, game }: { focus: Focus | null; game: GameState }) {
  if (!focus) return null;
  if (focus.kind === 'hand') {
    const cardId = game.players.player.hand[focus.index];
    return cardId === undefined ? null : <CardDetail cardId={cardId} game={game} compact />;
  }
  if (focus.kind === 'own') {
    const monster = game.players.player.monsters[focus.slot];
    return monster ? <CardDetail cardId={monster.cardId} game={game} monster={monster} compact /> : null;
  }
  if (focus.kind === 'foe') {
    const monster = game.players.opponent.monsters[focus.slot];
    if (!monster) return null;
    return monster.faceDown ? (
      <p className="text-xs leading-tight text-sand/80">Monstro virado para baixo. Você só vai descobrir o que é ao atacá-lo.</p>
    ) : <CardDetail cardId={monster.cardId} game={game} monster={monster} compact />;
  }
  const spell = game.players[focus.owner].spells[focus.slot];
  if (!spell) return null;
  return spell.faceDown && focus.owner === 'opponent'
    ? <p className="text-xs leading-tight text-sand/80">Carta oculta do oponente.</p>
    : <CardDetail cardId={spell.cardId} game={game} compact />;
}
