import { attackBlockReason, positionBlockReason } from '../engine/queries';
import type { GameState } from '../types/game';
import { dispatchPlayer } from '../ui/actions';
import { useUiStore } from '../ui/uiStore';
import { CardDetail } from './CardDetail';

/** Ações sobre um monstro do jogador: atacar e mudar de posição (regras consultadas ao motor). */
export function MonsterActions({ game, slot, compact }: { game: GameState; slot: number; compact: boolean }) {
  const attackerSlot = useUiStore((s) => s.attackerSlot);
  const setAttacker = useUiStore((s) => s.setAttacker);
  const dismissPanel = useUiStore((s) => s.dismissPanel);
  const m = game.players.player.monsters[slot];
  if (!m) return null;
  const attackReason = attackBlockReason(game, 'player', slot);
  const posReason = positionBlockReason(game, 'player', slot);
  const attacking = attackerSlot === slot;
  const canAttack = attackReason === null;
  return (
    <div className="space-y-2" data-testid="monster-actions">
      <CardDetail cardId={m.cardId} game={game} monster={m} compact={compact} />
      <div className="flex gap-2">
        <button
          type="button"
          className={attacking ? 'btn-ghost is-on flex-1 py-2 text-sm' : 'btn-gold flex-1 py-2 text-sm'}
          disabled={!canAttack && !attacking}
          onClick={() => {
            if (attacking) setAttacker(null);
            else {
              setAttacker(slot);
              dismissPanel();
            }
          }}
        >
          {attacking ? 'Cancelar ataque' : 'Atacar'}
        </button>
        <button
          type="button"
          className="btn-ghost px-3 py-2 text-sm"
          disabled={posReason !== null || (!m.faceDown && m.position === 'attack')}
          onClick={() => dispatchPlayer({ type: 'setPosition', slot, position: 'attack' })}
        >
          Ataque
        </button>
        <button
          type="button"
          className="btn-ghost px-3 py-2 text-sm"
          disabled={posReason !== null || (!m.faceDown && m.position === 'defense')}
          onClick={() => dispatchPlayer({ type: 'setPosition', slot, position: 'defense' })}
        >
          Defesa
        </button>
      </div>
      {attacking ? (
        <p className="text-xs text-gold" role="status">
          Escolha o alvo: um monstro destacado do oponente{game.players.opponent.monsters.every((x) => x === null) ? ' ou o botão ATAQUE DIRETO' : ''}.
        </p>
      ) : !canAttack && attackReason ? (
        <p className="text-xs text-sand/70">{attackReason}</p>
      ) : null}
      {posReason && !attackReason ? <p className="text-xs text-sand/70">{posReason}</p> : null}
    </div>
  );
}
