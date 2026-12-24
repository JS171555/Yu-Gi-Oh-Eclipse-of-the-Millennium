import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { applyAction, createGame } from '../src/engine/gameEngine.ts';
import { validateDeck } from '../src/engine/deckManager.ts';
import type { GameAction, GameEvent, GameState } from '../src/types/game.ts';
import { ONLINE_PROTOCOL_VERSION, parseClientMessage, redactForSeat, type ClientMessage, type ServerMessage } from '../src/online/protocol.ts';
import { hasExpiredDisconnect, nextDisconnectDeadline } from '../src/online/disconnectGrace.ts';
import { pickRankedPair } from '../src/ranked/matchmaking.ts';
import { RANKED_CONFIG } from '../src/ranked/rankConfig.ts';
import { createRankedRuntimeFromEnv, sanitizeDisplayName, type RankedRuntime } from './ranked/runtime.ts';

const PORT = Number(process.env.PVP_PORT ?? process.env.PORT ?? 8787);
const HOST = process.env.PVP_HOST ?? '0.0.0.0';
export const GRACE_MS = Number(process.env.PVP_GRACE_MS ?? 120_000);
const HEARTBEAT_MS = Number(process.env.PVP_HEARTBEAT_MS ?? 15_000);
/** Sala terminada (com vencedor) e sem ninguém conectado é descartada após este prazo. */
const FINISHED_ROOM_TTL_MS = 10 * 60_000;

type Seat = 'player' | 'opponent';
type Participant = { playerId: string; displayName: string; deck: number[]; socket: WebSocket | null; resumeToken: string; lastActionIds: Set<string>; rematchAccepted: boolean };
type RankedInfo = { userIds: Record<Seat, string>; settled: boolean; results: Partial<Record<Seat, ServerMessage>> };
type Room = { id: string; players: Record<Seat, Participant>; state: GameState; revision: number; disconnectedAt: Partial<Record<Seat, number>>; timer?: NodeJS.Timeout; closed?: boolean; ranked?: RankedInfo };
/** Participante da fila ranqueada: identidade vem do JWT verificado, nunca do cliente. */
type RankedParticipant = Participant & { userId: string; tier: number; joinedAt: number };
const alive = new WeakMap<WebSocket, boolean>();
const queue: Participant[] = [];
const rankedQueue: RankedParticipant[] = [];
/** Contas com partida ranqueada em andamento ou na fila (impede duas sessões/ jogar contra si mesmo). */
const activeRankedUsers = new Set<string>();
const pendingRanked = new WeakSet<WebSocket>();
/** Salas diretas (desafio entre amigos) aguardando os dois jogadores: inviteId -> quem já chegou. */
type ChallengeSlot = { userId: string; role: 'challenger' | 'challenged'; participant: Participant };
type ChallengeWait = { slots: Map<string, ChallengeSlot>; timer: NodeJS.Timeout; starting: boolean };
const challengeWaits = new Map<string, ChallengeWait>();
const challengeOf = new WeakMap<Participant, string>();
/** Quanto tempo o primeiro a chegar espera o amigo conectar (o convite aceito vale 120 s no banco). */
export const CHALLENGE_JOIN_WAIT_MS = Number(process.env.PVP_CHALLENGE_WAIT_MS ?? 100_000);
let ranked: RankedRuntime | null = null;
const rooms = new Map<string, Room>();
const sockets = new Map<WebSocket, { participant: Participant; room?: Room; seat?: Seat }>();

function send(socket: WebSocket | null, message: ServerMessage): void {
  if (!socket || socket.readyState !== WebSocket.OPEN) return;
  try { socket.send(JSON.stringify(message)); } catch (cause) { console.error('[pvp] falha ao enviar', cause); }
}
function error(socket: WebSocket, code: string, message: string): void { send(socket, { type: 'error', code, message }); }
function validIdentity(value: string): boolean { return /^[a-zA-Z0-9:_-]{1,80}$/.test(value); }
function validDeck(deck: number[]): string | null {
  try {
    const errors = validateDeck(deck, { requireSupported: true });
    return errors.length ? errors[0] : null;
  } catch { return 'Deck contém uma carta inválida'; }
}
function remapEvents(events: GameEvent[], seat: Seat): GameEvent[] {
  if (seat === 'player') return events;
  return events.map((event) => {
    if ('player' in event && (event.player === 'player' || event.player === 'opponent')) return { ...event, player: event.player === 'player' ? 'opponent' : 'player' } as GameEvent;
    if ('attacker' in event && (event.attacker === 'player' || event.attacker === 'opponent')) return { ...event, attacker: event.attacker === 'player' ? 'opponent' : 'player' } as GameEvent;
    return event;
  });
}
/** Esconde do destinatário o id das cartas que o oponente comprou ou baixou virada para baixo. */
function redactEvents(events: GameEvent[]): GameEvent[] {
  return events.map((event) => {
    if (event.type === 'draw' && event.player === 'opponent') return { ...event, cardId: 0 };
    if (event.type === 'summon' && event.player === 'opponent' && event.faceDown) return { ...event, cardId: 0 };
    return event;
  });
}
function snapshot(room: Room, seat: Seat, events: GameEvent[] = []): ServerMessage {
  return { type: 'duel.snapshot', roomId: room.id, revision: room.revision, state: redactForSeat(room.state, seat), events: redactEvents(remapEvents(events, seat)) };
}
function broadcast(room: Room, messageFactory: (seat: Seat) => ServerMessage): void {
  for (const seat of ['player', 'opponent'] as Seat[]) send(room.players[seat].socket, messageFactory(seat));
}
function scheduleRoomExpiry(room: Room): void {
  if (room.timer) clearTimeout(room.timer);
  room.timer = undefined;
  const deadline = nextDisconnectDeadline(room.disconnectedAt, GRACE_MS);
  if (deadline === null) return;
  room.timer = setTimeout(() => {
    room.timer = undefined;
    if (hasExpiredDisconnect(room.disconnectedAt, Date.now(), GRACE_MS)) {
      if (room.ranked && !room.state.winner) {
        // Abandono: quem não voltou dentro da janela de reconexão perde; se ninguém voltou, a partida é anulada.
        const now = Date.now();
        const gone = (['player', 'opponent'] as Seat[]).filter((seat) => room.disconnectedAt[seat] !== undefined && now - (room.disconnectedAt[seat] as number) >= GRACE_MS);
        settleRanked(room, gone.length === 1 ? (gone[0] === 'player' ? 'opponent' : 'player') : null, 'forfeit-disconnect');
      }
      closeRoom(room);
    }
    else scheduleRoomExpiry(room);
  }, Math.max(0, deadline - Date.now()));
}
/** Encerra a sala, avisa quem ainda está conectado e libera todos os recursos. */
function closeRoom(room: Room, exceptSocket?: WebSocket): void {
  if (room.closed) return;
  room.closed = true;
  if (room.timer) clearTimeout(room.timer);
  room.timer = undefined;
  for (const participant of Object.values(room.players)) {
    if (participant.socket && participant.socket !== exceptSocket) {
      send(participant.socket, { type: 'duel.peer', status: 'left' });
      sockets.delete(participant.socket);
    }
    participant.socket = null;
  }
  if (room.ranked) { releaseRankedUsers(room.ranked); }
  rooms.delete(room.id);
}
function releaseRankedUsers(info: RankedInfo): void {
  activeRankedUsers.delete(info.userIds.player);
  activeRankedUsers.delete(info.userIds.opponent);
}
function startRoom(a: Participant, b: Participant, rankedUsers?: { player: string; opponent: string }): void {
  const room: Room = {
    id: randomUUID(),
    players: { player: a, opponent: b },
    state: createGame({ seed: Math.floor(Math.random() * 0xffffffff), playerDeck: a.deck, opponentDeck: b.deck, duelistId: 1, playerName: a.displayName, opponentName: b.displayName }).state,
    revision: 1,
    disconnectedAt: {},
    ...(rankedUsers ? { ranked: { userIds: rankedUsers, settled: false, results: {} } } : {}),
  };
  rooms.set(room.id, room);
  const flag = rankedUsers ? { ranked: true } : {};
  sockets.forEach((entry, socket) => {
    if (entry.participant === a) { entry.room = room; entry.seat = 'player'; send(socket, { type: 'duel.found', roomId: room.id, seat: 'player', opponentName: b.displayName, resumeToken: a.resumeToken, revision: room.revision, state: redactForSeat(room.state, 'player'), ...flag }); }
    if (entry.participant === b) { entry.room = room; entry.seat = 'opponent'; send(socket, { type: 'duel.found', roomId: room.id, seat: 'opponent', opponentName: a.displayName, resumeToken: b.resumeToken, revision: room.revision, state: redactForSeat(room.state, 'opponent'), ...flag }); }
  });
}
function matchQueue(): void {
  while (queue.length >= 2) {
    const a = queue.shift() as Participant;
    const b = queue.shift() as Participant;
    startRoom(a, b);
  }
}
function matchRanked(): void {
  for (;;) {
    const pair = pickRankedPair(rankedQueue, Date.now());
    if (!pair) return;
    const [a, b] = pair;
    rankedQueue.splice(rankedQueue.indexOf(a), 1);
    rankedQueue.splice(rankedQueue.indexOf(b), 1);
    startRoom(a, b, { player: a.userId, opponent: b.userId });
  }
}
const SETTLE_RETRY_MS = [1_000, 3_000, 10_000, 30_000, 60_000];
/**
 * Registra o resultado ranqueado UMA vez por sala (winnerSeat null = partida anulada).
 * Quem decide é o servidor (estado autoritativo do duelo); o cliente nunca envia resultado.
 * O match_id (= id da sala) é chave única no banco, então repetir a chamada é seguro.
 */
function settleRanked(room: Room, winnerSeat: Seat | null, reason: string): void {
  const info = room.ranked;
  if (!info || info.settled) return;
  info.settled = true;
  releaseRankedUsers(info);
  // A sala pode ser fechada (e os sockets zerados) antes do banco responder: guarda os sockets de agora.
  const seatSockets: Record<Seat, WebSocket | null> = { player: room.players.player.socket, opponent: room.players.opponent.socket };
  const deliver = (seat: Seat, message: ServerMessage): void => { info.results[seat] = message; send(room.players[seat].socket ?? seatSockets[seat], message); };
  if (!winnerSeat || !ranked) {
    for (const seat of ['player', 'opponent'] as Seat[]) deliver(seat, { type: 'ranked.result', matchId: room.id, outcome: seat === winnerSeat ? 'win' : 'loss', status: winnerSeat ? 'unavailable' : 'void' });
    return;
  }
  const loserSeat: Seat = winnerSeat === 'player' ? 'opponent' : 'player';
  const runtime = ranked;
  const attempt = async (n: number): Promise<void> => {
    try {
      const result = await runtime.settle({ matchId: room.id, winnerId: info.userIds[winnerSeat], loserId: info.userIds[loserSeat], reason });
      if (result.status === 'unavailable' && n < SETTLE_RETRY_MS.length) { setTimeout(() => { void attempt(n + 1); }, SETTLE_RETRY_MS[n]).unref(); return; }
      const mk = (seat: Seat): ServerMessage => {
        const outcome = seat === winnerSeat ? result.winner : result.loser;
        return { type: 'ranked.result', matchId: room.id, outcome: seat === winnerSeat ? 'win' : 'loss', status: result.status, ...(outcome ? { before: outcome.before, after: outcome.after, xpDelta: outcome.xpDelta, change: outcome.change } : {}) };
      };
      deliver('player', mk('player'));
      deliver('opponent', mk('opponent'));
    } catch (cause) {
      console.error('[ranked] falha ao registrar resultado', room.id, cause);
      if (n < SETTLE_RETRY_MS.length) setTimeout(() => { void attempt(n + 1); }, SETTLE_RETRY_MS[n]).unref();
      else for (const seat of ['player', 'opponent'] as Seat[]) deliver(seat, { type: 'ranked.result', matchId: room.id, outcome: seat === winnerSeat ? 'win' : 'loss', status: 'unavailable' });
    }
  };
  void attempt(0);
}
async function joinRanked(socket: WebSocket, message: Extract<ClientMessage, { type: 'queue.join' }>): Promise<void> {
  if (sockets.has(socket) || pendingRanked.has(socket)) return error(socket, 'ALREADY_QUEUED', 'Você já está na fila ou em um duelo');
  if (!ranked) return error(socket, 'RANKED_UNAVAILABLE', 'O PvP ranqueado não está disponível neste servidor');
  if (!message.displayName.trim()) return error(socket, 'INVALID_IDENTITY', 'Identidade inválida');
  const deckError = validDeck(message.deck);
  if (deckError) return error(socket, 'INVALID_DECK', deckError);
  pendingRanked.add(socket);
  try {
    const auth = await ranked.authenticate(message.accessToken ?? '', message.displayName);
    if (!auth.ok) return error(socket, auth.code, auth.message);
    // Reavalia após o await: o socket pode ter fechado ou entrado em outra fila.
    if (socket.readyState !== WebSocket.OPEN || sockets.has(socket)) return;
    if (activeRankedUsers.has(auth.userId)) return error(socket, 'ALREADY_QUEUED', 'Sua conta já está em uma fila ou partida ranqueada');
    activeRankedUsers.add(auth.userId);
    const participant: RankedParticipant = { playerId: `ranked-${auth.userId}`, displayName: auth.displayName, deck: [...message.deck], socket, resumeToken: randomUUID(), lastActionIds: new Set(), rematchAccepted: false, userId: auth.userId, tier: auth.tier, joinedAt: Date.now() };
    rankedQueue.push(participant);
    sockets.set(socket, { participant });
    send(socket, { type: 'queue.waiting', playerId: participant.playerId, queuePosition: rankedQueue.length });
    matchRanked();
  } finally { pendingRanked.delete(socket); }
}
function join(socket: WebSocket, message: Extract<ClientMessage, { type: 'queue.join' }>): void {
  if (message.mode === 'ranked') { void joinRanked(socket, message).catch((cause) => { console.error('[ranked] erro ao entrar na fila', cause); error(socket, 'SERVER_ERROR', 'Erro interno ao processar a mensagem'); }); return; }
  if (sockets.has(socket)) return error(socket, 'ALREADY_QUEUED', 'Você já está na fila ou em um duelo');
  if (!validIdentity(message.playerId) || !message.displayName.trim()) return error(socket, 'INVALID_IDENTITY', 'Identidade inválida');
  const deckError = validDeck(message.deck);
  if (deckError) return error(socket, 'INVALID_DECK', deckError);
  const participant: Participant = { playerId: message.playerId, displayName: message.displayName.trim(), deck: [...message.deck], socket, resumeToken: randomUUID(), lastActionIds: new Set(), rematchAccepted: false };
  queue.push(participant);
  sockets.set(socket, { participant });
  send(socket, { type: 'queue.waiting', playerId: participant.playerId, queuePosition: queue.length });
  matchQueue();
}
function removeFromChallenge(participant: Participant): void {
  const inviteId = challengeOf.get(participant);
  if (!inviteId) return;
  challengeOf.delete(participant);
  const wait = challengeWaits.get(inviteId);
  if (!wait) return;
  for (const [userId, slot] of wait.slots) if (slot.participant === participant) wait.slots.delete(userId);
  if (wait.slots.size === 0 && !wait.starting) { clearTimeout(wait.timer); challengeWaits.delete(inviteId); }
}
const CHALLENGE_ERRORS: Record<string, [string, string]> = {
  not_found: ['CHALLENGE_NOT_FOUND', 'Convite não encontrado'],
  pending: ['CHALLENGE_NOT_ACCEPTED', 'O convite ainda não foi aceito'],
  declined: ['CHALLENGE_DECLINED', 'O convite foi recusado'],
  cancelled: ['CHALLENGE_CANCELLED', 'O convite foi cancelado'],
  expired: ['CHALLENGE_EXPIRED', 'O convite expirou'],
  started: ['CHALLENGE_STARTED', 'Este duelo já foi iniciado'],
};
/**
 * Entra na sala direta de um desafio. Tudo que importa vem do servidor: a identidade, de um JWT verificado;
 * os participantes e o estado "aceito", do banco. Quando os dois chegam, o convite é consumido (atômico) e o
 * duelo usa o mesmo motor e a mesma validação de deck do PvP normal — sem tocar na fila nem no ranqueado.
 */
async function joinChallenge(socket: WebSocket, message: Extract<ClientMessage, { type: 'challenge.join' }>): Promise<void> {
  if (sockets.has(socket) || pendingRanked.has(socket)) return error(socket, 'ALREADY_QUEUED', 'Você já está na fila ou em um duelo');
  const challenge = ranked?.challenge;
  if (!challenge) return error(socket, 'CHALLENGE_UNAVAILABLE', 'Desafios entre amigos não estão disponíveis neste servidor');
  const deckError = validDeck(message.deck);
  if (deckError) return error(socket, 'INVALID_DECK', deckError);
  pendingRanked.add(socket);
  try {
    const auth = await challenge.verify(message.accessToken);
    if (!auth.ok) return error(socket, auth.code, auth.message);
    const info = await challenge.lookup(message.inviteId, auth.userId);
    if (info.status !== 'accepted' || !info.role) { const [code, text] = CHALLENGE_ERRORS[info.status] ?? CHALLENGE_ERRORS.not_found; return error(socket, code, text); }
    // Reavalia após os awaits: o socket pode ter fechado ou entrado em outra sessão.
    if (socket.readyState !== WebSocket.OPEN || sockets.has(socket)) return;
    let wait = challengeWaits.get(message.inviteId);
    if (wait?.slots.has(auth.userId)) return error(socket, 'ALREADY_QUEUED', 'Você já está aguardando este duelo em outra conexão');
    if (wait?.starting) return error(socket, 'CHALLENGE_STARTED', 'Este duelo já foi iniciado');
    const participant: Participant = { playerId: `challenge-${auth.userId}`, displayName: sanitizeDisplayName(info.ownName ?? message.inviteId.slice(0, 6)), deck: [...message.deck], socket, resumeToken: randomUUID(), lastActionIds: new Set(), rematchAccepted: false };
    if (!wait) {
      const created: ChallengeWait = { slots: new Map(), starting: false, timer: setTimeout(() => expireChallenge(message.inviteId), CHALLENGE_JOIN_WAIT_MS) };
      created.timer.unref();
      challengeWaits.set(message.inviteId, created);
      wait = created;
    }
    wait.slots.set(auth.userId, { userId: auth.userId, role: info.role, participant });
    challengeOf.set(participant, message.inviteId);
    sockets.set(socket, { participant });
    send(socket, { type: 'queue.waiting', playerId: participant.playerId, queuePosition: wait.slots.size });
    if (wait.slots.size < 2) return;
    wait.starting = true;
    const slots = [...wait.slots.values()];
    const started = await challenge.start(message.inviteId).catch(() => false);
    clearTimeout(wait.timer);
    challengeWaits.delete(message.inviteId);
    for (const slot of slots) challengeOf.delete(slot.participant);
    const challenger = slots.find((slot) => slot.role === 'challenger');
    const challenged = slots.find((slot) => slot.role === 'challenged');
    const sockOpen = (slot?: ChallengeSlot): boolean => !!slot && slot.participant.socket?.readyState === WebSocket.OPEN;
    if (!started || !challenger || !challenged || !sockOpen(challenger) || !sockOpen(challenged)) {
      for (const slot of slots) {
        const s = slot.participant.socket;
        if (s) { sockets.delete(s); error(s, started ? 'CHALLENGE_PEER_LEFT' : 'CHALLENGE_EXPIRED', started ? 'Seu amigo saiu antes do duelo começar' : 'O convite expirou'); }
      }
      return;
    }
    startRoom(challenger.participant, challenged.participant);
  } finally { pendingRanked.delete(socket); }
}
function expireChallenge(inviteId: string): void {
  const wait = challengeWaits.get(inviteId);
  if (!wait || wait.starting) return;
  challengeWaits.delete(inviteId);
  for (const slot of wait.slots.values()) {
    challengeOf.delete(slot.participant);
    const s = slot.participant.socket;
    if (s) { sockets.delete(s); error(s, 'CHALLENGE_TIMEOUT', 'Seu amigo não conectou a tempo. Tente desafiar novamente'); }
  }
}
function cancel(socket: WebSocket): void {
  const entry = sockets.get(socket);
  if (!entry) return;
  const index = queue.indexOf(entry.participant);
  if (index >= 0) queue.splice(index, 1);
  removeFromRankedQueue(entry.participant);
  removeFromChallenge(entry.participant);
}
function removeFromRankedQueue(participant: Participant): void {
  const index = rankedQueue.indexOf(participant as RankedParticipant);
  if (index < 0) return;
  activeRankedUsers.delete(rankedQueue[index].userId);
  rankedQueue.splice(index, 1);
}
function resume(socket: WebSocket, roomId: string, token: string): void {
  const room = rooms.get(roomId);
  if (!room) return error(socket, 'ROOM_EXPIRED', 'A sala expirou; entre novamente na fila');
  const seat = (['player', 'opponent'] as Seat[]).find((candidate) => room.players[candidate].resumeToken === token);
  if (!seat) return error(socket, 'RESUME_DENIED', 'Token de reconexão inválido');
  const participant = room.players[seat];
  // Um socket que já pertencia a outra sessão/fila não pode assumir este assento.
  const existing = sockets.get(socket);
  if (existing && existing.participant !== participant) return error(socket, 'ALREADY_QUEUED', 'Esta conexão já pertence a outra sessão');
  const previous = participant.socket;
  participant.socket = socket;
  sockets.set(socket, { participant, room, seat });
  if (previous && previous !== socket) {
    // A conexão antiga perde a autoridade imediatamente e é encerrada.
    sockets.delete(previous);
    try { previous.close(4000, 'replaced'); } catch { /* já fechada */ }
  }
  delete room.disconnectedAt[seat];
  scheduleRoomExpiry(room);
  send(socket, snapshot(room, seat));
  if (room.ranked?.results[seat]) send(socket, room.ranked.results[seat] as ServerMessage);
  const other: Seat = seat === 'player' ? 'opponent' : 'player';
  send(room.players[other].socket, { type: 'duel.peer', status: 'reconnected' });
  if (room.disconnectedAt[other] !== undefined) send(socket, { type: 'duel.peer', status: 'disconnected', graceMs: Math.max(0, GRACE_MS - (Date.now() - (room.disconnectedAt[other] as number))) });
}
function action(socket: WebSocket, message: Extract<ClientMessage, { type: 'duel.action' }>): void {
  const entry = sockets.get(socket);
  if (!entry?.room || !entry.seat) return error(socket, 'NOT_IN_DUEL', 'Você não está em um duelo');
  const room = entry.room;
  const participant = room.players[entry.seat];
  if (participant.socket !== socket) return error(socket, 'STALE_SOCKET', 'Esta conexão perdeu a autoridade');
  if (message.baseRevision !== room.revision) {
    send(socket, { type: 'duel.rejected', actionId: message.actionId, code: 'STALE_REVISION', message: 'Estado desatualizado; sincronizando a sala', revision: room.revision });
    return send(socket, snapshot(room, entry.seat));
  }
  if (participant.lastActionIds.has(message.actionId)) return send(socket, snapshot(room, entry.seat));
  participant.lastActionIds.add(message.actionId);
  if (participant.lastActionIds.size > 100) participant.lastActionIds.delete(participant.lastActionIds.values().next().value as string);
  try {
    if (room.state.active !== entry.seat) throw new Error('Não é o seu turno');
    const result = applyAction(room.state, message.action as GameAction);
    room.state = result.state;
    room.revision += 1;
    broadcast(room, (seat) => snapshot(room, seat, result.events));
    if (room.state.winner) {
      broadcast(room, () => ({ type: 'duel.result', winner: room.state.winner as Seat, reason: room.state.winReason ?? 'life-points', revision: room.revision }));
      settleRanked(room, room.state.winner as Seat, room.state.winReason ?? 'life-points');
    }
  } catch (cause) {
    send(socket, { type: 'duel.rejected', actionId: message.actionId, code: 'INVALID_ACTION', message: cause instanceof Error ? cause.message : 'Jogada inválida', revision: room.revision });
  }
}
function rematch(socket: WebSocket): void {
  const entry = sockets.get(socket);
  if (!entry?.room || !entry.seat) return error(socket, 'NOT_IN_DUEL', 'Você não está em um duelo');
  const room = entry.room;
  if (!room.state.winner) return error(socket, 'DUEL_IN_PROGRESS', 'A revanche só pode ser solicitada após o resultado');
  if (room.ranked) return error(socket, 'RANKED_NO_REMATCH', 'Não há revanche no ranqueado; entre na fila novamente');

  room.players[entry.seat].rematchAccepted = true;
  const acceptedCount = Number(room.players.player.rematchAccepted) + Number(room.players.opponent.rematchAccepted);
  broadcast(room, (seat) => ({ type: 'duel.rematch', status: 'waiting', acceptedCount, acceptedByMe: room.players[seat].rematchAccepted }));
  if (acceptedCount < 2) return;

  broadcast(room, () => ({ type: 'duel.rematch', status: 'starting', acceptedCount: 2, acceptedByMe: true }));
  room.state = createGame({
    seed: Math.floor(Math.random() * 0xffffffff),
    playerDeck: room.players.player.deck,
    opponentDeck: room.players.opponent.deck,
    duelistId: 1,
    playerName: room.players.player.displayName,
    opponentName: room.players.opponent.displayName,
  }).state;
  room.revision += 1;
  for (const participant of Object.values(room.players)) {
    participant.rematchAccepted = false;
    participant.lastActionIds.clear();
  }
  broadcast(room, (seat) => snapshot(room, seat));
}
function leaveSession(socket: WebSocket): void {
  const entry = sockets.get(socket);
  if (!entry?.room || !entry.seat) return cancel(socket);
  const room = entry.room;
  if (room.players[entry.seat].socket !== socket) { sockets.delete(socket); return; }
  // Sair no meio de um duelo ranqueado é desistência: quem sai perde.
  if (room.ranked && !room.state.winner) settleRanked(room, entry.seat === 'player' ? 'opponent' : 'player', 'forfeit-leave');
  closeRoom(room, socket);
  sockets.delete(socket);
}
function disconnect(socket: WebSocket): void {
  const entry = sockets.get(socket);
  sockets.delete(socket);
  if (!entry?.room || !entry.seat) {
    if (entry) { const index = queue.indexOf(entry.participant); if (index >= 0) queue.splice(index, 1); removeFromRankedQueue(entry.participant); removeFromChallenge(entry.participant); }
    return;
  }
  const room = entry.room;
  if (room.closed || room.players[entry.seat].socket !== socket) return;
  room.players[entry.seat].socket = null;
  room.disconnectedAt[entry.seat] = Date.now();
  broadcast(room, () => ({ type: 'duel.peer', status: 'disconnected', graceMs: GRACE_MS }));
  scheduleRoomExpiry(room);
}
export function createPvpServer(options: { ranked?: RankedRuntime | null } = {}) {
  ranked = options.ranked === undefined ? createRankedRuntimeFromEnv() : options.ranked;
  const httpServer = createServer((_req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, service: 'eclipse-pvp', protocol: ONLINE_PROTOCOL_VERSION, queue: queue.length, rankedEnabled: ranked !== null, rooms: rooms.size })); });
  const wss = new WebSocketServer({ server: httpServer, maxPayload: 64 * 1024 });
  wss.on('connection', (socket) => {
    alive.set(socket, true);
    socket.on('pong', () => alive.set(socket, true));
    socket.on('message', (data) => { alive.set(socket, true); try { handle(socket, data.toString()); } catch (cause) { console.error('[pvp] erro ao tratar mensagem', cause); error(socket, 'SERVER_ERROR', 'Erro interno ao processar a mensagem'); } });
    socket.on('close', () => disconnect(socket));
    socket.on('error', (cause) => { console.error('[pvp] erro de socket', cause); disconnect(socket); });
  });
  const handle = (socket: WebSocket, raw: string): void => { const message = parseClientMessage(raw); if (!message) return error(socket, 'BAD_MESSAGE', 'Mensagem inválida'); if (message.type === 'ping') return send(socket, { type: 'pong', t: message.t }); if (message.type === 'queue.join') join(socket, message); else if (message.type === 'challenge.join') void joinChallenge(socket, message).catch((cause) => { console.error('[challenge] erro ao entrar no desafio', cause); error(socket, 'SERVER_ERROR', 'Erro interno ao processar o desafio'); }); else if (message.type === 'queue.cancel') cancel(socket); else if (message.type === 'session.leave') leaveSession(socket); else if (message.type === 'session.resume') resume(socket, message.roomId, message.resumeToken); else if (message.type === 'duel.action') action(socket, message); else if (message.type === 'duel.rematch') rematch(socket); };
  // Heartbeat: socket que não respondeu ao ping anterior está morto (meia-conexão) e é terminado,
  // o que dispara 'close' e inicia a janela de reconexão para o oponente ser avisado.
  const heartbeat = setInterval(() => {
    wss.clients.forEach((socket) => {
      if (alive.get(socket) === false) { socket.terminate(); return; }
      alive.set(socket, false);
      if (socket.readyState === WebSocket.OPEN) { try { socket.ping(); } catch { socket.terminate(); } }
    });
    const now = Date.now();
    rooms.forEach((room) => {
      const nobody = !room.players.player.socket && !room.players.opponent.socket;
      const oldest = Math.min(...Object.values(room.disconnectedAt).filter((v): v is number => typeof v === 'number'));
      if (nobody && room.state.winner && now - oldest > FINISHED_ROOM_TTL_MS) closeRoom(room);
    });
  }, HEARTBEAT_MS);
  heartbeat.unref();
  // Varredor do pareamento ranqueado (a janela de elo cresce com o tempo de espera).
  const rankedTick = setInterval(matchRanked, RANKED_CONFIG.matchmaking.tickMs);
  rankedTick.unref();
  // Temporadas mensais: confere na subida e periodicamente (idempotente; vários processos são seguros).
  const maintain = (): void => { if (ranked) ranked.maintainSeasons().catch((cause) => console.error('[ranked] manutenção de temporada falhou', cause)); };
  maintain();
  const seasonTimer = setInterval(maintain, Number(process.env.RANKED_SEASON_CHECK_MS ?? 600_000));
  seasonTimer.unref();
  httpServer.on('close', () => { clearInterval(heartbeat); clearInterval(rankedTick); clearInterval(seasonTimer); });
  return httpServer;
}

if (process.env.VERCEL !== '1' && !process.env.VITEST && (process.env.PVP_SERVER_MODE === 'standalone' || process.env.NODE_ENV !== 'production')) {
  const pvpServer = createPvpServer();
  pvpServer.listen(PORT, HOST, () => console.log(`Eclipse PvP listening on http://${HOST}:${PORT}`));
}
