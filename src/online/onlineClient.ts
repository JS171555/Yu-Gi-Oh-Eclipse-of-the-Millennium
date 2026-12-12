import { ONLINE_PROTOCOL_VERSION, type ResumeMessage, type ServerMessage } from './protocol';
import type { GameAction, GameState } from '../types/game';

export type OnlineStatus = 'idle' | 'connecting' | 'waiting' | 'matched' | 'disconnected' | 'error';
export interface OnlineSnapshot { roomId: string; revision: number; state: GameState; events: unknown[]; }
export interface OnlineClientHandlers { onStatus: (status: OnlineStatus, message?: string) => void; onMatched: (roomId: string, seat: 'player' | 'opponent', token: string, opponentName: string, revision: number, state: GameState) => void; onSnapshot: (snapshot: OnlineSnapshot) => void; onRejected: (message: string) => void; onPeer: (status: 'connected' | 'disconnected' | 'reconnected' | 'left', graceMs?: number) => void; onRematch: (status: 'waiting' | 'starting', acceptedCount: number, acceptedByMe: boolean) => void; onSessionLost?: (message: string) => void; }

type ResumeArgs = Pick<ResumeMessage, 'roomId' | 'resumeToken'>;

/** Atraso base e teto do backoff progressivo (o Render pode levar ~1 min para acordar). */
export const RECONNECT_BASE_MS = 1_000;
export const RECONNECT_MAX_MS = 15_000;
export const RECONNECT_MAX_ATTEMPTS = 15;
/** Ping de aplicação; sem nenhuma mensagem do servidor nesse prazo, a conexão é tida como morta. */
export const CLIENT_PING_MS = 15_000;
export const CLIENT_IDLE_TIMEOUT_MS = 40_000;
const SESSION_KEY = 'eclipse-pvp-session';

let socket: WebSocket | null = null;
let handlers: OnlineClientHandlers | null = null;
let reconnectArgs: ResumeArgs | null = null;
let reconnectTimer: number | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let attempts = 0;
let lastMessageAt = 0;
let pendingJoin: { playerId: string; displayName: string; deck: number[] } | null = null;
let queueJoinActive = false;
let listenersInstalled = false;

export function reconnectDelay(attempt: number): number {
  return Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** Math.max(0, attempt));
}

function storage(): Storage | null {
  try { return typeof sessionStorage === 'undefined' ? null : sessionStorage; } catch { return null; }
}
/** Guarda a sessão só nesta aba (sessionStorage): sobrevive a F5, não vaza para outras abas. */
function persistSession(args: ResumeArgs | null): void {
  const store = storage();
  if (!store) return;
  try {
    if (args) store.setItem(SESSION_KEY, JSON.stringify(args));
    else store.removeItem(SESSION_KEY);
  } catch { /* armazenamento cheio ou bloqueado */ }
}
export function readStoredSession(): ResumeArgs | null {
  try {
    const raw = storage()?.getItem(SESSION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<ResumeArgs>;
    return typeof value.roomId === 'string' && typeof value.resumeToken === 'string' ? { roomId: value.roomId, resumeToken: value.resumeToken } : null;
  } catch { return null; }
}

function endpoint(): string {
  if (import.meta.env.VITE_PVP_WS_URL) return import.meta.env.VITE_PVP_WS_URL;
  if (location.protocol === 'https:') return 'wss://eclipse-pvp-server.onrender.com/ws';
  return 'ws://127.0.0.1:8787/ws';
}
function send(message: object): boolean {
  if (!socket || socket.readyState !== WebSocket.OPEN) return false;
  try {
    socket.send(JSON.stringify(message));
    return true;
  } catch {
    return false;
  }
}
function clearReconnectTimer(): void {
  if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
  reconnectTimer = null;
}
function stopHeartbeat(): void {
  if (heartbeatTimer !== null) clearInterval(heartbeatTimer);
  heartbeatTimer = null;
}
function startHeartbeat(current: WebSocket): void {
  stopHeartbeat();
  if (typeof setInterval !== 'function') return;
  heartbeatTimer = setInterval(() => {
    if (current !== socket) return stopHeartbeat();
    if (Date.now() - lastMessageAt > CLIENT_IDLE_TIMEOUT_MS) {
      // Aberta em aparência, mas muda: derruba e deixa o fluxo de reconexão agir.
      dropSocket(current);
      scheduleReconnect();
      return;
    }
    send({ type: 'ping', t: Date.now() });
  }, CLIENT_PING_MS);
}
/** Desliga um socket sem que seus eventos tardios afetem a sessão atual. */
function dropSocket(current: WebSocket): void {
  current.onopen = null;
  current.onmessage = null;
  current.onclose = null;
  current.onerror = null;
  try { current.close(); } catch { /* já fechado */ }
  if (socket === current) socket = null;
  stopHeartbeat();
}
function sessionLost(message: string): void {
  reconnectArgs = null;
  persistSession(null);
  clearReconnectTimer();
  attempts = 0;
  handlers?.onStatus('error', message);
  handlers?.onSessionLost?.(message);
}
function scheduleReconnect(): void {
  if (!reconnectArgs || !handlers) return;
  if (reconnectTimer !== null) return; // nunca empilha tentativas
  if (attempts >= RECONNECT_MAX_ATTEMPTS) {
    handlers.onStatus('error', 'Não foi possível reconectar ao servidor PvP. Verifique sua internet e tente novamente.');
    return;
  }
  const delay = reconnectDelay(attempts);
  attempts += 1;
  handlers.onStatus('disconnected', `Conexão perdida. Tentando reconectar (${attempts}/${RECONNECT_MAX_ATTEMPTS})…`);
  reconnectTimer = window.setTimeout(() => {
    reconnectTimer = null;
    if (handlers && reconnectArgs) openSocket();
  }, delay);
}
function onServerMessage(message: ServerMessage): void {
  if (message.type === 'pong') return;
  if (message.type === 'queue.waiting') { queueJoinActive = true; handlers?.onStatus('waiting', `Posição ${message.queuePosition}`); }
  else if (message.type === 'duel.found') {
    queueJoinActive = false;
    reconnectArgs = { roomId: message.roomId, resumeToken: message.resumeToken };
    persistSession(reconnectArgs);
    handlers?.onStatus('matched');
    handlers?.onMatched(message.roomId, message.seat, message.resumeToken, message.opponentName, message.revision, message.state);
  }
  else if (message.type === 'duel.snapshot') { if (!reconnectArgs || message.roomId === reconnectArgs.roomId) handlers?.onSnapshot({ roomId: message.roomId, revision: message.revision, state: message.state, events: message.events }); }
  else if (message.type === 'duel.rejected') handlers?.onRejected(message.message);
  else if (message.type === 'duel.peer') {
    if (message.status === 'left') { reconnectArgs = null; persistSession(null); }
    handlers?.onPeer(message.status, message.graceMs);
  }
  else if (message.type === 'duel.rematch') handlers?.onRematch(message.status, message.acceptedCount, message.acceptedByMe);
  else if (message.type === 'error') {
    if (message.code === 'ROOM_EXPIRED' || message.code === 'RESUME_DENIED') return sessionLost(message.message);
    if (message.code === 'BAD_MESSAGE') return; // servidor antigo sem suporte a ping
    queueJoinActive = false; pendingJoin = null; handlers?.onStatus('error', message.message);
  }
}
function install(current: WebSocket): void {
  current.onopen = () => {
    if (current !== socket) return;
    lastMessageAt = Date.now();
    startHeartbeat(current);
    if (reconnectArgs) {
      // O status só volta a "matched" quando o snapshot da retomada chegar.
      send({ type: 'session.resume', ...reconnectArgs });
    } else {
      handlers?.onStatus('connecting');
      if (pendingJoin) { send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, ...pendingJoin }); pendingJoin = null; }
    }
  };
  current.onmessage = (event) => {
    if (current !== socket) return;
    lastMessageAt = Date.now();
    let message: ServerMessage;
    try {
      message = JSON.parse(event.data) as ServerMessage;
    } catch {
      return;
    }
    if (message.type === 'duel.snapshot' || message.type === 'duel.found') attempts = 0;
    try { onServerMessage(message); } catch (cause) { console.error('[PvP] falha ao processar mensagem', cause); }
  };
  current.onclose = () => {
    if (current !== socket) return; // socket antigo: ignora
    socket = null;
    stopHeartbeat();
    if (reconnectArgs) scheduleReconnect();
    else if (queueJoinActive) { queueJoinActive = false; handlers?.onStatus('error', 'Conexão com o servidor PvP perdida. Entre na fila novamente.'); }
    else handlers?.onStatus('disconnected', 'Conexão perdida.');
  };
  current.onerror = () => {
    if (current !== socket) return;
    // O evento close vem logo depois e decide a reconexão; aqui só informa.
    if (!reconnectArgs) handlers?.onStatus('error', 'Servidor PvP indisponível');
  };
}
function openSocket(): void {
  if (socket && socket.readyState <= WebSocket.OPEN) return;
  if (socket) dropSocket(socket);
  if (!reconnectArgs) handlers?.onStatus('connecting');
  let next: WebSocket;
  try {
    next = new WebSocket(endpoint());
  } catch {
    socket = null;
    scheduleReconnect();
    return;
  }
  socket = next;
  install(next);
}
function installGlobalListeners(): void {
  if (listenersInstalled || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  listenersInstalled = true;
  const retryNow = () => {
    if (!handlers || !reconnectArgs) return;
    if (socket && socket.readyState <= WebSocket.OPEN) return;
    clearReconnectTimer();
    attempts = Math.min(attempts, 1);
    openSocket();
  };
  window.addEventListener('online', retryNow);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') retryNow(); });
}

export function connect(nextHandlers: OnlineClientHandlers): void {
  handlers = nextHandlers;
  installGlobalListeners();
  openSocket();
}
/** Retoma uma partida salva nesta aba (após recarregar a página). */
export function resumeStoredSession(nextHandlers: OnlineClientHandlers): boolean {
  const stored = readStoredSession();
  if (!stored) return false;
  reconnectArgs = stored;
  attempts = 0;
  connect(nextHandlers);
  return true;
}
export function joinQueue(playerId: string, displayName: string, deck: readonly number[]): void { if (queueJoinActive) return; reconnectArgs = null; persistSession(null); queueJoinActive = true; pendingJoin = { playerId, displayName, deck: [...deck] }; if (socket?.readyState === WebSocket.OPEN) { send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, ...pendingJoin }); pendingJoin = null; } }
export function cancelQueue(): void { send({ type: 'queue.cancel' }); queueJoinActive = false; reconnectArgs = null; persistSession(null); pendingJoin = null; }
export function sendAction(actionId: string, baseRevision: number, action: GameAction): boolean { return send({ type: 'duel.action', actionId, baseRevision, action }); }
export function requestRematch(): void { send({ type: 'duel.rematch' }); }
export function leaveSession(): void {
  send({ type: 'session.leave' });
  queueJoinActive = false; reconnectArgs = null; persistSession(null); pendingJoin = null; handlers = null; attempts = 0;
  clearReconnectTimer();
  if (socket) dropSocket(socket);
  socket = null;
  stopHeartbeat();
}
export function disconnect(): void { leaveSession(); }
