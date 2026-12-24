/**
 * Configuração CENTRAL do PvP ranqueado.
 *
 * Todo valor de balanceamento (XP por estrela, ganho/perda por elo, soft reset,
 * pareamento, temporada) vive aqui. Cliente (exibição) e servidor (cálculo
 * autoritativo) importam este mesmo módulo, então nunca divergem.
 */

export const RANK_TIER_COUNT = 6;
export const STARS_PER_TIER = 5;

export type RankTierId = 1 | 2 | 3 | 4 | 5 | 6;

export type RankTierConfig = {
  id: RankTierId;
  /** Chave estável (usada em assets/presets). */
  key: 'emerald' | 'bronze' | 'silver' | 'gold' | 'platinum' | 'legendary';
  /** Nome exibido. */
  name: string;
  /** XP necessário para encher a barra de UMA estrela neste elo. */
  xpPerStar: number;
  /** XP concedido por vitória ranqueada. */
  winXp: number;
  /** XP removido por derrota ranqueada (escala com o elo). */
  lossXp: number;
};

export const RANK_TIERS: readonly RankTierConfig[] = [
  { id: 1, key: 'emerald', name: 'Esmeralda', xpPerStar: 100, winXp: 50, lossXp: 10 },
  { id: 2, key: 'bronze', name: 'Bronze', xpPerStar: 150, winXp: 55, lossXp: 20 },
  { id: 3, key: 'silver', name: 'Prata', xpPerStar: 225, winXp: 60, lossXp: 35 },
  { id: 4, key: 'gold', name: 'Ouro', xpPerStar: 325, winXp: 65, lossXp: 55 },
  { id: 5, key: 'platinum', name: 'Platina', xpPerStar: 450, winXp: 70, lossXp: 80 },
  { id: 6, key: 'legendary', name: 'Lendário', xpPerStar: 600, winXp: 75, lossXp: 110 },
];

export const RANKED_CONFIG = {
  /** Estado inicial de um jogador novo. */
  initial: { tier: 1 as RankTierId, stars: 1, xp: 0 },
  /** Ao ser promovido, o jogador começa no novo elo com esta quantidade de estrelas. */
  promotionStars: 1,
  /** Menor elo em que uma derrota pode causar rebaixamento (Esmeralda é o piso). */
  demotionFloorTier: 1 as RankTierId,
  /** Ao ser rebaixado, entra no elo anterior com esta quantidade de estrelas (a barra recebe o resto da penalidade). */
  demotionStars: STARS_PER_TIER - 1,
  /** Pareamento. */
  matchmaking: {
    /** Diferença máxima de elo aceita no início da espera. */
    initialTierWindow: 1,
    /** A cada tantos ms de espera, a janela aumenta em 1 elo. */
    widenEveryMs: 15_000,
    /** Intervalo do varredor de fila no servidor. */
    tickMs: 3_000,
  },
  /** Soft reset mensal (ver seasonReset.ts). */
  softReset: {
    /** Fração do "score" de progressão mantida; o resto regride para a âncora. */
    retention: 0.5,
    /** Score âncora (início do elo indicado): quem estiver abaixo não sobe, quem está acima é puxado até ela. */
    anchorTier: 2 as RankTierId,
    /** Elo máximo de partida em uma nova temporada (ninguém começa Lendário). */
    maxStartTier: 4 as RankTierId,
    /** Estrelas máximas ao iniciar no elo teto. */
    maxStartStars: 2,
  },
  season: {
    /** Fuso da virada: UTC, mês calendário. */
    timezone: 'UTC',
  },
  leaderboard: {
    /** Placar exibido: apenas os 10 primeiros (a posição do jogador fora do top 10 aparece em linha separada). */
    top: 10,
    pageSize: 25,
    maxPageSize: 100,
  },
  history: { pageSize: 10, maxPageSize: 50 },
} as const;

export function getTierConfig(tier: number): RankTierConfig {
  const found = RANK_TIERS.find((candidate) => candidate.id === tier);
  if (!found) throw new RangeError(`Elo inválido: ${tier}`);
  return found;
}
