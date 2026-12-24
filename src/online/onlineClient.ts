import { ONLINE_PROTOCOL_VERSION, type RankedResultMessage, type ResumeMessage, type ServerMessage } from './protocol';
import type { GameAction, GameState } from '../types/game';

export type OnlineStatus = 'idle' | 'connecting' | 'waiting' | 'matched' | 'disconnected' | 'error';
export interface OnlineSnapshot { roomId: string; revision: number; state: GameState; events: unknown[]; }
export interface OnlineClientHandlers { onStatus: (status: OnlineStatus, message?: string) => void; onMatched: (roomId: string, seat: 'player' | 'opponent', token: string, opponentName: string, revision: number, state: GameState) => void; onSnapshot: (snapshot: OnlineSnapshot) => void; onRejected: (message: string) => void; onPeer: (status: 'connected' | 'disconnected' | 'reconnected' | 'left', graceMs?: number) => void; onRematch: (status: 'waiting' | 'starting', acceptedCount: number, acceptedByMe: boolean) => void; onSessionLost?: (message: string) => void; onRanked?: (event: { type: 'found' } | { type: 'result'; result: RankedResultMessage }) => void; }

type ResumeArgs = Pick<ResumeMessage, 'roomId' | 'resumeToken'>;

/** Atraso base e teto do backoff progressivo (o Render pode levar ~1 min para acordar). */
export const RECONNECT_BASE_MS = 1_000;
export const RECONNECT_MAX_MS = 15_000;
export const RECONNECT_MAX_ATTEMPTS = 15;
/** Ping de aplicação; sem nenhuma mensagem do servidor nesse prazo, a conexão é tida como morta. */
export const CLIENT_PING_MS = 15_000;
export const CLIENT_IDLE_TIMEOUT_MS = 40_000;
/**
 * Ao voltar do segundo plano (iOS/Safari congela a aba e pode matar o socket sem disparar `close`),
 * o cliente manda um ping e espera no máximo este prazo por qualquer resposta antes de reconectar.
 */
export const WAKE_PROBE_MS = 4_000;
/** Jogada enviada sem nenhuma resposta do servidor neste prazo indica socket "zumbi": reconecta e ressincroniza. */
export const ACTION_ACK_TIMEOUT_MS = 6_000;
/** No app instalado na tela inicial (iOS mata o processo), a sessão também fica no localStorage por este prazo. */
export const STANDALONE_SESSION_TTL_MS = 10 * 60_000;
const SESSION_KEY = 'eclipse-pvp-session';

let socket: WebSocket | null = null;
let handlers: OnlineClientHandlers | null = null;
let reconnectArgs: ResumeArgs | null = null;
let reconnectTimer: number | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let attempts = 0;
let lastMessageAt = 0;
let pendingJoin: ({ type?: 'queue.join'; playerId: string; displayName: string; deck: number[]; mode?: 'ranked'; accessToken?: string } | { type: 'challenge.join'; inviteId: string; accessToken: string; deck: number[] }) | null = null;
let queueJoinActive = false;
let listenersInstalled = false;
let probeTimer: ReturnType<typeof setTimeout> | null = null;
let ackTimer: ReturnType<typeof setTimeout> | null = null;
/** Conta mensagens recebidas; a sonda compara contagens (timestamps podem empatar no mesmo milissegundo). */
let received = 0;

export function reconnectDelay(attempt: number): number {
  return Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** Math.max(0, attempt));
}

function storage(): Storage | null {
  try { return typeof sessionStorage === 'undefined' ? null : sessionStorage; } catch { return null; }
}
function localStore(): Storage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
/** App aberto pelo ícone da tela inicial (uma janela só; no iOS o sistema encerra o processo em segundo plano). */
export function isStandaloneApp(): boolean {
  try {
    if (typeof navigator !== 'undefined' && (navigator as Navigator & { standalone?: boolean }).standalone === true) return true;
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;
  } catch { return false; }
}
/** iPhone/iPad (inclui iPadOS, que se apresenta como Mac com toque). */
export function isIOSDevice(): boolean {
  try {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent ?? '';
    if (/iPhone|iPad|iPod/.test(ua)) return true;
    return /Macintosh/.test(ua) && (navigator.maxTouchPoints ?? 0) > 1;
  } catch { return false; }
}
/** Onde o sistema pode descartar a aba/processo em segundo plano e recarregar a página sem o sessionStorage. */
function persistAcrossLaunches(): boolean { return isStandaloneApp() || isIOSDevice(); }
/**
 * Guarda a sessão nesta aba (sessionStorage): sobrevive a F5, não vaza para outras abas.
 * No app instalado, também no localStorage com validade curta, pois o iOS pode encerrar o app e apagar o sessionStorage.
 */
function persistSession(args: ResumeArgs | null): void {
  const store = storage();
  const local = localStore();
  try {
    if (args) store?.setItem(SESSION_KEY, JSON.stringify(args));
    else store?.removeItem(SESSION_KEY);
  } catch { /* armazenamento cheio ou bloqueado */ }
  try {
    if (args && persistAcrossLaunches()) local?.setItem(SESSION_KEY, JSON.stringify({ ...args, savedAt: Date.now() }));
    else if (!args) local?.removeItem(SESSION_KEY);
  } catch { /* armazenamento cheio ou bloqueado */ }
}
function parseSession(raw: string | null | undefined): (ResumeArgs & { savedAt?: number }) | null {
  if (!raw) return null;
  const value = JSON.parse(raw) as Partial<ResumeArgs & { savedAt: number }>;
  return typeof value.roomId === 'string' && typeof value.resumeToken === 'string' ? { roomId: value.roomId, resumeToken: value.resumeToken, savedAt: value.savedAt } : null;
}
export function readStoredSession(): ResumeArgs | null {
  try {
    const own = parseSession(storage()?.getItem(SESSION_KEY));
    if (own) return { roomId: own.roomId, resumeToken: own.resumeToken };
    if (!persistAcrossLaunches()) return null;
    const saved = parseSession(localStore()?.getItem(SESSION_KEY));
    if (!saved || typeof saved.savedAt !== 'number' || Date.now() - saved.savedAt > STANDALONE_SESSION_TTL_MS) return null;
    return { roomId: saved.roomId, resumeToken: saved.resumeToken };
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
  clearProbe();
  clearAck();
}
function clearProbe(): void {
  if (probeTimer !== null) clearTimeout(probeTimer);
  probeTimer = null;
}
function clearAck(): void {
  if (ackTimer !== null) clearTimeout(ackTimer);
  ackTimer = null;
}
/** Socket aparentemente aberto, mas sem resposta: descarta e retoma a sala na hora com um socket novo. */
function replaceDeadSocket(current: WebSocket): void {
  if (current !== socket) return;
  dropSocket(current);
  if (reconnectArgs && handlers) {
    clearReconnectTimer();
    attempts = Math.min(attempts, 1);
    handlers.onStatus('disconnected', 'Conexão instável. Reconectando…');
    openSocket();
  } else if (queueJoinActive) {
    queueJoinActive = false;
    handlers?.onStatus('error', 'Conexão com o servidor PvP perdida. Entre na fila novamente.');
  }
}
/** Confere se o socket atual ainda responde (usado ao voltar do segundo plano). */
function probe(current: WebSocket): void {
  if (probeTimer !== null) return;
  const before = received;
  if (!send({ type: 'ping', t: Date.now() })) return replaceDeadSocket(current);
  probeTimer = setTimeout(() => {
    probeTimer = null;
    if (current === socket && received === before) replaceDeadSocket(current);
  }, WAKE_PROBE_MS);
}
function startHeartbeat(current: WebSocket): void {
  stopHeartbeat();
  if (typeof setInterval !== 'function') return;
  heartbeatTimer = setInterval(() => {
    if (current !== socket) return stopHeartbeat();
    if (Date.now() - lastMessageAt > CLIENT_IDLE_TIMEOUT_MS) {
      // Aberta em aparência, mas muda (ex.: aba congelada pelo iOS): troca o socket já.
      replaceDeadSocket(current);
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
  // Nunca desiste sozinho enquanto há uma sala: quem decide que ela acabou é o servidor (ROOM_EXPIRED).
  // No iPhone a rede pode levar minutos para voltar (tela bloqueada, troca Wi-Fi/4G).
  const delay = reconnectDelay(attempts);
  attempts += 1;
  if (attempts > RECONNECT_MAX_ATTEMPTS) handlers.onStatus('disconnected', 'Sem resposta do servidor PvP. Verifique sua internet; continuamos tentando reconectar…');
  else handlers.onStatus('disconnected', `Conexão perdida. Tentando reconectar (${attempts}/${RECONNECT_MAX_ATTEMPTS})…`);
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
    if (message.ranked) handlers?.onRanked?.({ type: 'found' });
    handlers?.onStatus('matched');
    handlers?.onMatched(message.roomId, message.seat, message.resumeToken, message.opponentName, message.revision, message.state);
  }
  else if (message.type === 'duel.snapshot') { if (!reconnectArgs || message.roomId === reconnectArgs.roomId) handlers?.onSnapshot({ roomId: message.roomId, revision: message.revision, state: message.state, events: message.events }); }
  else if (message.type === 'duel.rejected') handlers?.onRejected(message.message);
  else if (message.type === 'duel.peer') {
    if (message.status === 'left') { reconnectArgs = null; persistSession(null); }
    handlers?.onPeer(message.status, message.graceMs);
  }
  else if (message.type === 'ranked.result') handlers?.onRanked?.({ type: 'result', result: message });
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
    received += 1;
    clearProbe();
    clearAck();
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
  window.addEventListener('online', wake);
  window.addEventListener('focus', wake);
  // Safari/iOS: a página volta do cache de navegação (bfcache) com o socket já fechado, sem `close`.
  window.addEventListener('pageshow', wake);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
}
/**
 * A aba voltou ao primeiro plano ou a rede voltou. No iOS, os timers ficaram congelados e o socket
 * pode estar morto sem ter disparado `close`: reconecta se fechado, senão confere com um ping curto.
 */
export function wake(): void {
  if (!handlers) return;
  if (socket && socket.readyState === WebSocket.OPEN) {
    if (reconnectArgs || queueJoinActive) probe(socket);
    return;
  }
  if (socket && socket.readyState === WebSocket.CONNECTING) return;
  if (!reconnectArgs) return;
  clearReconnectTimer();
  attempts = Math.min(attempts, 1);
  openSocket();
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
export function joinQueue(playerId: string, displayName: string, deck: readonly number[], ranked?: { accessToken: string }): void { if (queueJoinActive) return; reconnectArgs = null; persistSession(null); queueJoinActive = true; pendingJoin = { playerId, displayName, deck: [...deck], ...(ranked ? { mode: 'ranked' as const, accessToken: ranked.accessToken } : {}) }; if (socket?.readyState === WebSocket.OPEN) { send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, ...pendingJoin }); pendingJoin = null; } }
/** Entra na sala direta de um desafio entre amigos (a identidade e o convite são validados no servidor). */
export function joinChallenge(inviteId: string, deck: readonly number[], accessToken: string): void {
  if (queueJoinActive) return;
  reconnectArgs = null; persistSession(null); queueJoinActive = true;
  pendingJoin = { type: 'challenge.join', inviteId, accessToken, deck: [...deck] };
  if (socket?.readyState === WebSocket.OPEN) { send({ protocol: ONLINE_PROTOCOL_VERSION, ...pendingJoin }); pendingJoin = null; }
}
export function cancelQueue(): void { send({ type: 'queue.cancel' }); queueJoinActive = false; reconnectArgs = null; persistSession(null); pendingJoin = null; }
export function sendAction(actionId: string, baseRevision: number, action: GameAction): boolean {
  const current = socket;
  if (!current || !send({ type: 'duel.action', actionId, baseRevision, action })) return false;
  // Toda jogada recebe resposta (snapshot ou rejeição). Sem resposta, o socket está "zumbi".
  if (ackTimer === null) {
    ackTimer = setTimeout(() => {
      ackTimer = null;
      replaceDeadSocket(current);
    }, ACTION_ACK_TIMEOUT_MS);
  }
  return true;
}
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
