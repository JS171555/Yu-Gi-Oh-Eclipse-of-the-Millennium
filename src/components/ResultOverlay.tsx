import type { GameState } from '../types/game';
import { RotateCcw, Skull, Trophy } from '../ui/icons';
import { WIN_REASON_PT } from '../ui/labels';

/** Tela de resultado: vitória ou derrota e botão JOGAR NOVAMENTE (reinicia tudo). */
export function ResultOverlay({ game, onRestart }: { game: GameState; onRestart: () => void }) {
  if (!game.winner || !game.winReason) return null;
  const won = game.winner === 'player';
  const reason = WIN_REASON_PT[game.winReason][won ? 'win' : 'lose'];
  return (
    <div
      className="overlay-in fixed inset-0 z-[70] grid place-items-center bg-black/80 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={won ? 'Vitória' : 'Derrota'}
      data-testid="result-overlay"
    >
      <div className={`result-pop panel flex max-w-md flex-col items-center gap-4 px-8 py-10 text-center ${won ? '' : 'saturate-50'}`}>
        {won ? <Trophy className="h-14 w-14 text-gold" aria-hidden /> : <Skull className="h-14 w-14 text-crimson" aria-hidden />}
        <h2 className={`font-display text-5xl font-black ${won ? 'victory-text' : 'defeat-text'}`} data-testid="result-title">
          {won ? 'VITÓRIA' : 'DERROTA'}
        </h2>
        <p className="text-sand/85">{reason}</p>
        <p className="text-xs text-sand/60">
          Turno {game.turn} · Você {game.players.player.lp} LP · {game.players.opponent.name} {game.players.opponent.lp} LP
        </p>
        <button type="button" onClick={onRestart} className="btn-gold mt-2 flex items-center gap-2 px-6 py-3" data-testid="play-again">
          <RotateCcw className="h-5 w-5" aria-hidden /> JOGAR NOVAMENTE
        </button>
      </div>
    </div>
  );
}
