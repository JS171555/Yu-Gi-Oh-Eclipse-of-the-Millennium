import { useEffect } from 'react';
import { db } from '../data';
import { tryAction } from '../engine/gameEngine';
import type { GameAction } from '../types/game';

/** Prévia local nunca pode derrubar a Arena (no PvP o estado redigido tem cartas ocultas com id 0). */
function safeTryAction(game: GameState, action: GameAction): ReturnType<typeof tryAction> {
  try { return tryAction(game, action); } catch (cause) { return { ok: false, error: cause instanceof Error ? cause.message : 'Jogada indisponível' }; }
}
import { dispatchPlayer } from '../ui/actions';
import { LayerArrowUpIcon } from '../ui/LayerArrowIcons';
import { Sparkles, X } from '../ui/icons';
import { useUiStore, type Focus } from '../ui/uiStore';
import type { GameState } from '../types/game';
import { CardDetail } from './CardDetail';
import { FaceDownPreview } from './FaceDownPreview';
import { MonsterActions } from './MonsterActions';
import { PlayBuilder } from './PlayBuilder';

/** Painel compacto, sem modal sobre o campo nem área vazia quando não há seleção. */
export function ActionPanel({ game, embedded = false, mobile = false }: { game: GameState; embedded?: boolean; mobile?: boolean }) {
  const focus = useUiStore((s) => s.focus);
  const selection = useUiStore((s) => s.selection);
  const panelOpen = useUiStore((s) => s.panelOpen);
  const fusionPreviewPhase = useUiStore((s) => s.fusionPreviewPhase);
  const dismissPanel = useUiStore((s) => s.dismissPanel);
  const fxClass = useUiStore((s) => s.fx['panel']);

  const hand = game.players.player.hand;
  const focusedSpell = focus?.kind === 'spell' ? game.players[focus.owner].spells[focus.slot] : null;
  const canActivateSetSpell = focus?.kind === 'spell'
    && focus.owner === 'player'
    && focusedSpell !== null
    && focusedSpell !== undefined
    && focusedSpell.faceDown
    && ['magic', 'equip'].includes(db.findCard(focusedSpell.cardId)?.kind ?? '');
  const isSetEquip = canActivateSetSpell && focusedSpell !== null && focusedSpell !== undefined
    && db.findCard(focusedSpell.cardId)?.kind === 'equip';
  const selectionActive = !canActivateSetSpell && selection.some((i) => i < hand.length);
  const open = panelOpen && (selectionActive || focus !== null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismissPanel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, dismissPanel]);

  if (!open) return null;

  let title = 'Detalhes da carta';
  let body: React.ReactNode = null;

  if (selectionActive) {
    title = 'Jogada selecionada';
    const lastSelected = selection[selection.length - 1];
    const detailFocus = focus ?? { kind: 'hand' as const, index: lastSelected as number };
    body = (
      <div className="card-modal-selection">
        <CardInformation focus={detailFocus} game={game} />
        <div className="card-modal-actions">
          <PlayBuilder game={game} />
        </div>
      </div>
    );
  } else if (focus?.kind === 'own' && game.players.player.monsters[focus.slot]) {
    title = 'Ações do monstro';
    body = <MonsterActions game={game} slot={focus.slot} compact />;
  } else if (focus?.kind === 'spell') {
    title = 'Carta de magia ou equipamento';
    const spellBody = (
      <div className="card-modal-selection">
        <CardInformation focus={focus} game={game} />
        {canActivateSetSpell
          ? isSetEquip
            ? <SetEquipActivation game={game} spellSlot={focus.slot} />
            : <SetMagicActivation game={game} spellSlot={focus.slot} />
          : null}
      </div>
    );
    // Carta própria virada para baixo (magia, armadilha, equip, ritual): prévia no tamanho das cartas do campo.
    body = focusedSpell?.faceDown && focus.owner === 'player'
      ? <FaceDownPreview cardId={focusedSpell.cardId}>{spellBody}</FaceDownPreview>
      : spellBody;
  } else {
    body = <CardInformation focus={focus} game={game} />;
    if (focus?.kind === 'foe') title = 'Carta do oponente';
  }

  const panel = (
    <section
      className={`card-modal panel ${embedded ? 'card-modal-embedded' : ''} ${mobile ? 'card-modal-mobile' : ''} ${fxClass ?? ''}`}
      role="dialog"
      aria-label={title}
      aria-live="polite"
      data-testid="action-panel"
    >
      <header className="card-modal-header">
        <h2 className="card-modal-title">{title}</h2>
        {fusionPreviewPhase === 'idle' ? (
          <button
            type="button"
            aria-label="Fechar detalhes"
            className="btn-ghost grid h-7 w-7 shrink-0 place-items-center rounded-full"
            onClick={dismissPanel}
            data-testid="close-action-modal"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </header>
      <div className="card-modal-content">{body}</div>
    </section>
  );
  return embedded ? <div className={`card-panel-slot ${mobile ? 'mobile-panel-slot' : ''}`}>{panel}</div> : (
    <div className="card-modal-backdrop" data-testid="action-modal-backdrop">{panel}</div>
  );
}

function SetMagicActivation({ game, spellSlot }: { game: GameState; spellSlot: number }) {
  const action = { type: 'activateSet' as const, spellSlot };
  const result = game.active === 'player' ? safeTryAction(game, action) : null;
  const reason = game.active !== 'player'
    ? 'Não é o seu turno'
    : result && !result.ok
      ? result.error
      : null;

  return (
    <div className="play-builder" data-testid="set-magic-actions">
      {reason ? <p className="play-blocked" role="status">{reason}</p> : null}
      <div className="play-actions">
        <button
          type="button"
          className="btn-gold flex w-full items-center justify-center py-2.5"
          disabled={!result?.ok}
          aria-label="Ativar magia"
          data-testid="activate-set-magic"
          onClick={() => dispatchPlayer(action)}
        >
          <Sparkles className="h-5 w-5" aria-hidden="true" />
          <span className="magic-activate-asset" aria-hidden="true" />
          <span className="desktop-button-label">Ativar magia</span>
        </button>
      </div>
    </div>
  );
}

function SetEquipActivation({ game, spellSlot }: { game: GameState; spellSlot: number }) {
  const requestedTarget = useUiStore((s) => s.equipActivationTarget);
  const equipId = game.players.player.spells[spellSlot]?.cardId;
  const targetSlots = equipId === undefined
    ? []
    : game.players.player.monsters.flatMap((monster, slot) => (
        monster && db.canEquip(monster.cardId, equipId) ? [slot] : []
      ));
  const targetSlot = requestedTarget !== null && targetSlots.includes(requestedTarget) ? requestedTarget : null;
  const action = targetSlot === null ? null : { type: 'activateSet' as const, spellSlot, targetSlot };
  const result = action && game.active === 'player' ? safeTryAction(game, action) : null;
  const message = game.active !== 'player'
    ? 'Não é o seu turno'
    : game.phase !== 'main'
      ? 'Só é possível ativar cartas na fase principal.'
      : targetSlots.length === 0
        ? 'Não há monstro compatível para este equipamento.'
        : targetSlot === null
          ? `Toque em um monstro compatível para equipar ${equipId === undefined ? 'esta carta' : db.findCard(equipId)?.name ?? 'esta carta'}.`
          : `Monstro ${targetSlot + 1} selecionado. Confirme no botão de equipar.`;

  return (
    <div className="play-builder" data-testid="set-equip-actions">
      <p className="play-blocked" role="status">{message}</p>
      <div className="play-actions w-full">
        <button
          type="button"
          className="btn-gold flex w-full items-center justify-center py-2"
          disabled={!result?.ok}
          aria-label="Equipar no monstro selecionado"
          data-testid="activate-set-equip"
          data-equip-plate="true"
          onClick={() => { if (action) dispatchPlayer(action); }}
        >
          <LayerArrowUpIcon className="h-5 w-5" aria-hidden="true" />
          <span className="equip-activate-asset" aria-hidden="true" />
          <span className="desktop-button-label">Equipar</span>
        </button>
      </div>
    </div>
  );
}

function CardInformation({ focus, game }: { focus: Focus | null; game: GameState }) {
  if (!focus) return null;
  if (focus.kind === 'hand') {
    const cardId = game.players.player.hand[focus.index];
    return cardId === undefined ? null : <CardDetail cardId={cardId} game={game} compact />;
  }
  if (focus.kind === 'own') {
    const monster = game.players.player.monsters[focus.slot];
    return monster ? <CardDetail cardId={monster.cardId} game={game} monster={monster} compact /> : null;
  }
  if (focus.kind === 'foe') {
    const monster = game.players.opponent.monsters[focus.slot];
    if (!monster) return null;
    return monster.faceDown ? (
      <p className="card-detail-hidden">Monstro oculto</p>
    ) : <CardDetail cardId={monster.cardId} game={game} monster={monster} compact />;
  }
  const spell = game.players[focus.owner].spells[focus.slot];
  if (!spell) return null;
  return spell.faceDown && focus.owner === 'opponent'
    ? <p className="card-detail-hidden">Carta oculta</p>
    : <CardDetail cardId={spell.cardId} game={game} compact />;
}
