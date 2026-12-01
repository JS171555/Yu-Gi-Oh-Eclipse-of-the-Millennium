import { useGameStore } from '../store/gameStore';
import { dispatchPlayer, startNewDuel } from '../ui/actions';
import { useDelayedResult, useEventFx, useMediaQuery, useOpponentTurn } from '../ui/hooks';
import { useUiStore } from '../ui/uiStore';
import { ActionPanel } from './ActionPanel';
import { CenterStrip } from './CenterStrip';
import { DuelistBar } from './DuelistBar';
import { FieldSide } from './FieldSide';
import { Hand } from './Hand';
import { ResultOverlay } from './ResultOverlay';

/** Campo em primeiro plano, com informações e controles distribuídos por breakpoint. */
export function Arena() {
  const game = useGameStore((s) => s.game);
  const toast = useUiStore((s) => s.toast);
  const tabletLayout = useMediaQuery('(min-width: 768px)');
  const showResult = useDelayedResult();
  useEventFx();
  useOpponentTurn();

  if (!game) return null;
  const myTurn = game.active === 'player' && !game.winner;

  const endTurn = (
    <button
      type="button"
      className="btn-gold shrink-0 px-2 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs"
      disabled={!myTurn}
      onClick={() => dispatchPlayer({ type: 'endTurn' })}
      data-testid="end-turn"
    >
      ENCERRAR TURNO
    </button>
  );

  return (
    <div className={`game-arena arena-vars bg-desert flex justify-center gap-2 p-2 sm:gap-3 sm:p-3 lg:gap-4 lg:p-3 ${tabletLayout ? 'arena-wide' : 'arena-mobile'}`} data-testid="arena">
      {tabletLayout ? (
        <div className="arena-wide-layout" data-testid="wide-game-layout">
          <main
            className="arena-board duel-board-surface"
            aria-label="Campo de batalha e cartas"
            data-terrain={game.terrain ?? 'none'}
          >
            <FieldSide game={game} owner="opponent" />
            <div className="field-divider" aria-hidden="true" />
            <FieldSide game={game} owner="player" />
            <Hand game={game} />
            <DuelistBar game={game} owner="player">
              {endTurn}
            </DuelistBar>
          </main>
          <aside className="arena-sidebar" aria-label="Informações e controles do duelo">
            <DuelistBar game={game} owner="opponent" />
            <CenterStrip game={game} />
            <section className="arena-card-info" aria-label="Detalhes da carta selecionada">
              <ActionPanel game={game} embedded />
            </section>
            <details className="arena-log-region panel">
              <summary>Histórico do duelo</summary>
              <EventLog />
            </details>
          </aside>
        </div>
      ) : (
        <div className="mobile-game-layout" data-testid="mobile-game-layout">
          <DuelistBar game={game} owner="opponent" />
          <ActionPanel game={game} embedded mobile />
          <main
            className="mobile-field-stack duel-board-surface"
            aria-label="Campo de batalha"
            data-terrain={game.terrain ?? 'none'}
          >
            <FieldSide game={game} owner="opponent" />
            <CenterStrip game={game} />
            <FieldSide game={game} owner="player" />
          </main>
          <Hand game={game} />
          <DuelistBar game={game} owner="player">
            {endTurn}
          </DuelistBar>
        </div>
      )}
      {toast ? (
        <div key={toast.id} className="fx-shake fixed left-1/2 top-3 z-[80] w-[min(92vw,420px)] -translate-x-1/2 rounded-lg border border-crimson bg-night/95 px-4 py-2 text-center text-sm text-red-200 shadow-xl" role="alert" data-testid="toast">
          {toast.text}
        </div>
      ) : null}
      {showResult ? <ResultOverlay game={game} onRestart={startNewDuel} /> : null}
    </div>
  );
}

function EventLog() {
  const log = useUiStore((s) => s.log);
  return (
    <section className="scroll-thin text-xs" aria-label="Registro do duelo" data-testid="event-log">
      <ul className="flex flex-col-reverse gap-1.5">
        {[...log].reverse().map((m, i) => (
          <li key={`${log.length - i}`} className={i === 0 ? 'text-sand' : 'text-sand/60'}>
            {m}
          </li>
        ))}
      </ul>
    </section>
  );
}
