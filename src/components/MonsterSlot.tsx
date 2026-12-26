import { somDialogo } from '../ui/duelSfx';
import { effectiveStats } from '../engine/fieldEngine';
import { previewBattle } from '../engine/queries';
import { db } from '../data';
import { dispatchPlayer } from '../ui/actions';
import { BADGE_CLASS, battleBadge } from '../ui/battleLabel';
import { useUiStore } from '../ui/uiStore';
import type { GameState } from '../types/game';
import type { PlayerId } from '../types/player';
import { CardView } from './CardView';

interface Props {
  game: GameState;
  owner: PlayerId;
  slot: number;
}

export function MonsterSlot({ game, owner, slot }: Props) {
  const m = game.players[owner].monsters[slot] ?? null;
  const isOwn = owner === 'player';
  const fxClass = useUiStore((s) => s.fx[`${owner}:${slot}`]);
  const ghosts = useUiStore((s) => s.ghosts);
  const attackerSlot = useUiStore((s) => s.attackerSlot);
  const selection = useUiStore((s) => s.selection);
  const invocationInProgress = useUiStore((s) => s.invocationInProgress);
  const fusionPreviewPhase = useUiStore((s) => s.fusionPreviewPhase);
  const fieldTarget = useUiStore((s) => s.fieldTarget);
  const equipActivationTarget = useUiStore((s) => s.equipActivationTarget);
  const focus = useUiStore((s) => s.focus);
  const setFocus = useUiStore((s) => s.setFocus);
  const toggleFieldTarget = useUiStore((s) => s.toggleFieldTarget);
  const setEquipActivationTarget = useUiStore((s) => s.setEquipActivationTarget);
  const showToast = useUiStore((s) => s.showToast);

  const isTarget = !isOwn && m !== null && attackerSlot !== null;
  const badge = isTarget ? battleBadge(previewBattle(game, 'player', attackerSlot, slot)) : null;
  const isChain = isOwn && fieldTarget === slot;
  const focused = (focus?.kind === 'own' && isOwn && focus.slot === slot)
    || (focus?.kind === 'foe' && !isOwn && focus.slot === slot)
    || (isOwn && equipActivationTarget === slot);
  const myGhosts = ghosts.filter((g) => g.zone !== 'spell' && g.player === owner && g.slot === slot);

  const onClick = () => {
    if (!m) return;
    somDialogo.tocar();
    if (isOwn) {
      if (game.active === 'player' && focus?.kind === 'spell' && focus.owner === 'player') {
        const spell = game.players.player.spells[focus.slot];
        if (spell?.faceDown && db.findCard(spell.cardId)?.kind === 'equip') {
          if (db.canEquip(m.cardId, spell.cardId)) setEquipActivationTarget(slot);
          else {
            setEquipActivationTarget(null);
            showToast('Esse equipamento não pode ser usado nesse monstro');
          }
          return;
        }
      }
      if (selection.length > 0 && game.active === 'player') {
        // Escolher o alvo só atualiza a prévia. A ação (e seus efeitos visuais)
        // acontece quando o jogador confirma no painel.
        toggleFieldTarget(slot);
      } else setFocus({ kind: 'own', slot });
      return;
    }
    if (attackerSlot !== null) {
      dispatchPlayer({ type: 'attack', attackerSlot, target: slot });
      return;
    }
    setFocus({ kind: 'foe', slot });
  };

  const hiddenFoe = !isOwn && m?.faceDown;
  const stats = m && !m.faceDown ? effectiveStats(m, game.terrain) : undefined;

  return (
    <div
      className={`slot ${m ? '' : 'is-empty'} ${isTarget ? 'is-target' : ''} ${isChain ? 'is-chain' : ''}`}
      data-testid={`${owner}-monster-${slot}`}
    >
      {m ? (
        <button
          type="button"
          disabled={invocationInProgress || fusionPreviewPhase !== 'idle'}
          onClick={onClick}
          aria-label={hiddenFoe ? 'Monstro oculto do oponente' : `Monstro ${slot + 1}`}
          className={`absolute inset-0 ${m.position === 'defense' ? 'is-defense' : ''} ${focused ? 'is-selected' : ''} ${m.hasAttacked && isOwn ? 'opacity-80' : ''} ${fxClass ?? ''}`}
        >
          <CardView cardId={m.cardId} faceDown={m.faceDown} star={m.faceDown ? undefined : m.star} stats={stats} showIcons={false} isFusionResult={m.isFusionResult} />
          {m.equipLevels !== 0 || m.curseLevels !== 0 ? (
            <span className="absolute -right-1 -top-1 z-10 rounded-full bg-lapis px-1 text-[10px] font-bold text-gold ring-1 ring-gold">
              {m.equipLevels - m.curseLevels > 0 ? '+' : ''}
              {(m.equipLevels - m.curseLevels) * 500}
            </span>
          ) : null}
        </button>
      ) : null}
      {myGhosts.map((g) => (
        <div key={g.id} className="fx-ghost absolute inset-0 z-10" style={{ animationDelay: `${0.3 + (g.delayMs ?? 0) / 1000}s` }}>
          <CardView cardId={g.cardId} showIcons={false} />
        </div>
      ))}
      {badge ? (
        <span className={`absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-bold shadow ${BADGE_CLASS[badge.tone]}`}>
          {badge.text}
        </span>
      ) : null}
    </div>
  );
}
