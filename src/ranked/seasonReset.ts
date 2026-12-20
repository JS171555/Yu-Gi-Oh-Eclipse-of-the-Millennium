import { getTierConfig, RANKED_CONFIG, STARS_PER_TIER, type RankTierId } from './rankConfig';
import { progressScore, stateFromScore, tierBaseScore, type RankState } from './rankProgression';

/**
 * Soft reset de temporada.
 *
 * Fórmula (regressão à âncora, no mesmo espírito do soft reset de ladders competitivas
 * baseadas em Elo/Glicko, que puxam o rating para a média em vez de zerá-lo):
 *
 *   novoScore = âncora + retenção × (score − âncora)         (score ≥ âncora)
 *   novoScore = score                                         (score < âncora: não sobe)
 *
 * Depois disso:
 *  - o XP parcial da barra é descartado (começa a temporada com a barra vazia);
 *  - o resultado é limitado ao elo/estrelas máximos de partida (ninguém começa Lendário).
 *
 * Resultado: ordem relativa preservada (quem estava acima começa acima ou igual),
 * mas todos "voltam" parte do caminho e a temporada nova tem disputa real.
 */
export function softResetState(state: RankState): RankState {
  const { retention, anchorTier, maxStartTier, maxStartStars } = RANKED_CONFIG.softReset;
  const anchor = tierBaseScore(anchorTier);
  const score = progressScore(state);
  const target = score <= anchor ? score : anchor + retention * (score - anchor);
  let next = stateFromScore(Math.floor(target));
  // Barra vazia e sem "pronto para promover": no máximo 4 estrelas no início da temporada.
  next = { ...next, stars: Math.min(next.stars, STARS_PER_TIER - 1), xp: 0 };
  if (next.tier > maxStartTier || (next.tier === maxStartTier && next.stars > maxStartStars)) {
    next = { tier: maxStartTier as RankTierId, stars: maxStartStars, xp: 0 };
  }
  // Nunca começa com estrelas fora do intervalo
  getTierConfig(next.tier);
  return next;
}

/** Chave de temporada mensal (UTC) no formato AAAA-MM. */
export function seasonKeyFor(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function seasonBounds(key: string): { startsAt: Date; endsAt: Date } {
  const match = /^(\d{4})-(\d{2})$/.exec(key);
  if (!match) throw new RangeError(`Chave de temporada inválida: ${key}`);
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) throw new RangeError(`Chave de temporada inválida: ${key}`);
  return { startsAt: new Date(Date.UTC(year, month, 1)), endsAt: new Date(Date.UTC(year, month + 1, 1)) };
}

export function nextSeasonKey(key: string): string {
  return seasonKeyFor(seasonBounds(key).endsAt);
}
