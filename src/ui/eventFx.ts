import { db } from '../data';
import { ATRASO_ATAQUE_DIRETO_S, AVANCO_CARTA_S, PICO_SOM_ATAQUE_S, PASSO_COMPRA_S, somAtaque, somAtaqueDireto, somCartaNaMao, somFusaoErro, somEquipar, somPassarTurno } from './duelSfx';
import type { GameEvent, GameState } from '../types/game';
import { otherPlayer, type PlayerId } from '../types/player';
import { newlyAttachedEquips, playEquipActivation } from './equipFx';
import { playFusionArrival } from './fusionFx';
import { attackTransform } from './attackFx';
import { TERRAIN_PT } from './labels';
import { starBoostLeadFor } from './starBoostFx';
import { useUiStore } from './uiStore';
import { areEffectsDisabled, shouldReduceMotion } from '../store/settingsStore';

// No PvP o servidor redige cartas viradas para baixo do oponente com cardId 0 (redactForSeat).
// db.getCard(0) lança; um texto de log nunca pode derrubar a Arena (tela preta).
const name = (id: number): string => {
  try {
    return db.getCard(id).name;
  } catch {
    return 'uma carta oculta';
  }
};

function who(game: GameState, p: PlayerId): string {
  return p === 'player' ? 'Você' : game.players.opponent.name;
}

function queueEquipActivation(
  activation: { player: PlayerId; equipId: number; slot: number },
  previous: GameState | null,
  put: (key: string, cls: string) => void,
): void {
  try {
    playEquipActivation(activation, previous);
  } catch {
    // Um efeito visual não pode interromper os eventos nem o andamento do duelo.
  }
  somEquipar.tocar();
  put(`${activation.player}:${activation.slot}`, 'fx-equip');
}

type DirectAttackMotion = 'full' | 'reduced' | 'unavailable';

/** Anima apenas a apresentação; coordenadas são calculadas para cada layout e duelista. */
function animateDirectAttack(attacker: PlayerId, slot: number): DirectAttackMotion {
  if (typeof document === 'undefined') return 'unavailable';
  const defender = otherPlayer(attacker);
  const source = document.querySelector<HTMLElement>(`[data-testid="${attacker}-monster-${slot}"] .card-wrap`);
  const target = document.querySelector<HTMLElement>(`[data-testid="${defender}-bar"]`);
  if (!source || !target || typeof source.animate !== 'function' || typeof target.animate !== 'function') return 'unavailable';

  const sourceRect = source.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  if (!sourceRect.width || !sourceRect.height || !targetRect.width || !targetRect.height) return 'unavailable';
  const targetX = targetRect.left + targetRect.width / 2 - (sourceRect.left + sourceRect.width / 2);
  const targetY = targetRect.top + targetRect.height / 2 - (sourceRect.top + sourceRect.height / 2);
  const reducedMotion = shouldReduceMotion();

  if (reducedMotion) {
    target.animate(
      [{ filter: 'brightness(1)' }, { filter: 'brightness(1.35)' }, { filter: 'brightness(1)' }],
      { duration: 220, easing: 'ease-out' },
    );
    return 'reduced';
  }

  const flight = source.cloneNode(true) as HTMLElement;
  flight.classList.add('direct-attack-flight');
  flight.setAttribute('aria-hidden', 'true');
  Object.assign(flight.style, {
    position: 'fixed',
    left: `${sourceRect.left}px`,
    top: `${sourceRect.top}px`,
    width: `${sourceRect.width}px`,
    height: `${sourceRect.height}px`,
    margin: '0',
    zIndex: '2147483000',
    pointerEvents: 'none',
  });
  document.body.appendChild(flight);

  const flightAnimation = flight.animate(
    [
      { transform: attackTransform(targetX, targetY, 0, 0, 1, 0), opacity: 1, filter: 'brightness(1)', offset: 0 },
      { transform: attackTransform(targetX, targetY, -targetX * 0.045, -targetY * 0.045, 0.94, -0.25), opacity: 1, filter: 'brightness(1.2)', offset: 0.14 },
      { transform: attackTransform(targetX, targetY, targetX * 0.58, targetY * 0.58, 1.06), opacity: 1, filter: 'brightness(1.45)', offset: 0.55 },
      { transform: attackTransform(targetX, targetY, targetX * 0.88, targetY * 0.88, 1.12, .85), opacity: 1, filter: 'brightness(2.15) saturate(1.25)', offset: 0.76 },
      { transform: attackTransform(targetX, targetY, targetX * 1.015, targetY * 1.015, 0.98, .7), opacity: 1, filter: 'brightness(2.6)', offset: 0.84 },
      { transform: attackTransform(targetX, targetY, targetX * 1.08, targetY * 1.08, 0.8, 0), opacity: 0, filter: 'brightness(1.3)', offset: 1 },
    ],
    { duration: 820, easing: 'cubic-bezier(0.18, 0.72, 0.22, 1)', fill: 'forwards' },
  );
  flightAnimation.onfinish = () => flight.remove();
  flightAnimation.oncancel = () => flight.remove();

  target.animate(
    [
      { transform: 'translate3d(0, 0, 0) scale(1)', filter: 'brightness(1)', boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)' },
      { transform: 'translate3d(-8px, 0, 0) rotate(-0.6deg) scale(1.015)', filter: 'brightness(1.7)', boxShadow: '0 0 0 2px rgba(255, 208, 128, 0.9), 0 0 24px rgba(225, 74, 67, 0.78)' },
      { transform: 'translate3d(7px, 0, 0) rotate(0.5deg) scale(1.01)', filter: 'brightness(1.35)', boxShadow: '0 0 0 1px rgba(255, 208, 128, 0.55), 0 0 16px rgba(225, 74, 67, 0.48)' },
      { transform: 'translate3d(-3px, 0, 0) scale(1)', filter: 'brightness(1.12)', boxShadow: '0 0 10px rgba(225, 74, 67, 0.28)' },
      { transform: 'translate3d(0, 0, 0) scale(1)', filter: 'brightness(1)', boxShadow: '0 6px 18px rgba(0, 0, 0, 0.45)' },
    ],
    { duration: 570, delay: 560, easing: 'ease-out' },
  );
  const impact = document.createElement('div');
  impact.className = 'attack-impact-flare';
  impact.setAttribute('aria-hidden', 'true');
  Object.assign(impact.style, {
    left: `${targetRect.left + targetRect.width / 2}px`,
    top: `${targetRect.top + targetRect.height / 2}px`,
    width: `${Math.max(72, Math.min(142, targetRect.width * 0.52))}px`,
    height: `${Math.max(72, Math.min(142, targetRect.width * 0.52))}px`,
  });
  document.body.appendChild(impact);
  const impactAnimation = impact.animate(
    [
      { transform: 'translate(-50%, -50%) scale(.12) rotate(-25deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(.92) rotate(12deg)', opacity: 1, offset: 0.36 },
      { transform: 'translate(-50%, -50%) scale(1.42) rotate(0deg)', opacity: 0.88, offset: 0.62 },
      { transform: 'translate(-50%, -50%) scale(1.9) rotate(18deg)', opacity: 0 },
    ],
    { duration: 500, delay: 650, easing: 'cubic-bezier(.14,.72,.18,1)', fill: 'both' },
  );
  let impactRemovalTimer: number | undefined;
  const removeImpact = () => {
    if (impactRemovalTimer !== undefined) window.clearTimeout(impactRemovalTimer);
    impact.remove();
  };
  impactAnimation.onfinish = removeImpact;
  impactAnimation.oncancel = removeImpact;
  void impactAnimation.finished.then(removeImpact, removeImpact);
  impactRemovalTimer = window.setTimeout(removeImpact, 1600);
  return 'full';
}

/** Mensagens em português para os eventos de uma ação (sem revelar monstros ocultos do oponente). */
export function describeEvents(events: readonly GameEvent[], game: GameState, prev: GameState | null): string[] {
  const out: string[] = [];
  for (const e of events) {
    switch (e.type) {
      case 'summon':
        if (e.faceDown && e.player === 'opponent') out.push(`${who(game, e.player)} baixou um monstro virado para baixo.`);
        else out.push(`${who(game, e.player)} ${e.faceDown ? 'baixou' : 'invocou'} ${name(e.cardId)}${e.faceDown ? ' virado para baixo' : e.position === 'defense' ? ' em defesa' : ' em ataque'}.`);
        break;
      case 'fusion':
        for (const s of e.steps) {
          if (s.kind === 'fusion') out.push(`Fusão: ${name(s.inputs[0])} + ${name(s.inputs[1])} → ${name(s.output)}!`);
        }
        break;
      case 'fusion-failed':
        out.push(`${who(game, e.player)} tentou uma fusão sem resultado; os materiais foram enviados ao cemitério.`);
        break;
      case 'equip': {
        const target = game.players[e.player].monsters[e.slot];
        out.push(`${name(e.equipId)} equipou ${target ? (target.faceDown && e.player === 'opponent' ? 'um monstro oculto' : name(target.cardId)) : 'um monstro'}.`);
        break;
      }
      case 'magic':
        out.push(`${who(game, e.player)} usou ${name(e.cardId)}.`);
        break;
      case 'set-spell':
        out.push(`${who(game, e.player)} baixou uma carta.`);
        break;
      case 'ritual':
        out.push(`Ritual: ${name(e.resultId)} foi invocado!`);
        break;
      case 'terrain':
        out.push(`Terreno alterado: ${TERRAIN_PT[e.terrain]}.`);
        break;
      case 'position':
        break;
      case 'attack': {
        const attacker = prev?.players[e.attacker].monsters[e.attackerSlot];
        const an = attacker ? (attacker.faceDown && e.attacker === 'opponent' ? 'Um monstro oculto' : name(attacker.cardId)) : 'Um monstro';
        if (e.target === 'direct') out.push(`${an} ataca diretamente!`);
        else {
          const t = prev?.players[otherPlayer(e.attacker)].monsters[e.target];
          out.push(`${an} ataca ${t && !t.faceDown ? name(t.cardId) : 'um monstro oculto'}.`);
        }
        break;
      }
      case 'trap':
        out.push(`${who(game, e.player)} ativou ${name(e.cardId)}: o ataque foi cancelado.`);
        break;
      case 'flip':
        out.push(`${name(e.cardId)} foi revelado.`);
        break;
      case 'destroyed':
        out.push(`${name(e.cardId)} foi destruído.`);
        break;
      case 'damage':
        out.push(`${who(game, e.player)} perdeu ${e.amount} LP.`);
        break;
      case 'heal':
        out.push(`${who(game, e.player)} recuperou ${e.amount} LP.`);
        break;
      case 'turn-start':
      case 'draw':
      case 'game-over':
        break;
    }
  }
  return out;
}

/** Converte eventos do motor em mensagens, classes de animação, fantasmas e números flutuantes. */
export function runEventFx(events: readonly GameEvent[], game: GameState, prev: GameState | null): void {
  const ui = useUiStore.getState();
  const effectsDisabled = areEffectsDisabled();
  const reducedMotion = shouldReduceMotion();
  const playerFusionWasPreviewed = ui.consumeFusionPreviewCommitPending();
  const fx: Record<string, string> = {};
  const put = (key: string, cls: string) => {
    if (!(key in fx)) fx[key] = cls;
  };
  let pendingReveal: 'fusion' | 'ritual' | null = null;
  let drawn = 0;
  const deferredDamage = new Map<PlayerId, number>();
  // Fake Trap: o ataque cancelado não executa nenhuma animação de ataque (nem o avanço do atacante).
  const attackCanceled = events.some((event) => event.type === 'trap' && event.effect === 'cancel-attack');

  for (const e of events) {
    switch (e.type) {
      case 'turn-start':
        ui.showBanner(e.player === 'player' ? 'Seu turno' : `Turno de ${game.players.opponent.name}`);
        if (e.turn > 1) somPassarTurno.tocar(); // o 1º turno abre o duelo, sem som de troca
        break;
      case 'draw':
        if (e.player === 'player') {
          // a distribuição inicial (turno 1) toca em App.finishSceneReveal, junto com a animação da mão
          if (game.turn > 1) somCartaNaMao.tocar(AVANCO_CARTA_S + drawn * PASSO_COMPRA_S);
          drawn++;
        }
        break;
      case 'fusion':
        pendingReveal = e.player === 'player' && playerFusionWasPreviewed ? null : 'fusion';
        break;
      case 'fusion-failed':
        pendingReveal = null;
        somFusaoErro.tocar();
        ui.showBanner('Fusão falhou');
        break;
      case 'summon':
        fx[`${e.player}:${e.slot}`] = e.faceDown
          ? `fx-set-${e.player}`
          : pendingReveal === 'fusion'
            ? `fx-fusion-${e.player}`
            : pendingReveal === 'ritual'
              ? `fx-ritual-${e.player}`
            : `fx-summon-${e.player}`;
        pendingReveal = null;
        break;
      case 'equip':
        queueEquipActivation(e, prev, put);
        break;
      case 'set-spell':
        fx[`${e.player}:spell:${e.slot}`] = `fx-spell-${e.player}`;
        break;
      case 'ritual':
        pendingReveal = 'ritual';
        break;
      case 'attack':
        if (e.target === 'direct') {
          if (attackCanceled) break;
          if (effectsDisabled) {
            fx[`${e.attacker}:${e.attackerSlot}`] = e.attacker === 'player' ? 'fx-lunge-up' : 'fx-lunge-down';
            break;
          }
          let motion: DirectAttackMotion = 'unavailable';
          try {
            motion = animateDirectAttack(e.attacker, e.attackerSlot);
          } catch {
            // A apresentação pode falhar em alguns navegadores; o dano já foi resolvido pelo motor.
          }
          somAtaqueDireto.tocar(motion === 'full' ? ATRASO_ATAQUE_DIRETO_S : 0);
          if (motion === 'full') deferredDamage.set(otherPlayer(e.attacker), 650);
          else if (motion === 'unavailable') {
            fx[`${e.attacker}:${e.attackerSlot}`] = e.attacker === 'player' ? 'fx-lunge-up' : 'fx-lunge-down';
          }
        } else {
          const reduceMotion = reducedMotion;
          if (!reduceMotion) {
            // Vantagem de Guardian Star: o dano espera a carta "ganhar força" antes do golpe chegar.
            const starLead = starBoostLeadFor(prev, e.attacker, e.attackerSlot, e.target);
            deferredDamage.set(e.attacker, 520 + starLead);
            deferredDamage.set(otherPlayer(e.attacker), 520 + starLead);
          }
          if (!attackCanceled) somAtaque.tocar(reduceMotion ? 0 : Math.max(0, (520 + starBoostLeadFor(prev, e.attacker, e.attackerSlot, e.target)) / 1000 - PICO_SOM_ATAQUE_S));
        }
        break;
      case 'trap': {
        if (!events.some((event) => event.type === 'attack')) break;
        // A carta ampliada é exibida pela Arena (TrapActivationCinematic); aqui só o aviso.
        ui.showBanner('Fake Trap! Ataque cancelado');
        break;
      }
      case 'flip':
        put(`${e.player}:${e.slot}`, 'fx-flip');
        break;
      case 'position':
        if (prev?.players[e.player].monsters[e.slot]?.faceDown && !e.faceDown) put(`${e.player}:${e.slot}`, 'fx-flip');
        break;
      case 'destroyed': {
        // Vantagem de Guardian Star: a carta destruída só se desfaz depois do bônus animar.
        const battle = events.find((event): event is Extract<GameEvent, { type: 'attack' }> => event.type === 'attack' && event.target !== 'direct');
        const delayMs = battle && !attackCanceled ? starBoostLeadFor(prev, battle.attacker, battle.attackerSlot, battle.target) : 0;
        ui.addGhost({ player: e.player, slot: e.slot, cardId: e.cardId, ...(delayMs ? { delayMs } : {}) });
        break;
      }
      case 'damage':
        if (deferredDamage.has(e.player)) {
          const delay = deferredDamage.get(e.player) ?? 520;
          setTimeout(() => {
            ui.addFloater({ player: e.player, text: `-${e.amount}`, kind: 'damage' });
            ui.addFx({ [`lp:${e.player}`]: 'fx-lp' }, 850);
          }, delay);
        } else {
          ui.addFloater({ player: e.player, text: `-${e.amount}`, kind: 'damage' });
          put(`lp:${e.player}`, 'fx-lp');
        }
        break;
      case 'heal':
        ui.addFloater({ player: e.player, text: `+${e.amount}`, kind: 'heal' });
        break;
      default:
        break;
    }
  }
  if (prev) {
    // Magia/armadilha que saiu do campo depois de ativada: mesma animação de destruição dos monstros.
    for (const player of ['player', 'opponent'] as const) {
      const attachedEquipIds = new Set([
        ...newlyAttachedEquips(prev, game, player).map((equip) => equip.equipId),
        ...events.filter((event): event is Extract<GameEvent, { type: 'equip' }> => event.type === 'equip' && event.player === player).map((event) => event.equipId),
      ]);
      prev.players[player].spells.forEach((before, slot) => {
        if (!before || game.players[player].spells[slot]) return;
        // No PvP as cartas ocultas do oponente chegam com cardId 0: recupera o id pelo evento de ativação.
        const activation = events.find((event): event is Extract<GameEvent, { type: 'magic' | 'trap' }> => (event.type === 'magic' && event.player === player) || (event.type === 'trap' && event.player === player && event.slot === slot));
        const cardId = before.cardId || activation?.cardId || 0;
        if (!cardId || attachedEquipIds.has(cardId)) return;
        ui.addGhost({ player, slot, cardId, zone: 'spell' });
      });
    }
    const explicitEquips = new Set(events
      .filter((event): event is Extract<GameEvent, { type: 'equip' }> => event.type === 'equip')
      .map((event) => `${event.player}:${event.slot}:${event.equipId}`));
    for (const player of ['player', 'opponent'] as const) {
      for (const equip of newlyAttachedEquips(prev, game, player)) {
        if (explicitEquips.has(`${player}:${equip.slot}:${equip.equipId}`)) continue;
        queueEquipActivation({ ...equip, player }, prev, put);
      }
    }
  }
  const opponentFusion = effectsDisabled ? null : events.find((event) => event.type === 'fusion' && event.player === 'opponent');
  if (opponentFusion?.type === 'fusion') {
    const resultSummon = events.find(
      (event) => event.type === 'summon' && event.player === 'opponent' && event.cardId === opponentFusion.resultId,
    );
    const resultSlot = (resultSummon?.type === 'summon' ? resultSummon.slot : undefined) ?? game.players.opponent.monsters.findIndex(
      (monster) => monster?.cardId === opponentFusion.resultId,
    );
    if (resultSlot >= 0) playFusionArrival('opponent', resultSlot);
  }
  if (drawn > 0) ui.setFreshDraw(drawn);
  if (Object.keys(fx).length > 0) ui.addFx(fx, 1200);
  const msgs = describeEvents(events, game, prev);
  if (msgs.length > 0) ui.pushLog(msgs);
}
