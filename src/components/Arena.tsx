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

/** Em tablets/desktop, separa campo e cartas do painel de informações do duelo. */
export function Arena() {
  const game = useGameStore((s) => s.game);
  const toast = useUiStore((s) => s.toast);
  const tabletLayout = useMediaQuery('(min-width: 768px)');
  const desktopLayout = useMediaQuery('(min-width: 1280px)');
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
        desktopLayout ? (
          <div className="arena-wide-layout arena-desktop-layout" data-testid="wide-game-layout">
            <aside className="arena-card-info" aria-label="Detalhes da carta selecionada">
              <ActionPanel game={game} embedded />
            </aside>
            <main
              className="arena-board duel-board-surface"
              aria-label="Campo de batalha e cartas"
              data-terrain={game.terrain ?? 'none'}
            >
              <FieldSide game={game} owner="opponent" />
              <div className="field-divider" aria-hidden="true" />
              <FieldSide game={game} owner="player" />
              <Hand game={game} />
            </main>
            <aside className="arena-sidebar" aria-label="Informações e controles do duelo">
              <section className="arena-health-stack" aria-label="Pontos de vida dos duelistas">
                <DuelistBar game={game} owner="opponent" />
                <DuelistBar game={game} owner="player" />
              </section>
              <section className="arena-controls panel" aria-label="Controles da partida">
                <h2 className="mb-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-gold">Controles do turno</h2>
                {endTurn}
              </section>
              <CenterStrip game={game} />
              <div className="arena-log-region panel min-h-0 flex-1 overflow-y-auto p-3">
                <EventLog />
              </div>
            </aside>
          </div>
        ) : (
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
            </main>
            <aside className="arena-sidebar" aria-label="Informações e controles do duelo">
              <section className="arena-health-stack" aria-label="Pontos de vida dos duelistas">
                <DuelistBar game={game} owner="opponent" />
                <DuelistBar game={game} owner="player" />
              </section>
              <section className="arena-controls panel" aria-label="Controles da partida">
                <h2 className="mb-2 font-display text-xs font-bold uppercase tracking-[0.12em] text-gold">Controles do turno</h2>
                {endTurn}
              </section>
              <CenterStrip game={game} />
              <ActionPanel game={game} embedded />
              <div className="arena-log-region panel min-h-0 flex-1 overflow-y-auto p-3">
                <EventLog />
              </div>
            </aside>
          </div>
        )
      ) : (
        <div className="mobile-game-layout" data-testid="mobile-game-layout">
          <DuelistBar game={game} owner="opponent" />
          <main
            className="mobile-field-stack duel-board-surface"
            aria-label="Campo de batalha"
            data-terrain={game.terrain ?? 'none'}
          >
            <FieldSide game={game} owner="opponent" />
            <CenterStrip game={game} />
            <FieldSide game={game} owner="player" />
          </main>
          <section className="mobile-info-area" aria-label="Informações da carta selecionada">
            <ActionPanel game={game} embedded mobile />
          </section>
          <footer className="mobile-bottom-dock" aria-label="Sua mão e controles">
            <DuelistBar game={game} owner="player">
              {endTurn}
            </DuelistBar>
            <Hand game={game} />
          </footer>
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
      <h3 className="mb-2 font-display text-sm text-gold">Registro do duelo</h3>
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
