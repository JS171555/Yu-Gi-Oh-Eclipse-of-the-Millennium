import type { DropPoolKind } from '../types/card';
import type { DuelStats, GameState } from '../types/game';

export type DuelRankSkill = 'POW' | 'TEC';
export type DuelRankGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export interface DuelRank {
  /** Pontuação final do duelo, limitada à faixa oficial de 0 a 101. */
  score: number;
  skill: DuelRankSkill;
  grade: DuelRankGrade;
  /** Pool oficial de recompensa escolhido pelo rank. */
  pool: DropPoolKind;
}

/** Estatísticas zeradas (também serve para estados antigos/sem o campo). */
export const EMPTY_DUEL_STATS: Readonly<DuelStats> = {
  turns: 0,
  fusions: 0,
  effectiveAttacks: 0,
  defensiveWins: 0,
  faceDownPlays: 0,
  equipMagics: 0,
  pureMagics: 0,
  trapsTriggered: 0,
};

/**
 * Tabela de pontuação do guia oficial japonês, conforme documentada pela
 * comunidade de Forbidden Memories. Cada faixa é [limiteSuperior, pontos],
 * avaliada da menor para a maior.
 */
function band(value: number, bands: readonly (readonly [number, number])[]): number {
  for (const [upper, points] of bands) if (value < upper) return points;
  return bands[bands.length - 1]?.[1] ?? 0;
}

export function pointsForTurns(turns: number): number {
  return band(turns, [[5, 12], [9, 8], [29, 0], [33, -8], [Infinity, -12]]);
}

export function pointsForEffectiveAttacks(attacks: number): number {
  return band(attacks, [[2, 4], [4, 2], [10, 0], [20, -2], [Infinity, -4]]);
}

export function pointsForDefensiveWins(wins: number): number {
  return band(wins, [[2, 0], [6, -10], [10, -20], [15, -30], [Infinity, -40]]);
}

export function pointsForFaceDownPlays(plays: number): number {
  return band(plays, [[1, 0], [11, -2], [21, -4], [31, -6], [Infinity, -8]]);
}

export function pointsForFusions(fusions: number): number {
  return band(fusions, [[1, 4], [5, 0], [10, -4], [15, -8], [Infinity, -12]]);
}

export function pointsForEquipMagics(equips: number): number {
  return band(equips, [[1, 4], [5, 0], [10, -4], [15, -8], [Infinity, -12]]);
}

export function pointsForPureMagics(magics: number): number {
  return band(magics, [[1, 2], [4, -4], [7, -8], [10, -12], [Infinity, -16]]);
}

export function pointsForTraps(traps: number): number {
  return band(traps, [[1, 2], [3, -8], [5, -16], [7, -24], [Infinity, -32]]);
}

/** "Cartas usadas" é o complemento do deck restante (40 − cartas no deck). */
export function pointsForRemainingCards(remaining: number): number {
  return band(remaining, [[4, -7], [8, -5], [28, 0], [32, 12], [Infinity, 15]]);
}

export function pointsForRemainingLp(lp: number): number {
  return band(lp, [[100, -7], [1000, -5], [7000, 0], [8000, 4], [Infinity, 6]]);
}

export function pointsForVictory(state: Pick<GameState, 'winReason'>): number {
  switch (state.winReason) {
    case 'deck-out':
      // Vitória por atrito (o oponente não tem mais cartas para comprar).
      return -40;
    case 'exodia':
      return 40;
    case 'life-points':
      // Aniquilação total.
      return 2;
    default:
      return 0;
  }
}

export function rankFromScore(score: number): Pick<DuelRank, 'skill' | 'grade' | 'pool'> {
  if (score >= 90) return { skill: 'POW', grade: 'S', pool: 'SAPow' };
  if (score >= 80) return { skill: 'POW', grade: 'A', pool: 'SAPow' };
  if (score >= 70) return { skill: 'POW', grade: 'B', pool: 'BCD' };
  if (score >= 60) return { skill: 'POW', grade: 'C', pool: 'BCD' };
  if (score >= 50) return { skill: 'POW', grade: 'D', pool: 'BCD' };
  if (score >= 40) return { skill: 'TEC', grade: 'D', pool: 'BCD' };
  if (score >= 30) return { skill: 'TEC', grade: 'C', pool: 'BCD' };
  if (score >= 20) return { skill: 'TEC', grade: 'B', pool: 'BCD' };
  if (score >= 10) return { skill: 'TEC', grade: 'A', pool: 'SATec' };
  return { skill: 'TEC', grade: 'S', pool: 'SATec' };
}

/**
 * Calcula o rank de vitória do jogador humano usando as estatísticas
 * registradas pelo motor. Retorna também o pool oficial de drop correspondente.
 */
export function calculateDuelRank(state: GameState): DuelRank {
  const stats: DuelStats = state.stats?.player ?? EMPTY_DUEL_STATS;
  const rawScore =
    50 +
    pointsForVictory(state) +
    pointsForTurns(stats.turns) +
    pointsForEffectiveAttacks(stats.effectiveAttacks) +
    pointsForDefensiveWins(stats.defensiveWins) +
    pointsForFaceDownPlays(stats.faceDownPlays) +
    pointsForFusions(stats.fusions) +
    pointsForEquipMagics(stats.equipMagics) +
    pointsForPureMagics(stats.pureMagics) +
    pointsForTraps(stats.trapsTriggered) +
    pointsForRemainingCards(state.players.player.deck.length) +
    pointsForRemainingLp(state.players.player.lp);
  // A tabela oficial vai de 00 (S TEC) a 99+ (S POW); limitamos o total à faixa.
  const score = Math.max(0, Math.min(101, rawScore));
  return { score, ...rankFromScore(score) };
}
