import { resolveBattle, type BattleOutcome } from './battleRules';
import { tryAction } from './gameEngine';
import type { GameState } from '../types/game';
import { otherPlayer, type PlayerId } from '../types/player';

/**
 * Consultas de leitura para a interface. Toda decisão de regra continua no motor:
 * estas funções apenas perguntam ao motor (tryAction/resolveBattle) o que é permitido.
 */

export type AttackTarget = number | 'direct';

/** Alvos válidos para um ataque: monstros do adversário ou ataque direto se o campo dele está vazio. */
export function attackTargets(state: GameState, who: PlayerId): AttackTarget[] {
  const foe = state.players[otherPlayer(who)];
  const slots: number[] = [];
  foe.monsters.forEach((m, i) => {
    if (m) slots.push(i);
  });
  return slots.length > 0 ? slots : ['direct'];
}

/** Por que o monstro do slot não pode atacar agora (null = pode). */
export function attackBlockReason(state: GameState, who: PlayerId, slot: number): string | null {
  if (state.winner) return 'A partida terminou';
  if (state.active !== who) return 'Não é o seu turno';
  const m = state.players[who].monsters[slot];
  if (!m) return 'Não há monstro aqui';
  const target = attackTargets(state, who)[0] as AttackTarget;
  const r = tryAction(state, { type: 'attack', attackerSlot: slot, target });
  return r.ok ? null : r.error;
}

/** Por que não é possível mudar a posição do monstro (null = pode). */
export function positionBlockReason(state: GameState, who: PlayerId, slot: number): string | null {
  if (state.active !== who) return 'Não é o seu turno';
  const m = state.players[who].monsters[slot];
  if (!m) return 'Não há monstro aqui';
  const position = m.faceDown ? 'defense' : m.position === 'attack' ? 'defense' : 'attack';
  const r = tryAction(state, { type: 'setPosition', slot, position });
  return r.ok ? null : r.error;
}

/** O jogador ainda pode usar a jogada de cartas neste turno? */
export function playBlockReason(state: GameState, who: PlayerId): string | null {
  if (state.winner) return 'A partida terminou';
  if (state.active !== who) return 'Não é o seu turno';
  if (state.phase !== 'main') return 'Só é possível jogar cartas antes de atacar';
  if (state.hasPlayed) return 'Você já jogou uma carta neste turno';
  return null;
}

/**
 * Resultado previsto de um ataque contra um monstro VISÍVEL. Para monstros virados
 * para baixo devolve null (a interface não pode revelar o que o jogador não sabe).
 */
export function previewBattle(state: GameState, who: PlayerId, attackerSlot: number, targetSlot: number): BattleOutcome | null {
  const a = state.players[who].monsters[attackerSlot];
  const d = state.players[otherPlayer(who)].monsters[targetSlot];
  if (!a || !d || d.faceDown) return null;
  return resolveBattle({ ...a, position: 'attack', faceDown: false }, d, state.terrain);
}
