import { getTierConfig, RANK_TIERS, RANKED_CONFIG, RANK_TIER_COUNT, STARS_PER_TIER, type RankTierId } from './rankConfig';

/** Estado de progressão ranqueada de um jogador. Estrelas 1..5; XP é o progresso da estrela atual (0..xpPerStar). */
export type RankState = { tier: RankTierId; stars: number; xp: number };

export type RankChangeKind = 'star-up' | 'star-down' | 'promotion' | 'demotion' | 'none';

export type RankOutcome = {
  before: RankState;
  after: RankState;
  /** XP efetivamente aplicado à barra (positivo na vitória, negativo/zero na derrota; já limitado ao piso). */
  xpDelta: number;
  /** XP bruto que o resultado vale (win = +winXp, loss = -lossXp) antes de limites. */
  rawXp: number;
  change: RankChangeKind;
  /** Estrelas ganhas (+) ou perdidas (-) nesta partida (promoção/rebaixamento não contam como estrela). */
  starsDelta: number;
  /** XP somado ao total sazonal (apenas vitórias). */
  seasonXpGain: number;
};

export function initialRankState(): RankState {
  const { tier, stars, xp } = RANKED_CONFIG.initial;
  return { tier, stars, xp };
}

export function isMaxTier(tier: number): boolean {
  return tier >= RANK_TIER_COUNT;
}

/** Com as 5 estrelas completas (barra cheia), a próxima vitória promove. */
export function isPromotionReady(state: RankState): boolean {
  return state.stars >= STARS_PER_TIER;
}

export function assertValidState(state: RankState): void {
  const tier = getTierConfig(state.tier);
  if (!Number.isInteger(state.stars) || state.stars < 1 || state.stars > STARS_PER_TIER) throw new RangeError(`Estrelas inválidas: ${state.stars}`);
  if (!Number.isInteger(state.xp) || state.xp < 0 || state.xp > tier.xpPerStar) throw new RangeError(`XP inválido: ${state.xp}`);
  if (state.stars >= STARS_PER_TIER && state.xp !== tier.xpPerStar) throw new RangeError('Com 5 estrelas a barra deve estar cheia');
}

/** XP necessário (a partir do estado atual) para a próxima estrela / promoção. */
export function xpToNext(state: RankState): number {
  return Math.max(0, getTierConfig(state.tier).xpPerStar - state.xp);
}

export function applyWin(state: RankState): RankOutcome {
  assertValidState(state);
  const tier = getTierConfig(state.tier);
  const before = { ...state };
  const gain = tier.winXp;
  // Barra cheia na 5ª estrela: esta vitória é a "extra" que promove.
  if (isPromotionReady(state)) {
    if (isMaxTier(state.tier)) {
      return { before, after: { ...state }, xpDelta: 0, rawXp: gain, change: 'none', starsDelta: 0, seasonXpGain: gain };
    }
    const next = { tier: (state.tier + 1) as RankTierId, stars: RANKED_CONFIG.promotionStars, xp: 0 };
    return { before, after: next, xpDelta: gain, rawXp: gain, change: 'promotion', starsDelta: 0, seasonXpGain: gain };
  }
  let stars = state.stars;
  let xp = state.xp + gain;
  let change: RankChangeKind = 'none';
  let starsDelta = 0;
  while (xp >= tier.xpPerStar) {
    xp -= tier.xpPerStar;
    stars += 1;
    starsDelta += 1;
    change = 'star-up';
    // 5ª estrela conquistada: barra fica cheia e a próxima vitória promove (o excedente é descartado).
    if (stars >= STARS_PER_TIER) { xp = tier.xpPerStar; break; }
  }
  const after = { tier: state.tier, stars, xp };
  return { before, after, xpDelta: gain, rawXp: gain, change, starsDelta, seasonXpGain: gain };
}

export function applyLoss(state: RankState): RankOutcome {
  assertValidState(state);
  const tier = getTierConfig(state.tier);
  const before = { ...state };
  const penalty = tier.lossXp;
  // Perder com as 5 estrelas completas desfaz a barra cheia: volta a 4 estrelas e a penalidade sai da barra.
  if (state.stars >= STARS_PER_TIER) {
    const after = { tier: state.tier, stars: STARS_PER_TIER - 1, xp: Math.max(0, tier.xpPerStar - penalty) };
    return { before, after, xpDelta: after.xp - tier.xpPerStar, rawXp: -penalty, change: 'star-down', starsDelta: -1, seasonXpGain: 0 };
  }
  let xp = state.xp - penalty;
  if (xp >= 0) {
    const after = { ...state, xp };
    return { before, after, xpDelta: xp - state.xp, rawXp: -penalty, change: 'none', starsDelta: 0, seasonXpGain: 0 };
  }
  // A barra esvaziou: perde uma estrela (ou rebaixa) levando o restante da penalidade para a barra anterior.
  if (state.stars > 1) {
    xp = Math.max(0, tier.xpPerStar + xp);
    const after = { tier: state.tier, stars: state.stars - 1, xp };
    return { before, after, xpDelta: -penalty, rawXp: -penalty, change: 'star-down', starsDelta: -1, seasonXpGain: 0 };
  }
  if (state.tier > RANKED_CONFIG.demotionFloorTier) {
    const lower = getTierConfig(state.tier - 1);
    xp = Math.max(0, lower.xpPerStar + xp);
    const after = { tier: lower.id, stars: RANKED_CONFIG.demotionStars, xp };
    return { before, after, xpDelta: -penalty, rawXp: -penalty, change: 'demotion', starsDelta: 0, seasonXpGain: 0 };
  }
  // Piso absoluto: XP nunca fica negativo.
  const after = { tier: state.tier, stars: 1, xp: 0 };
  return { before, after, xpDelta: -state.xp, rawXp: -penalty, change: 'none', starsDelta: 0, seasonXpGain: 0 };
}

export function applyResult(state: RankState, won: boolean): RankOutcome {
  return won ? applyWin(state) : applyLoss(state);
}

/**
 * Progresso absoluto (monotônico) usado pelo soft reset e pelo pareamento.
 * Cada elo ocupa 5 * xpPerStar; chegar ao fim do elo = pronto para promover.
 */
export function tierBaseScore(tier: number): number {
  let base = 0;
  for (const config of RANK_TIERS) {
    if (config.id >= tier) break;
    base += config.xpPerStar * STARS_PER_TIER;
  }
  return base;
}

export function progressScore(state: RankState): number {
  const config = getTierConfig(state.tier);
  return tierBaseScore(state.tier) + (state.stars - 1) * config.xpPerStar + state.xp;
}

export function stateFromScore(score: number): RankState {
  let tier = RANK_TIERS[0];
  for (const config of RANK_TIERS) if (tierBaseScore(config.id) <= score) tier = config;
  const within = Math.max(0, score - tierBaseScore(tier.id));
  const stars = Math.min(STARS_PER_TIER, Math.floor(within / tier.xpPerStar) + 1);
  const xp = stars >= STARS_PER_TIER ? tier.xpPerStar : within - (stars - 1) * tier.xpPerStar;
  return { tier: tier.id, stars, xp: Math.max(0, Math.min(tier.xpPerStar, xp)) };
}

/** Fração (0..1) da barra de XP exibida. */
export function xpFraction(state: RankState): number {
  return Math.max(0, Math.min(1, state.xp / getTierConfig(state.tier).xpPerStar));
}
