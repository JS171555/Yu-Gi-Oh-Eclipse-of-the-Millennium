import { somSelecaoCarta } from '../ui/duelSfx';
import { somVoltar } from '../ui/backSound';
import { attackBlockReason, positionBlockReason } from '../engine/queries';
import type { GameState } from '../types/game';
import { dispatchPlayer } from '../ui/actions';
import { Shield, Sword, Swords, X } from '../ui/icons';
import { useUiStore } from '../ui/uiStore';
import { CardDetail } from './CardDetail';
import { FaceDownPreview } from './FaceDownPreview';

/** Ações sobre um monstro do jogador: atacar e mudar de posição (regras consultadas ao motor). */
export function MonsterActions({ game, slot, compact }: { game: GameState; slot: number; compact: boolean }) {
  const attackerSlot = useUiStore((s) => s.attackerSlot);
  const setAttacker = useUiStore((s) => s.setAttacker);
  const m = game.players.player.monsters[slot];
  if (!m) return null;
  const attackReason = attackBlockReason(game, 'player', slot);
  const posReason = positionBlockReason(game, 'player', slot);
  const attacking = attackerSlot === slot;
  const canAttack = attackReason === null;
  const nextPosition = m.position === 'attack' ? 'defense' : 'attack';
  const body = (
    <div className="space-y-2" data-testid="monster-actions">
      <CardDetail cardId={m.cardId} game={game} monster={m} compact={compact} />
      <div className="flex gap-2">
        <button
          type="button"
          className={`${attacking ? 'btn-ghost is-on' : 'btn-gold'} duel-action-button duel-action-button--attack has-duel-action-asset inline-flex min-w-0 flex-1 items-center justify-center py-2 text-sm`}
          disabled={!canAttack && !attacking}
          aria-label={attacking ? 'Cancelar' : 'Atacar'}
          onClick={() => {
            if (attacking) { somVoltar.tocar(); setAttacker(null); } else { somSelecaoCarta.tocar(); setAttacker(slot); }
          }}
        >
          <span className={`duel-action-asset ${attacking ? 'duel-action-asset--cancel' : 'duel-action-asset--attack'}`} aria-hidden="true" />
          {attacking ? <X className="h-5 w-5" aria-hidden="true" /> : <Swords className="h-5 w-5" aria-hidden="true" />}
          <span className="desktop-button-label">{attacking ? 'Cancelar' : 'Atacar'}</span>
        </button>
        <button
          type="button"
          className="btn-ghost duel-action-button duel-action-button--position has-duel-action-asset inline-flex min-w-0 flex-1 items-center justify-center py-2 text-sm"
          disabled={posReason !== null}
          aria-label={nextPosition === 'attack' ? 'Mudar para ataque' : 'Mudar para defesa'}
          title={nextPosition === 'attack' ? 'Mudar para ataque' : 'Mudar para defesa'}
          onClick={() => { somSelecaoCarta.tocar(); dispatchPlayer({ type: 'setPosition', slot, position: nextPosition }); }}
        >
          <span className="duel-action-asset duel-action-asset--position" aria-hidden="true" />
          {nextPosition === 'attack' ? <Sword className="h-5 w-5" aria-hidden="true" /> : <Shield className="h-5 w-5" aria-hidden="true" />}
          <span className="desktop-button-label">{nextPosition === 'attack' ? 'Ataque' : 'Defesa'}</span>
        </button>
      </div>
      {!canAttack && attackReason ? (
        <p className="text-xs text-sand/70">{attackReason}</p>
      ) : null}
      {posReason && !attackReason ? <p className="text-xs text-sand/70">{posReason}</p> : null}
    </div>
  );
  // Monstro próprio virado para baixo: prévia da carta no tamanho das cartas do campo.
  return compact && m.faceDown ? <FaceDownPreview cardId={m.cardId}>{body}</FaceDownPreview> : body;
}
