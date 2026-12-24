import type { GameAction, GameState } from '../types/game';

export const ONLINE_PROTOCOL_VERSION = 'eclipse-pvp-v1';
export const MAX_MESSAGE_BYTES = 64 * 1024;

export type QueueMessage = {
  type: 'queue.join';
  protocol: typeof ONLINE_PROTOCOL_VERSION;
  playerId: string;
  displayName: string;
  deck: number[];
  /**
   * 'ranked' entra na fila ranqueada. Nesse modo `playerId` é IGNORADO: a identidade vem do
   * `accessToken` (JWT do Supabase) validado no servidor. Ausente = PvP normal (comportamento original).
   */
  mode?: 'normal' | 'ranked';
  accessToken?: string;
};
export type RankedResultMessage = {
  type: 'ranked.result';
  matchId: string;
  outcome: 'win' | 'loss';
  /** 'recorded' = XP aplicado; 'void' = partida sem pontuação; demais = não foi possível registrar. */
  status: 'recorded' | 'duplicate' | 'void' | 'unavailable' | 'conflict' | 'season_mismatch' | 'unknown_profile';
  before?: { tier: number; stars: number; xp: number };
  after?: { tier: number; stars: number; xp: number };
  xpDelta?: number;
  change?: 'star-up' | 'star-down' | 'promotion' | 'demotion' | 'none';
};
/**
 * Desafio direto 1v1 entre amigos. A identidade vem do `accessToken` (JWT validado no servidor) e os
 * participantes/estado do convite são conferidos no banco; o cliente só informa o id do convite.
 */
export type ChallengeJoinMessage = {
  type: 'challenge.join';
  protocol: typeof ONLINE_PROTOCOL_VERSION;
  inviteId: string;
  accessToken: string;
  deck: number[];
};
export type CancelQueueMessage = { type: 'queue.cancel' };
export type LeaveSessionMessage = { type: 'session.leave' };
export type RematchMessage = { type: 'duel.rematch' };
export type ActionMessage = {
  type: 'duel.action';
  actionId: string;
  baseRevision: number;
  action: GameAction;
};
export type PingMessage = { type: 'ping'; t?: number };
export type ResumeMessage = { type: 'session.resume'; roomId: string; resumeToken: string };
export type ClientMessage = QueueMessage | ChallengeJoinMessage | CancelQueueMessage | LeaveSessionMessage | RematchMessage | ActionMessage | ResumeMessage | PingMessage;

export type ServerMessage =
  | { type: 'queue.waiting'; playerId: string; queuePosition: number }
  | { type: 'duel.found'; roomId: string; seat: 'player' | 'opponent'; opponentName: string; resumeToken: string; revision: number; state: GameState; ranked?: boolean }
  | RankedResultMessage
  | { type: 'duel.snapshot'; roomId: string; revision: number; state: GameState; events: GameState extends never ? never : unknown[] }
  | { type: 'duel.rejected'; actionId?: string; code: string; message: string; revision: number }
  | { type: 'duel.peer'; status: 'connected' | 'disconnected' | 'reconnected'; graceMs?: number }
  | { type: 'duel.peer'; status: 'left'; graceMs?: number }
  | { type: 'duel.rematch'; status: 'waiting' | 'starting'; acceptedCount: number; acceptedByMe: boolean }
  | { type: 'duel.result'; winner: 'player' | 'opponent'; reason: string; revision: number }
  | { type: 'pong'; t?: number }
  | { type: 'error'; code: string; message: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseClientMessage(raw: string): ClientMessage | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const message = value as Record<string, unknown>;
    if (typeof message.type !== 'string') return null;
    if (message.type === 'ping') return typeof message.t === 'number' ? { type: 'ping', t: message.t } : { type: 'ping' };
    if (message.type === 'queue.cancel') return { type: 'queue.cancel' };
    if (message.type === 'session.leave') return { type: 'session.leave' };
    if (message.type === 'duel.rematch') return { type: 'duel.rematch' };
    if (message.type === 'session.resume' && typeof message.roomId === 'string' && typeof message.resumeToken === 'string') {
      return { type: 'session.resume', roomId: message.roomId, resumeToken: message.resumeToken };
    }
    if (message.type === 'challenge.join' && message.protocol === ONLINE_PROTOCOL_VERSION && typeof message.inviteId === 'string' && UUID_RE.test(message.inviteId)
      && typeof message.accessToken === 'string' && message.accessToken.length > 0 && message.accessToken.length <= 4096 && Array.isArray(message.deck)) {
      return { type: 'challenge.join', protocol: ONLINE_PROTOCOL_VERSION, inviteId: message.inviteId.toLowerCase(), accessToken: message.accessToken, deck: message.deck.filter((id): id is number => Number.isInteger(id)) };
    }
    if (message.type === 'queue.join' && message.protocol === ONLINE_PROTOCOL_VERSION && typeof message.playerId === 'string' && typeof message.displayName === 'string' && Array.isArray(message.deck)) {
      const deck = message.deck.filter((id): id is number => Number.isInteger(id));
      const base = { type: 'queue.join' as const, protocol: ONLINE_PROTOCOL_VERSION as typeof ONLINE_PROTOCOL_VERSION, playerId: message.playerId.slice(0, 80), displayName: message.displayName.slice(0, 40), deck };
      if (message.mode === 'ranked') {
        if (typeof message.accessToken !== 'string' || message.accessToken.length === 0 || message.accessToken.length > 4096) return null;
        return { ...base, mode: 'ranked', accessToken: message.accessToken };
      }
      return base;
    }
    if (message.type === 'duel.action' && typeof message.actionId === 'string' && typeof message.baseRevision === 'number' && Number.isInteger(message.baseRevision) && message.action && typeof message.action === 'object') {
      return { type: 'duel.action', actionId: message.actionId.slice(0, 80), baseRevision: message.baseRevision, action: message.action as GameAction };
    }
    return null;
  } catch {
    return null;
  }
}

export function redactForSeat(state: GameState, seat: 'player' | 'opponent'): GameState {
  const swapped = structuredClone(state);
  const hideOpponentSecrets = (): void => {
    const opponent = swapped.players.opponent;
    opponent.hand = [];
    opponent.deck = [];
    opponent.monsters = opponent.monsters.map((monster) => monster?.faceDown ? { ...monster, cardId: 0, equipCardIds: [] } : monster);
    opponent.spells = opponent.spells.map((spell) => spell?.faceDown ? { ...spell, cardId: 0 } : spell);
  };
  if (seat === 'player') {
    hideOpponentSecrets();
    return swapped;
  }
  swapped.players = { player: { ...swapped.players.opponent, id: 'player' }, opponent: { ...swapped.players.player, id: 'opponent' } };
  swapped.stats = { player: swapped.stats.opponent, opponent: swapped.stats.player };
  swapped.active = state.active === 'opponent' ? 'player' : 'opponent';
  swapped.winner = state.winner === 'opponent' ? 'player' : state.winner === 'player' ? 'opponent' : null;
  hideOpponentSecrets();
  return swapped;
}
