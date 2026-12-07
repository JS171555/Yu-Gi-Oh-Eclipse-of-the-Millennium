import { db } from '../data';
import type { DropPoolKind } from '../types/card';
import type { GameState } from '../types/game';
import { createRng, rand, type RngState } from '../utils/random';
import { calculateDuelRank, type DuelRank } from './duelRank';

export interface VictoryDrop {
  cardId: number;
  rank: DuelRank;
}

/** Recompensa completa (drop + estado na coleção) para a tela de resultado. */
export interface DuelReward extends VictoryDrop {
  copies: number;
  isNew: boolean;
}

/**
 * Sorteia uma carta do pool oficial de drops do duelista, exatamente como o
 * original: `rand() % 2048` percorre a tabela de probabilidades (soma 2048).
 * A função nunca inventa cartas: só pode devolver IDs presentes no pool.
 */
export function drawDropCard(duelistId: number, poolKind: DropPoolKind, rng: RngState): number {
  const pool = db.getDropPool(duelistId, poolKind);
  let r = rand(rng) % 2048;
  for (const [cardId, probability] of pool) {
    r -= probability;
    if (r < 0) return cardId;
  }
  // Tabelas oficiais somam 2048; se isso falhar, os dados estão corrompidos.
  throw new Error(`Pool de drop inválido: ${duelistId}/${poolKind}`);
}

/** Rank do duelo + carta do pool correspondente (determinístico com a semente). */
export function rollVictoryDrop(state: GameState, seed = state.rngSeed): VictoryDrop {
  const rank = calculateDuelRank(state);
  const cardId = drawDropCard(state.opponentId, rank.pool, createRng(seed, state.rngDelta));
  return { cardId, rank };
}

/** Todas as cartas que um duelista pode dropar (para validação/UI). */
export function dropTableCardIds(duelistId: number): number[] {
  const pools = db.getDropPools(duelistId);
  return [...new Set([...pools.SAPow, ...pools.BCD, ...pools.SATec].map(([id]) => id))].sort((a, b) => a - b);
}
