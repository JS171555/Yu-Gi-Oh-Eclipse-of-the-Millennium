import { useEffect, useRef } from 'react';
import { X } from '../ui/icons';
import { useUiStore } from '../ui/uiStore';
import type { GameState } from '../types/game';
import { CardDetail } from './CardDetail';
import { MonsterActions } from './MonsterActions';
import { PlayBuilder } from './PlayBuilder';
import { CardView } from './CardView';

const HINT =
  'Toque numa carta da mão para escolher a jogada do turno. Selecione várias, na ordem, para fundir. Toque num monstro seu para atacar ou mudar de posição.';

/** Modal de detalhes e ações da carta selecionada, do campo próprio ou do oponente. */
export function ActionPanel({ game }: { game: GameState }) {
  const focus = useUiStore((s) => s.focus);
  const selection = useUiStore((s) => s.selection);
  const panelOpen = useUiStore((s) => s.panelOpen);
  const dismissPanel = useUiStore((s) => s.dismissPanel);
  const fxClass = useUiStore((s) => s.fx['panel']);
  const dialogRef = useRef<HTMLElement>(null);

  const hand = game.players.player.hand;
  const selectionActive = selection.some((i) => i < hand.length);
  const open = panelOpen && (selectionActive || focus !== null);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const firstFocusable = dialogRef.current?.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    firstFocusable?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dismissPanel();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const items = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')];
      if (items.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [open, dismissPanel]);

  if (!open) return null;

  let title = 'Detalhes da carta';
  let body: React.ReactNode = <p className="text-sm leading-relaxed text-sand/75">{HINT}</p>;

  if (selectionActive) {
    title = 'Detalhes e jogada';
    const focusedIndex = focus?.kind === 'hand' ? focus.index : selection[selection.length - 1];
    const focusedHand = focusedIndex !== undefined ? hand[focusedIndex] : undefined;
    body = (
      <div className="space-y-4">
        {focusedHand !== undefined ? <CardDetail cardId={focusedHand} game={game} compact={false} /> : null}
        <div className="border-t border-gold/20 pt-3">
          <PlayBuilder game={game} />
        </div>
      </div>
    );
  } else if (focus?.kind === 'own' && game.players.player.monsters[focus.slot]) {
    title = 'Carta no seu campo';
    body = <MonsterActions game={game} slot={focus.slot} compact={false} />;
  } else if (focus?.kind === 'foe') {
    const m = game.players.opponent.monsters[focus.slot];
    title = 'Carta do oponente';
    body = m ? (
      m.faceDown ? (
        <div className="flex items-center gap-4">
          <div className="w-20 shrink-0 sm:w-28">
            <CardView cardId={null} />
          </div>
          <p className="text-sm leading-relaxed">Monstro virado para baixo. Você só vai descobrir o que é ao atacá-lo.</p>
        </div>
      ) : (
        <CardDetail cardId={m.cardId} game={game} monster={m} compact={false} />
      )
    ) : null;
  } else if (focus?.kind === 'spell') {
    const s = game.players[focus.owner].spells[focus.slot];
    title = 'Carta de magia ou equipamento';
    body =
      s && !(s.faceDown && focus.owner === 'opponent') ? (
        <CardDetail cardId={s.cardId} game={game} compact={false} />
      ) : (
        <p className="text-sm leading-relaxed">Carta oculta do oponente.</p>
      );
  } else if (focus?.kind === 'hand' && hand[focus.index] !== undefined) {
    title = 'Detalhes da carta';
    body = <CardDetail cardId={hand[focus.index] as number} game={game} compact={false} />;
  }

  return (
    <div
      className="card-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) dismissPanel();
      }}
      data-testid="action-modal-backdrop"
    >
      <section
        ref={dialogRef}
        className={`card-modal panel ${fxClass ?? ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-modal-title"
        tabIndex={-1}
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
    </div>
  );
}
