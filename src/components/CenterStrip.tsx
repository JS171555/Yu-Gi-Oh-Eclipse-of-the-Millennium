import type { GameState } from '../types/game';
import { PHASE_PT, TERRAIN_PT } from '../ui/labels';
import { useUiStore } from '../ui/uiStore';

/** Centro do duelo: terreno, fase/turno, mensagens de eventos e banner de turno. */
export function CenterStrip({ game, bannerAnchor = 'board' }: { game: GameState; bannerAnchor?: 'board' | 'board-player-bar' | 'mobile-field' }) {
  const log = useUiStore((s) => s.log);
  const banner = useUiStore((s) => s.banner);
  const attackerSlot = useUiStore((s) => s.attackerSlot);
  const setAttacker = useUiStore((s) => s.setAttacker);
  const last = log[log.length - 1];
  const isTurnBanner = banner?.text === 'Seu turno' || banner?.text.startsWith('Turno de ') === true;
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
            <button type="button" aria-label="Cancelar ataque" className="rounded border border-gold/40 px-1.5 py-0.5 text-[10px] text-gold" onClick={() => setAttacker(null)}>
              ×
            </button>
          </span>
        ) : last ?? PHASE_PT[game.phase]}
      </span>
      <span className="shrink-0 rounded bg-black/40 px-1.5 py-0.5 text-[11px] text-sand/80" data-testid="terrain-info" aria-label={`Terreno: ${game.terrain ? TERRAIN_PT[game.terrain] : 'sem terreno'}`}>
        <span className="hidden sm:inline">Terreno: </span>{game.terrain ? TERRAIN_PT[game.terrain] : 'Sem terreno'}
      </span>
      {banner && !isTurnBanner ? (
        <div key={`banner-${banner.id}`} className="banner pointer-events-none absolute inset-x-0 -top-12 z-40 mx-auto w-max rounded-lg border border-gold bg-night/95 px-6 py-2 font-display text-lg font-bold text-gold shadow-lg" role="status">
          {banner.text}
        </div>
      ) : null}
    </div>
    {banner && isTurnBanner ? (
      <div className={`turn-banner-anchor turn-banner-anchor--${bannerAnchor}`}>
        <div key={`banner-${banner.id}`} className="banner pointer-events-none mx-auto w-max rounded-lg border border-gold bg-night/95 px-6 py-2 text-center font-display text-lg font-bold text-gold shadow-lg" role="status">
          {banner.text}
        </div>
      </div>
    ) : null}
    </>
  );
}
