import { somSelecaoCarta } from '../ui/duelSfx';
import type { GameState } from '../types/game';
import { PHASE_PT, TERRAIN_PT } from '../ui/labels';
import { X } from '../ui/icons';
import { useUiStore } from '../ui/uiStore';

/** Centro do duelo: terreno, fase/turno e mensagens de eventos. */
export function CenterStrip({ game }: { game: GameState }) {
  const log = useUiStore((s) => s.log);
  const attackerSlot = useUiStore((s) => s.attackerSlot);
  const setAttacker = useUiStore((s) => s.setAttacker);
  const last = log[log.length - 1];
  return (
    <>
    <div className="center-strip panel relative flex min-h-9 items-center justify-between gap-2 px-2 py-1 text-xs sm:text-sm" data-testid="center-strip">
      <span className="shrink-0 font-display text-gold" data-testid="turn-info">
        Turno {game.turn} · {game.active === 'player' ? 'Você' : game.players.opponent.name.split(' ')[0]}
      </span>
      <span className="min-w-0 flex-1 truncate text-center text-sand" aria-live="polite" data-testid="last-message" key={`msg-${log.length}`}>
        {attackerSlot !== null ? (
          <span className="inline-flex items-center gap-2">
            <span>Selecione um alvo</span>
            <button type="button" aria-label="Cancelar ataque" className="cancel-attack-button" onClick={() => { somSelecaoCarta.tocar(); setAttacker(null); }}>
              <X size={11} aria-hidden="true" />
              <span>Cancelar</span>
            </button>
          </span>
        ) : last ?? PHASE_PT[game.phase]}
      </span>
      <span className="shrink-0 rounded bg-black/40 px-1.5 py-0.5 text-[11px] text-sand/80" data-testid="terrain-info" aria-label={`Terreno: ${game.terrain ? TERRAIN_PT[game.terrain] : 'sem terreno'}`}>
        <span className="hidden sm:inline">Terreno: </span>{game.terrain ? TERRAIN_PT[game.terrain] : 'Sem terreno'}
      </span>
    </div>
    </>
  );
}
