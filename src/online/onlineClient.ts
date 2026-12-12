import { ONLINE_PROTOCOL_VERSION, type ResumeMessage, type ServerMessage } from './protocol';
import type { GameAction, GameState } from '../types/game';

export type OnlineStatus = 'idle' | 'connecting' | 'waiting' | 'matched' | 'disconnected' | 'error';
export interface OnlineSnapshot { roomId: string; revision: number; state: GameState; events: unknown[]; }
export interface OnlineClientHandlers { onStatus: (status: OnlineStatus, message?: string) => void; onMatched: (roomId: string, seat: 'player' | 'opponent', token: string, opponentName: string, revision: number, state: GameState) => void; onSnapshot: (snapshot: OnlineSnapshot) => void; onRejected: (message: string) => void; onPeer: (status: 'connected' | 'disconnected' | 'reconnected' | 'left', graceMs?: number) => void; onRematch: (status: 'waiting' | 'starting', acceptedCount: number, acceptedByMe: boolean) => void; }

let socket: WebSocket | null = null;
let handlers: OnlineClientHandlers | null = null;
let reconnectArgs: Pick<ResumeMessage, 'roomId' | 'resumeToken'> | null = null;
let reconnectTimer: number | null = null;
let pendingJoin: { playerId: string; displayName: string; deck: number[] } | null = null;
let queueJoinActive = false;

function endpoint(): string {
  if (import.meta.env.VITE_PVP_WS_URL) return import.meta.env.VITE_PVP_WS_URL;
  if (location.protocol === 'https:') return 'wss://eclipse-pvp-server.onrender.com/ws';
  return 'ws://127.0.0.1:8787/ws';
}
function send(message: object): boolean {
  if (socket?.readyState !== WebSocket.OPEN) return false;
  try {
    socket.send(JSON.stringify(message));
    return true;
  } catch {
    return false;
  }
}
function install(current: WebSocket): void {
  current.onopen = () => {
    handlers?.onStatus(reconnectArgs ? 'matched' : 'connecting');
    if (reconnectArgs) send({ type: 'session.resume', ...reconnectArgs });
    else if (pendingJoin) { send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, ...pendingJoin }); pendingJoin = null; }
  };
  current.onmessage = (event) => {
    let message: ServerMessage;
    try {
      message = JSON.parse(event.data) as ServerMessage;
    } catch {
      return;
    }
    if (message.type === 'queue.waiting') { queueJoinActive = true; handlers?.onStatus('waiting', `Posição ${message.queuePosition}`); }
    else if (message.type === 'duel.found') { queueJoinActive = false; reconnectArgs = { roomId: message.roomId, resumeToken: message.resumeToken }; handlers?.onStatus('matched'); handlers?.onMatched(message.roomId, message.seat, message.resumeToken, message.opponentName, message.revision, message.state); }
    else if (message.type === 'duel.snapshot') handlers?.onSnapshot({ roomId: message.roomId, revision: message.revision, state: message.state, events: message.events });
    else if (message.type === 'duel.rejected') handlers?.onRejected(message.message);
    else if (message.type === 'duel.peer') handlers?.onPeer(message.status, message.graceMs);
    else if (message.type === 'duel.rematch') handlers?.onRematch(message.status, message.acceptedCount, message.acceptedByMe);
    else if (message.type === 'error') { queueJoinActive = false; pendingJoin = null; handlers?.onStatus('error', message.message); }
  };
  current.onclose = () => { handlers?.onStatus('disconnected', 'Conexão perdida. Tentando reconectar…'); if (reconnectArgs) reconnectTimer = window.setTimeout(() => connect(handlers as OnlineClientHandlers), 1500); };
  current.onerror = () => handlers?.onStatus('error', 'Servidor PvP indisponível');
}
export function connect(nextHandlers: OnlineClientHandlers): void { handlers = nextHandlers; if (socket && socket.readyState <= WebSocket.OPEN) return; handlers.onStatus('connecting'); socket = new WebSocket(endpoint()); install(socket); }
export function joinQueue(playerId: string, displayName: string, deck: readonly number[]): void { if (queueJoinActive) return; reconnectArgs = null; queueJoinActive = true; pendingJoin = { playerId, displayName, deck: [...deck] }; if (socket?.readyState === WebSocket.OPEN) { send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, ...pendingJoin }); pendingJoin = null; } }
export function cancelQueue(): void { send({ type: 'queue.cancel' }); queueJoinActive = false; reconnectArgs = null; pendingJoin = null; }
export function sendAction(actionId: string, baseRevision: number, action: GameAction): boolean { return send({ type: 'duel.action', actionId, baseRevision, action }); }
export function requestRematch(): void { send({ type: 'duel.rematch' }); }
export function leaveSession(): void { send({ type: 'session.leave' }); queueJoinActive = false; reconnectArgs = null; pendingJoin = null; handlers = null; socket?.close(); socket = null; if (reconnectTimer !== null) window.clearTimeout(reconnectTimer); reconnectTimer = null; }
export function disconnect(): void { leaveSession(); }
