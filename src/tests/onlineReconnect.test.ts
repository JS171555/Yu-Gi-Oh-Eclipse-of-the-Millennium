import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connect, joinQueue, leaveSession, readStoredSession, reconnectDelay, resumeStoredSession, RECONNECT_MAX_ATTEMPTS, RECONNECT_MAX_MS, CLIENT_IDLE_TIMEOUT_MS, CLIENT_PING_MS } from '../online/onlineClient';

class MockWebSocket {
  static readonly CONNECTING = 0; static readonly OPEN = 1; static readonly CLOSING = 2; static readonly CLOSED = 3;
  static instances: MockWebSocket[] = [];
  readyState = MockWebSocket.CONNECTING;
  onopen: (() => unknown) | null = null;
  onmessage: ((e: { data: string }) => unknown) | null = null;
  onclose: (() => unknown) | null = null;
  onerror: (() => unknown) | null = null;
  readonly sent: Array<Record<string, unknown>> = [];
  constructor(readonly url: string) { MockWebSocket.instances.push(this); }
  send(m: string): void { this.sent.push(JSON.parse(m)); }
  close(): void { this.readyState = MockWebSocket.CLOSED; }
  open(): void { this.readyState = MockWebSocket.OPEN; this.onopen?.(); }
  receive(m: unknown): void { this.onmessage?.({ data: JSON.stringify(m) }); }
  drop(): void { this.readyState = MockWebSocket.CLOSED; this.onclose?.(); }
}

const memory = new Map<string, string>();
const handlers = () => ({ onStatus: vi.fn(), onMatched: vi.fn(), onSnapshot: vi.fn(), onRejected: vi.fn(), onPeer: vi.fn(), onRematch: vi.fn(), onSessionLost: vi.fn() });
const found = { type: 'duel.found', roomId: 'room-1', seat: 'player', opponentName: 'B', resumeToken: 'tok-1', revision: 3, state: {} };

beforeEach(() => {
  vi.useFakeTimers();
  MockWebSocket.instances = [];
  memory.clear();
  vi.stubGlobal('WebSocket', MockWebSocket);
  vi.stubGlobal('location', { protocol: 'https:' });
  vi.stubGlobal('window', { setTimeout, clearTimeout });
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => memory.set(k, v), removeItem: (k: string) => memory.delete(k) });
});
afterEach(() => { leaveSession(); vi.useRealTimers(); vi.unstubAllGlobals(); });

function matched() {
  const h = handlers();
  connect(h);
  joinQueue('p1', 'Ana', [1, 2, 3]);
  const ws = MockWebSocket.instances[0];
  ws.open();
  ws.receive(found);
  return { h, ws };
}

describe('cliente PvP: reconexão robusta', () => {
  it('usa backoff progressivo com teto', () => {
    expect(reconnectDelay(0)).toBe(1000);
    expect(reconnectDelay(1)).toBe(2000);
    expect(reconnectDelay(3)).toBe(8000);
    expect(reconnectDelay(20)).toBe(RECONNECT_MAX_MS);
  });

  it('nunca abre dois sockets nem empilha tentativas', () => {
    const { ws } = matched();
    ws.drop();
    ws.onclose?.(); // evento duplicado/tardio
    vi.advanceTimersByTime(1000);
    expect(MockWebSocket.instances).toHaveLength(2);
    vi.advanceTimersByTime(60_000);
    expect(MockWebSocket.instances).toHaveLength(2);
  });

  it('retoma a mesma sala com o token e ignora eventos do socket antigo', () => {
    const { h, ws } = matched();
    ws.drop();
    vi.advanceTimersByTime(1000);
    const next = MockWebSocket.instances[1];
    next.open();
    expect(next.sent[0]).toEqual({ type: 'session.resume', roomId: 'room-1', resumeToken: 'tok-1' });
    ws.receive({ type: 'duel.snapshot', roomId: 'room-1', revision: 99, state: {}, events: [] });
    expect(h.onSnapshot).not.toHaveBeenCalled();
    next.receive({ type: 'duel.snapshot', roomId: 'room-1', revision: 4, state: {}, events: [] });
    expect(h.onSnapshot).toHaveBeenCalledWith(expect.objectContaining({ revision: 4 }));
  });

  it('não desiste sozinho após o limite de tentativas: continua tentando e avisa o jogador', () => {
    const { h, ws } = matched();
    ws.drop();
    for (let i = 0; i < RECONNECT_MAX_ATTEMPTS + 3; i += 1) {
      vi.advanceTimersByTime(RECONNECT_MAX_MS);
      MockWebSocket.instances.at(-1)!.drop();
    }
    expect(MockWebSocket.instances.length).toBeGreaterThan(RECONNECT_MAX_ATTEMPTS + 3);
    expect(h.onStatus).toHaveBeenLastCalledWith('disconnected', expect.stringContaining('continuamos tentando'));
    expect(h.onSessionLost).not.toHaveBeenCalled();
  });

  it('detecta conexão aberta porém muda e reconecta', () => {
    const { ws } = matched();
    vi.advanceTimersByTime(CLIENT_PING_MS);
    expect(ws.sent.some((m) => m.type === 'ping')).toBe(true);
    vi.advanceTimersByTime(CLIENT_IDLE_TIMEOUT_MS + CLIENT_PING_MS);
    expect(ws.readyState).toBe(MockWebSocket.CLOSED);
    vi.advanceTimersByTime(RECONNECT_MAX_MS);
    expect(MockWebSocket.instances.length).toBeGreaterThanOrEqual(2);
  });

  it('guarda a sessão na aba e retoma após recarregar a página', () => {
    const { ws } = matched();
    expect(readStoredSession()).toEqual({ roomId: 'room-1', resumeToken: 'tok-1' });
    ws.drop();
    // "Recarregar": o módulo perde a referência, mas o sessionStorage continua.
    const saved = new Map(memory);
    leaveSession();
    saved.forEach((v, k) => memory.set(k, v));
    const h = handlers();
    expect(resumeStoredSession(h)).toBe(true);
    const fresh = MockWebSocket.instances.at(-1)!;
    fresh.open();
    expect(fresh.sent[0]).toEqual({ type: 'session.resume', roomId: 'room-1', resumeToken: 'tok-1' });
  });

  it('sala expirada limpa a sessão e para de tentar', () => {
    const { h, ws } = matched();
    ws.drop();
    vi.advanceTimersByTime(1000);
    const next = MockWebSocket.instances[1];
    next.open();
    next.receive({ type: 'error', code: 'ROOM_EXPIRED', message: 'A sala expirou' });
    expect(h.onSessionLost).toHaveBeenCalledWith('A sala expirou');
    expect(readStoredSession()).toBeNull();
    next.drop();
    vi.advanceTimersByTime(60_000);
    expect(MockWebSocket.instances).toHaveLength(2);
  });

  it('sair da partida apaga a sessão salva', () => {
    matched();
    leaveSession();
    expect(readStoredSession()).toBeNull();
  });
});
