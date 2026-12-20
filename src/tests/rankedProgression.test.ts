import { describe, expect, it } from 'vitest';
import { RANK_TIERS, RANKED_CONFIG, STARS_PER_TIER, getTierConfig } from '../ranked/rankConfig';
import { applyLoss, applyWin, initialRankState, isPromotionReady, progressScore, stateFromScore, type RankState } from '../ranked/rankProgression';
import { nextSeasonKey, seasonBounds, seasonKeyFor, softResetState } from '../ranked/seasonReset';
import { pickRankedPair, tierWindow } from '../ranked/matchmaking';

const st = (tier: number, stars: number, xp: number): RankState => ({ tier: tier as RankState['tier'], stars, xp });

describe('configuração central de ranqueado', () => {
  it('tem 6 elos com XP/penalidades crescentes', () => {
    expect(RANK_TIERS.map((t) => t.key)).toEqual(['emerald', 'bronze', 'silver', 'gold', 'platinum', 'legendary']);
    for (let i = 1; i < RANK_TIERS.length; i++) {
      expect(RANK_TIERS[i].xpPerStar).toBeGreaterThan(RANK_TIERS[i - 1].xpPerStar);
      expect(RANK_TIERS[i].lossXp).toBeGreaterThan(RANK_TIERS[i - 1].lossXp);
    }
  });
});

describe('vitória ranqueada', () => {
  it('concede o XP do elo', () => {
    const out = applyWin(initialRankState());
    expect(out.after).toEqual({ tier: 1, stars: 1, xp: getTierConfig(1).winXp });
    expect(out.xpDelta).toBe(getTierConfig(1).winXp);
  });
  it('barra completa vira 1 estrela e leva o excedente', () => {
    const out = applyWin(st(1, 1, 80)); // 80 + 50 = 130 -> 1 estrela, 30 xp
    expect(out.after).toEqual({ tier: 1, stars: 2, xp: 30 });
    expect(out.change).toBe('star-up');
    expect(out.starsDelta).toBe(1);
  });
  it('ao completar a 5ª estrela a barra fica cheia e exige UMA vitória extra para promover', () => {
    const reached = applyWin(st(1, 4, 80));
    expect(reached.after).toEqual({ tier: 1, stars: 5, xp: 100 });
    expect(reached.change).toBe('star-up');
    expect(isPromotionReady(reached.after)).toBe(true);
    const promoted = applyWin(reached.after);
    expect(promoted.change).toBe('promotion');
    expect(promoted.after.tier).toBe(2);
  });
  it('promoção começa o novo elo com 1 estrela e barra vazia', () => {
    const out = applyWin(st(3, 5, getTierConfig(3).xpPerStar));
    expect(out.after).toEqual({ tier: 4, stars: RANKED_CONFIG.promotionStars, xp: 0 });
  });
  it('Lendário com 5 estrelas não promove além do teto', () => {
    const top = st(6, 5, getTierConfig(6).xpPerStar);
    const out = applyWin(top);
    expect(out.after).toEqual(top);
    expect(out.seasonXpGain).toBe(getTierConfig(6).winXp);
  });
  it('o XP por estrela aumenta nos elos altos (mais vitórias por estrela)', () => {
    const winsNeeded = (tier: number) => Math.ceil(getTierConfig(tier).xpPerStar / getTierConfig(tier).winXp);
    expect(winsNeeded(6)).toBeGreaterThan(winsNeeded(1));
  });
});

describe('derrota ranqueada', () => {
  it('remove XP conforme o elo', () => {
    expect(applyLoss(st(3, 2, 100)).after.xp).toBe(100 - getTierConfig(3).lossXp);
    expect(getTierConfig(6).lossXp).toBeGreaterThan(getTierConfig(2).lossXp);
  });
  it('perde estrela quando a barra esvazia, levando o restante da penalidade', () => {
    const out = applyLoss(st(2, 3, 5)); // 5 - 20 = -15 -> 2 estrelas, 150-15
    expect(out.after).toEqual({ tier: 2, stars: 2, xp: 135 });
    expect(out.change).toBe('star-down');
  });
  it('rebaixa de elo quando está na 1ª estrela sem XP suficiente', () => {
    const out = applyLoss(st(3, 1, 10)); // -25 -> Bronze 4 estrelas
    expect(out.change).toBe('demotion');
    expect(out.after.tier).toBe(2);
    expect(out.after.stars).toBe(RANKED_CONFIG.demotionStars);
    expect(out.after.xp).toBe(getTierConfig(2).xpPerStar - 25);
  });
  it('perder com 5 estrelas cheias desce para 4 estrelas', () => {
    const out = applyLoss(st(2, 5, getTierConfig(2).xpPerStar));
    expect(out.after.stars).toBe(4);
    expect(out.after.xp).toBe(getTierConfig(2).xpPerStar - getTierConfig(2).lossXp);
    expect(out.change).toBe('star-down');
  });
  it('XP nunca fica negativo e o piso é Esmeralda 1 estrela', () => {
    const out = applyLoss(st(1, 1, 3));
    expect(out.after).toEqual({ tier: 1, stars: 1, xp: 0 });
    expect(out.xpDelta).toBe(-3);
    let state = st(1, 1, 0);
    for (let i = 0; i < 20; i++) state = applyLoss(state).after;
    expect(state).toEqual({ tier: 1, stars: 1, xp: 0 });
  });
  it('sequências aleatórias mantêm o estado sempre válido', () => {
    let seed = 7;
    const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    let state = initialRankState();
    for (let i = 0; i < 5000; i++) {
      state = (rand() < 0.5 ? applyWin(state) : applyLoss(state)).after;
      const cfg = getTierConfig(state.tier);
      expect(state.xp).toBeGreaterThanOrEqual(0);
      expect(state.xp).toBeLessThanOrEqual(cfg.xpPerStar);
      expect(state.stars).toBeGreaterThanOrEqual(1);
      expect(state.stars).toBeLessThanOrEqual(STARS_PER_TIER);
    }
  });
});

describe('soft reset e temporadas', () => {
  it('score é monotônico e reversível', () => {
    expect(progressScore(st(2, 1, 0))).toBeGreaterThan(progressScore(st(1, 5, 100)) - 1);
    for (const s of [st(1, 1, 0), st(2, 3, 40), st(4, 2, 100)]) expect(stateFromScore(progressScore(s))).toEqual(s);
  });
  it('mantém a ordem relativa, comprime e não zera todos', () => {
    const states = [st(1, 1, 0), st(2, 2, 10), st(3, 4, 50), st(4, 5, 325), st(5, 3, 200), st(6, 5, 600)];
    const resets = states.map(softResetState);
    for (let i = 1; i < resets.length; i++) expect(progressScore(resets[i])).toBeGreaterThanOrEqual(progressScore(resets[i - 1]));
    expect(new Set(resets.map((r) => r.tier)).size).toBeGreaterThan(1);
    expect(progressScore(resets[5])).toBeLessThan(progressScore(states[5]));
    for (const r of resets) { expect(r.xp).toBe(0); expect(r.stars).toBeLessThan(STARS_PER_TIER); }
  });
  it('ninguém começa acima do teto; quem estava abaixo da âncora não sobe', () => {
    const legendary = softResetState(st(6, 5, 600));
    expect(legendary.tier).toBeLessThanOrEqual(RANKED_CONFIG.softReset.maxStartTier);
    expect(softResetState(st(1, 1, 50))).toEqual({ tier: 1, stars: 1, xp: 0 });
  });
  it('chaves e limites mensais (UTC)', () => {
    expect(seasonKeyFor(new Date('2026-12-31T23:59:59Z'))).toBe('2026-12');
    expect(nextSeasonKey('2026-12')).toBe('2027-01');
    expect(seasonBounds('2026-02').endsAt.toISOString()).toBe('2026-03-01T00:00:00.000Z');
    expect(() => seasonBounds('2026-13')).toThrow();
  });
});

describe('pareamento ranqueado', () => {
  it('pareia elos próximos e nunca o mesmo usuário', () => {
    const now = 1_000_000;
    const q = [{ userId: 'a', tier: 1, joinedAt: now }, { userId: 'b', tier: 6, joinedAt: now }, { userId: 'a', tier: 1, joinedAt: now }];
    expect(pickRankedPair(q, now)).toBeNull();
    const pair = pickRankedPair([...q, { userId: 'c', tier: 2, joinedAt: now }], now);
    expect(pair?.map((p) => p.userId).sort()).toEqual(['a', 'c']);
  });
  it('a janela alarga com a espera', () => {
    const q = [{ userId: 'a', tier: 1, joinedAt: 0 }, { userId: 'b', tier: 5, joinedAt: 0 }];
    expect(pickRankedPair(q, 1000)).toBeNull();
    const later = RANKED_CONFIG.matchmaking.widenEveryMs * 3;
    expect(tierWindow(later)).toBe(RANKED_CONFIG.matchmaking.initialTierWindow + 3);
    expect(pickRankedPair(q, RANKED_CONFIG.matchmaking.widenEveryMs * 2)).toBeNull();
    expect(pickRankedPair(q, RANKED_CONFIG.matchmaking.widenEveryMs * 3)).not.toBeNull();
  });
});
