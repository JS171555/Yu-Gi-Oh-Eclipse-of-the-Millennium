import { RANKED_CONFIG } from './rankConfig';

export type RankedQueueEntry = { userId: string; tier: number; joinedAt: number };

export function tierWindow(waitedMs: number): number {
  const { initialTierWindow, widenEveryMs } = RANKED_CONFIG.matchmaking;
  return initialTierWindow + Math.floor(Math.max(0, waitedMs) / widenEveryMs);
}

/**
 * Escolhe o próximo par: percorre a fila do mais antigo para o mais novo (FIFO justo) e
 * pareia com o candidato de elo mais próximo dentro da janela de AMBOS (a janela cresce com a espera).
 * Nunca pareia o mesmo usuário consigo mesmo.
 */
export function pickRankedPair<T extends RankedQueueEntry>(queue: readonly T[], now: number): [T, T] | null {
  const ordered = [...queue].sort((a, b) => a.joinedAt - b.joinedAt);
  for (const first of ordered) {
    let best: T | null = null;
    for (const other of ordered) {
      if (other === first || other.userId === first.userId) continue;
      const gap = Math.abs(other.tier - first.tier);
      if (gap > tierWindow(now - first.joinedAt) || gap > tierWindow(now - other.joinedAt)) continue;
      if (!best || gap < Math.abs(best.tier - first.tier)) best = other;
    }
    if (best) return [first, best];
  }
  return null;
}
