import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { applyAction, createGame } from '../src/engine/gameEngine.ts';
import { validateDeck } from '../src/engine/deckManager.ts';
import type { GameAction, GameEvent, GameState } from '../src/types/game.ts';
import { ONLINE_PROTOCOL_VERSION, parseClientMessage, redactForSeat, type ClientMessage, type ServerMessage } from '../src/online/protocol.ts';
import { hasExpiredDisconnect, nextDisconnectDeadline } from '../src/online/disconnectGrace.ts';

const PORT = Number(process.env.PVP_PORT ?? process.env.PORT ?? 8787);
const HOST = process.env.PVP_HOST ?? '0.0.0.0';
const GRACE_MS = 30_000;
const HEARTBEAT_MS = 10_000;

type Seat = 'player' | 'opponent';
type Participant = { playerId: string; displayName: string; deck: number[]; socket: WebSocket | null; resumeToken: string; lastActionIds: Set<string>; rematchAccepted: boolean };
type Room = { id: string; players: Record<Seat, Participant>; state: GameState; revision: number; disconnectedAt: Partial<Record<Seat, number>>; timer?: NodeJS.Timeout };
const queue: Participant[] = [];
const rooms = new Map<string, Room>();
const sockets = new Map<WebSocket, { participant: Participant; room?: Room; seat?: Seat }>();

function send(socket: WebSocket | null, message: ServerMessage): void {
  if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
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
function snapshot(room: Room, seat: Seat, events: GameEvent[] = []): ServerMessage {
  return { type: 'duel.snapshot', roomId: room.id, revision: room.revision, state: redactForSeat(room.state, seat), events: remapEvents(events, seat) };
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
    if (hasExpiredDisconnect(room.disconnectedAt, Date.now(), GRACE_MS)) rooms.delete(room.id);
    else scheduleRoomExpiry(room);
  }, Math.max(0, deadline - Date.now()));
}
function matchQueue(): void {
  while (queue.length >= 2) {
    const a = queue.shift() as Participant;
    const b = queue.shift() as Participant;
    const room: Room = {
      id: randomUUID(),
      players: { player: a, opponent: b },
      state: createGame({ seed: Math.floor(Math.random() * 0xffffffff), playerDeck: a.deck, opponentDeck: b.deck, duelistId: 1, playerName: a.displayName, opponentName: b.displayName }).state,
      revision: 1,
      disconnectedAt: {},
    };
    rooms.set(room.id, room);
    sockets.forEach((entry, socket) => {
      if (entry.participant === a) { entry.room = room; entry.seat = 'player'; send(socket, { type: 'duel.found', roomId: room.id, seat: 'player', opponentName: b.displayName, resumeToken: a.resumeToken, revision: room.revision, state: redactForSeat(room.state, 'player') }); }
      if (entry.participant === b) { entry.room = room; entry.seat = 'opponent'; send(socket, { type: 'duel.found', roomId: room.id, seat: 'opponent', opponentName: a.displayName, resumeToken: b.resumeToken, revision: room.revision, state: redactForSeat(room.state, 'opponent') }); }
    });
  }
}
function join(socket: WebSocket, message: Extract<ClientMessage, { type: 'queue.join' }>): void {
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
function cancel(socket: WebSocket): void {
  const entry = sockets.get(socket);
  if (!entry) return;
  const index = queue.indexOf(entry.participant);
  if (index >= 0) queue.splice(index, 1);
}
function resume(socket: WebSocket, roomId: string, token: string): void {
  const room = rooms.get(roomId);
  if (!room) return error(socket, 'ROOM_EXPIRED', 'A sala expirou; entre novamente na fila');
  const seat = (['player', 'opponent'] as Seat[]).find((candidate) => room.players[candidate].resumeToken === token);
  if (!seat) return error(socket, 'RESUME_DENIED', 'Token de reconexão inválido');
  const participant = room.players[seat];
  participant.socket = socket;
  sockets.set(socket, { participant, room, seat });
  delete room.disconnectedAt[seat];
  scheduleRoomExpiry(room);
  send(socket, { type: 'duel.peer', status: 'reconnected' });
  send(socket, snapshot(room, seat));
  broadcast(room, (otherSeat) => ({ type: 'duel.peer', status: otherSeat === seat ? 'reconnected' : 'reconnected' }));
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
    if (room.state.winner) broadcast(room, () => ({ type: 'duel.result', winner: room.state.winner as Seat, reason: room.state.winReason ?? 'life-points', revision: room.revision }));
  } catch (cause) {
    send(socket, { type: 'duel.rejected', actionId: message.actionId, code: 'INVALID_ACTION', message: cause instanceof Error ? cause.message : 'Jogada inválida', revision: room.revision });
  }
}
function rematch(socket: WebSocket): void {
  const entry = sockets.get(socket);
  if (!entry?.room || !entry.seat) return error(socket, 'NOT_IN_DUEL', 'Você não está em um duelo');
  const room = entry.room;
  if (!room.state.winner) return error(socket, 'DUEL_IN_PROGRESS', 'A revanche só pode ser solicitada após o resultado');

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
  broadcast(room, () => ({ type: 'duel.peer', status: 'left' }));
  for (const participant of Object.values(room.players)) {
    if (participant.socket && participant.socket !== socket) sockets.delete(participant.socket);
    participant.socket = null;
  }
  if (room.timer) clearTimeout(room.timer);
  room.timer = undefined;
  rooms.delete(room.id);
  sockets.delete(socket);
}
function disconnect(socket: WebSocket): void {
  const entry = sockets.get(socket);
  sockets.delete(socket);
  if (!entry?.room || !entry.seat) return cancel(socket);
  const room = entry.room;
  if (room.players[entry.seat].socket !== socket) return;
  room.players[entry.seat].socket = null;
  room.disconnectedAt[entry.seat] = Date.now();
  broadcast(room, () => ({ type: 'duel.peer', status: 'disconnected', graceMs: GRACE_MS }));
  scheduleRoomExpiry(room);
}
export function createPvpServer() {
  const httpServer = createServer((_req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, service: 'eclipse-pvp', protocol: ONLINE_PROTOCOL_VERSION, queue: queue.length, rooms: rooms.size })); });
  const wss = new WebSocketServer({ server: httpServer, maxPayload: 64 * 1024 });
  wss.on('connection', (socket) => {
    socket.on('message', (data) => { const message = parseClientMessage(data.toString()); if (!message) return error(socket, 'BAD_MESSAGE', 'Mensagem inválida'); if (message.type === 'queue.join') join(socket, message); else if (message.type === 'queue.cancel') cancel(socket); else if (message.type === 'session.leave') leaveSession(socket); else if (message.type === 'session.resume') resume(socket, message.roomId, message.resumeToken); else if (message.type === 'duel.action') action(socket, message); else if (message.type === 'duel.rematch') rematch(socket); });
    socket.on('close', () => disconnect(socket));
    socket.on('error', () => disconnect(socket));
  });
  setInterval(() => { wss.clients.forEach((socket) => { if (socket.readyState === WebSocket.OPEN) socket.ping(); }); }, HEARTBEAT_MS).unref();
  return httpServer;
}

if (process.env.VERCEL !== '1' && (process.env.PVP_SERVER_MODE === 'standalone' || process.env.NODE_ENV !== 'production')) {
  const pvpServer = createPvpServer();
  pvpServer.listen(PORT, HOST, () => console.log(`Eclipse PvP listening on http://${HOST}:${PORT}`));
}
