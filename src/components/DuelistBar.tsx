import { attackTargets } from '../engine/queries';
import type { GameState } from '../types/game';
import type { PlayerId } from '../types/player';
import { dispatchPlayer } from '../ui/actions';
import { Layers } from '../ui/icons';
import { useUiStore } from '../ui/uiStore';
import { PHASE_PT } from '../ui/labels';

interface Props {
  game: GameState;
  owner: PlayerId;
  children?: React.ReactNode;
}

/** Faixa compacta com nome, LP e apenas os indicadores úteis ao duelo. */
export function DuelistBar({ game, owner, children }: Props) {
  const p = game.players[owner];
  const active = game.active === owner && !game.winner;
  const allFloaters = useUiStore((s) => s.floaters);
  const floaters = allFloaters.filter((f) => f.player === owner);
  const lpFx = useUiStore((s) => s.fx[`lp:${owner}`]);
  const attackerSlot = useUiStore((s) => s.attackerSlot);
  const pct = Math.max(0, Math.min(100, (p.lp / 8000) * 100));
  const direct = owner === 'opponent' && attackerSlot !== null && attackTargets(game, 'player')[0] === 'direct';

  return (
    <header className={`duelist-bar panel ${active ? 'is-active' : ''}`} data-testid={`${owner}-bar`}>
      <div className="duelist-summary">
        <div className="duelist-heading">
          <span className="duelist-name" title={p.name}>{p.name}</span>
          <span className={`duelist-lp ${lpFx ?? ''}`} data-testid={`${owner}-lp`}>
            {p.lp} <span>LP</span>
          </span>
        </div>
        <div className="lp-track" role="progressbar" aria-valuenow={p.lp} aria-valuemin={0} aria-valuemax={8000} aria-label={`Pontos de vida de ${p.name}`}>
          <div className={`lp-fill ${p.lp < 2500 ? 'low' : ''}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="duelist-indicators">
          <span className="duelist-deck" title="Cartas restantes no deck" aria-label={`${p.deck.length} cartas restantes no deck`} data-testid={`${owner}-deck`}>
            <Layers aria-hidden="true" /> {p.deck.length}
          </span>
          {owner === 'opponent' ? <span data-testid="opponent-hand-count">Mão {p.hand.length}</span> : null}
          <span className={`duelist-status ${active ? 'is-current' : ''}`}>
            {active ? (owner === 'opponent' ? 'Jogando' : PHASE_PT[game.phase]) : 'Aguardando'}
          </span>
          {owner === 'opponent' && active ? (
            <span className="duelist-thinking" aria-label="O oponente está jogando">
              <i className="thinking-dot" />
              <i className="thinking-dot" />
              <i className="thinking-dot" />
            </span>
          ) : null}
        </div>
        {floaters.map((f) => (
          <span key={f.id} className={`floater ${f.kind} right-2 top-0`}>
            {f.text}
          </span>
        ))}
      </div>
      {direct ? (
        <button
          type="button"
          className="btn-gold duelist-action"
          onClick={() => dispatchPlayer({ type: 'attack', attackerSlot: attackerSlot as number, target: 'direct' })}
        >
          ATAQUE DIRETO
        </button>
      ) : null}
      {children}
    </header>
  );
}
