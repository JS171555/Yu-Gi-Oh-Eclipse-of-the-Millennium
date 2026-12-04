import { db } from '../data';
import { createGame } from '../engine/gameEngine';
import type { GuardianStarName } from '../types/card';
import type { MonsterInstance } from '../types/field';
import type { GameState } from '../types/game';
import type { PlayerId } from '../types/player';

export function idOf(name: string): number {
  const c = db.cards.find((x) => x.name === name);
  if (!c) throw new Error(`Carta não encontrada: ${name}`);
  return c.id;
}

let uid = 10_000;

export function mon(cardId: number, o: Partial<MonsterInstance> = {}): MonsterInstance {
  const stars = db.getCard(cardId).stars;
  const star: GuardianStarName = o.star ?? (stars ? stars[0] : 'Sun');
  return {
    uid: uid++,
    cardId,
    faceDown: false,
    position: 'attack',
    star,
    equipLevels: 0,
    equipCardIds: [],
    curseLevels: 0,
    hasAttacked: false,
    ...o,
  };
}

/** Partida nova (semente fixa) contra Simon Muran, pronta para ser editada pelos testes. */
export function baseGame(seed = 12345): GameState {
  return createGame({ seed, playerDeck: db.starterDeck.cards, duelistId: 1 }).state;
}

export function setup(
  state: GameState,
  who: PlayerId,
  o: { hand?: number[]; monsters?: (MonsterInstance | null)[]; lp?: number },
): GameState {
  const p = state.players[who];
  if (o.hand) p.hand = [...o.hand];
  if (o.monsters) o.monsters.forEach((m, i) => (p.monsters[i] = m));
  if (o.lp !== undefined) p.lp = o.lp;
  return state;
}

/** Avança para o turno 2 em diante (ataques liberados), com `who` ativo. */
export function asActive(state: GameState, who: PlayerId): GameState {
  state.active = who;
  state.turn = Math.max(state.turn, 2);
  state.phase = 'main';
  state.hasPlayed = false;
  state.hasActivatedSet = false;
  return state;
}
