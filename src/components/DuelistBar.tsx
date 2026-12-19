import { attackTargets } from '../engine/queries';
import { IONA_DUELIST_ID, ROYAL_GUARD_DUELIST_ID } from '../data';
import type { GameState } from '../types/game';
import type { PlayerId } from '../types/player';
import { dispatchPlayer } from '../ui/actions';
import { Layers, Swords } from '../ui/icons';
import { useUiStore } from '../ui/uiStore';
import { PHASE_PT } from '../ui/labels';

interface Props {
  game: GameState;
  owner: PlayerId;
  children?: React.ReactNode;
  directAttackBelow?: boolean;
}

/** Retrato, nome, LP, deck e indicador de turno de um duelista (topo = oponente, base = jogador). */
export function DuelistBar({ game, owner, children, directAttackBelow = false }: Props) {
  const p = game.players[owner];
  const portraitSrc = owner === 'player'
    ? '/assets/portraits/yugi-muto-centered.webp'
    : game.opponentId === IONA_DUELIST_ID
      ? '/assets/portraits/iona-demon-centered.webp'
      : game.opponentId === ROYAL_GUARD_DUELIST_ID
        ? '/assets/portraits/royal-guard-centered.webp'
        : '/assets/portraits/simon-muran-centered.webp';
  const active = game.active === owner && !game.winner;
  const allFloaters = useUiStore((s) => s.floaters);
  const floaters = allFloaters.filter((f) => f.player === owner);
  const lpFx = useUiStore((s) => s.fx[`lp:${owner}`]);
  const attackerSlot = useUiStore((s) => s.attackerSlot);
  const pct = Math.max(0, Math.min(100, (p.lp / 8000) * 100));
  const direct = owner === 'opponent' && attackerSlot !== null && attackTargets(game, 'player')[0] === 'direct';
  const directAttackButton = direct ? (
    <button
      type="button"
      className={`btn-gold direct-attack-button animate-pulse px-2 py-2 text-xs sm:px-3 sm:text-sm ${directAttackBelow ? 'direct-attack-below' : ''}`}
      onClick={() => dispatchPlayer({ type: 'attack', attackerSlot: attackerSlot as number, target: 'direct' })}
      aria-label="Ataque direto"
    >
      <Swords className="direct-attack-icon" size={18} aria-hidden="true" />
      <span className="direct-attack-asset" aria-hidden="true" />
      <span className="direct-attack-label">ATAQUE DIRETO</span>
    </button>
  ) : null;

  return (
    <>
    <header className={`duelist-bar panel flex items-center gap-2 px-2 py-1.5 sm:gap-3 sm:px-3 ${active ? 'ring-1 ring-gold' : ''}`} data-testid={`${owner}-bar`}>
      <div
        className={`duelist-avatar grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-gold bg-lapis font-display text-sm font-bold text-gold sm:h-12 sm:w-12 sm:text-base ${active ? 'shadow-[0_0_14px_rgba(217,178,90,0.8)]' : ''}`}
        aria-hidden
      >
        <img
          className="h-full w-full object-cover"
          src={portraitSrc}
          alt=""
          draggable={false}
        />
      </div>
      <div className="relative min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate font-display text-sm font-bold text-sand sm:text-base">{p.name}</span>
          <span className={`font-display text-sm font-bold tabular-nums sm:text-lg ${lpFx ?? ''}`} data-testid={`${owner}-lp`}>
            {p.lp} <span className="text-[10px] text-gold-dim sm:text-xs">LP</span>
          </span>
        </div>
        <div className="lp-track mt-0.5" role="progressbar" aria-valuenow={p.lp} aria-valuemin={0} aria-valuemax={8000} aria-label={`Pontos de vida de ${p.name}`}>
          <div className={`lp-fill ${p.lp < 2500 ? 'low' : ''}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-sand/80">
          <span className="inline-flex items-center gap-1" title="Cartas restantes no deck" data-testid={`${owner}-deck`}>
            <Layers className="h-3 w-3" aria-hidden /> {p.deck.length}
          </span>
          {owner === 'opponent' ? <span data-testid="opponent-hand-count">Mão: {p.hand.length}</span> : null}
          <span className={active ? 'font-bold text-gold' : 'text-sand/50'}>
            {active ? (owner === 'opponent' ? 'Jogando' : PHASE_PT[game.phase]) : 'Aguardando'}
          </span>
          {owner === 'opponent' && active ? (
            <span className="inline-flex gap-0.5" aria-label="O oponente está jogando">
              <i className="thinking-dot h-1 w-1 rounded-full bg-gold" />
              <i className="thinking-dot h-1 w-1 rounded-full bg-gold" />
              <i className="thinking-dot h-1 w-1 rounded-full bg-gold" />
            </span>
          ) : null}
        </div>
        {floaters.map((f) => (
          <span key={f.id} className={`floater ${f.kind} right-2 top-0`}>
            {f.text}
          </span>
        ))}
      </div>
      {!directAttackBelow ? directAttackButton : null}
      {children}
    </header>
    {directAttackBelow ? directAttackButton : null}
    </>
  );
}
