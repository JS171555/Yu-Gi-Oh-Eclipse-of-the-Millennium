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

/** Arena de duelo: oponente em cima, jogador embaixo, painel de ações ao lado (desktop) ou acima da mão (celular). */
export function Arena() {
  const game = useGameStore((s) => s.game);
  const toast = useUiStore((s) => s.toast);
  const desktop = useMediaQuery('(min-width: 1024px)');
  const showResult = useDelayedResult();
  useEventFx();
  useOpponentTurn();

  if (!game) return null;
  const myTurn = game.active === 'player' && !game.winner;

  const endTurn = (
    <button
      type="button"
      className="btn-gold shrink-0 px-3 py-2 text-xs sm:px-5 sm:text-sm"
      disabled={!myTurn}
      onClick={() => dispatchPlayer({ type: 'endTurn' })}
      data-testid="end-turn"
    >
      ENCERRAR TURNO
    </button>
  );

  return (
    <div className="arena-vars bg-desert flex min-h-dvh justify-center gap-4 overflow-x-hidden p-2 sm:p-4" data-testid="arena">
      <main className="flex w-full max-w-[760px] flex-col gap-2">
        <DuelistBar game={game} owner="opponent" />
        <FieldSide game={game} owner="opponent" />
        <CenterStrip game={game} />
        <FieldSide game={game} owner="player" />
        <DuelistBar game={game} owner="player">
          {endTurn}
        </DuelistBar>
        {desktop ? null : <ActionPanel game={game} compact />}
        <Hand game={game} />
      </main>
      {desktop ? (
        <aside className="sticky top-4 hidden h-fit w-80 shrink-0 flex-col gap-3 lg:flex" aria-label="Painel lateral">
          <ActionPanel game={game} compact={false} />
          <EventLog />
        </aside>
      ) : null}
      {toast ? (
        <div key={toast.id} className="fx-shake fixed left-1/2 top-3 z-50 w-[min(92vw,420px)] -translate-x-1/2 rounded-lg border border-crimson bg-night/95 px-4 py-2 text-center text-sm text-red-200 shadow-xl" role="alert" data-testid="toast">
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
    <section className="panel scroll-thin max-h-72 overflow-y-auto p-3 text-xs" aria-label="Registro do duelo" data-testid="event-log">
      <h3 className="mb-1 font-display text-sm text-gold">Registro</h3>
      <ul className="flex flex-col-reverse gap-1">
        {[...log].reverse().map((m, i) => (
          <li key={`${log.length - i}`} className={i === 0 ? 'text-sand' : 'text-sand/60'}>
            {m}
          </li>
        ))}
      </ul>
    </section>
  );
}
