import { EXODIA_PIECES, SWORDS_CARD_ID } from './cardEffects';
import type { GameEvent, GameState, WinReason } from '../types/game';
import { otherPlayer, type PlayerId } from '../types/player';

export function setWinner(state: GameState, winner: PlayerId, reason: WinReason, events: GameEvent[]): void {
  if (state.winner) return;
  state.winner = winner;
  state.winReason = reason;
  state.phase = 'ended';
  events.push({ type: 'game-over', winner, reason });
}

/** Aplica dano de LP (mínimo 0) e encerra a partida se chegou a 0. */
export function applyDamage(state: GameState, who: PlayerId, amount: number, events: GameEvent[]): void {
  if (amount <= 0 || state.winner) return;
  const p = state.players[who];
  p.lp = Math.max(0, p.lp - amount);
  events.push({ type: 'damage', player: who, amount });
  if (p.lp === 0) setWinner(state, otherPlayer(who), 'life-points', events);
}

export function applyHeal(state: GameState, who: PlayerId, amount: number, events: GameEvent[]): void {
  if (amount <= 0 || state.winner) return;
  state.players[who].lp += amount;
  events.push({ type: 'heal', player: who, amount });
}

/** Vitória por Exodia: as cinco peças na mão. Verifica primeiro quem está no turno. */
export function checkExodia(state: GameState, events: GameEvent[]): void {
  for (const id of [state.active, otherPlayer(state.active)]) {
    const hand = state.players[id].hand;
    if (EXODIA_PIECES.every((piece) => hand.includes(piece))) {
      setWinner(state, id, 'exodia', events);
      return;
    }
  }
}

/** Compra até completar o tamanho de mão. Se precisa comprar e o deck acabou, perde. */
export function drawToHandSize(state: GameState, who: PlayerId, events: GameEvent[]): void {
  const p = state.players[who];
  while (p.hand.length < p.handSize && !state.winner) {
    const cardId = p.deck.shift();
    if (cardId === undefined) {
      setWinner(state, otherPlayer(who), 'deck-out', events);
      return;
    }
    p.hand.push(cardId);
    events.push({ type: 'draw', player: who, cardId });
  }
}

/** O jogador `who` está impedido de atacar por Swords of Revealing Light do adversário? */
export function isAttackBlocked(state: GameState, who: PlayerId): boolean {
  return state.players[otherPlayer(who)].spells.some((s) => s?.cardId === SWORDS_CARD_ID && !s.faceDown);
}

export function startTurn(state: GameState, events: GameEvent[]): void {
  state.stats[state.active].turns += 1;
  state.phase = 'main';
  state.hasPlayed = false;
  state.hasActivatedSet = false;
  for (const m of state.players[state.active].monsters) if (m) m.hasAttacked = false;
  events.push({ type: 'turn-start', player: state.active, turn: state.turn });
  drawToHandSize(state, state.active, events);
  if (!state.winner) checkExodia(state, events);
}

/** Encerra o turno atual: conta os turnos de Swords sobre quem jogou e passa a vez. */
export function finishTurn(state: GameState, events: GameEvent[]): void {
  const ending = state.active;
  const opp = state.players[otherPlayer(ending)];
  opp.spells.forEach((slot, i) => {
    if (slot && slot.cardId === SWORDS_CARD_ID && slot.turnsLeft !== null && !slot.faceDown) {
      slot.turnsLeft -= 1;
      if (slot.turnsLeft <= 0) {
        opp.graveyard.push(slot.cardId);
        opp.spells[i] = null;
      }
    }
  });
  state.active = otherPlayer(ending);
  state.turn += 1;
  startTurn(state, events);
}
