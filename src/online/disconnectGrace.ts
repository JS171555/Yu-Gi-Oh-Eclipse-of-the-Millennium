export type OnlineSeat = 'player' | 'opponent';
export type DisconnectLedger = Partial<Record<OnlineSeat, number>>;

/** Retorna o primeiro prazo de expiração entre os participantes desconectados. */
export function nextDisconnectDeadline(disconnectedAt: DisconnectLedger, graceMs: number): number | null {
  const timestamps = Object.values(disconnectedAt).filter((value): value is number => typeof value === 'number');
  if (timestamps.length === 0) return null;
  return Math.min(...timestamps) + graceMs;
}

/** Diz se pelo menos um participante excedeu sua própria janela de reconexão. */
export function hasExpiredDisconnect(disconnectedAt: DisconnectLedger, now: number, graceMs: number): boolean {
  return Object.values(disconnectedAt).some((timestamp) => typeof timestamp === 'number' && now - timestamp >= graceMs);
}
