import type { GameEvent } from '../types/game';

/**
 * Fake Trap: ao cancelar um ataque, a armadilha é revelada e exibida ampliada no centro do campo
 * (ver `TrapActivationCinematic` em Arena.tsx). O ataque cancelado não executa a animação de ataque.
 */
export type FakeTrapEvent = Extract<GameEvent, { type: 'trap' }>;

/** Evento da Fake Trap que anulou o ataque, se houver. */
export function fakeTrapActivation(events: readonly GameEvent[]): FakeTrapEvent | null {
  return events.find((event): event is FakeTrapEvent => event.type === 'trap' && event.effect === 'cancel-attack') ?? null;
}

/** Verdadeiro quando o ataque dos eventos foi anulado por uma armadilha: o visual normal de ataque não deve tocar. */
export function attackCanceledByTrap(events: readonly GameEvent[]): boolean {
  return fakeTrapActivation(events) !== null;
}
