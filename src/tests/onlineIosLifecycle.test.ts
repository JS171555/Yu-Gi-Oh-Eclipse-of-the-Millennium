import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACTION_ACK_TIMEOUT_MS, CLIENT_IDLE_TIMEOUT_MS, STANDALONE_SESSION_TTL_MS, WAKE_PROBE_MS, connect, joinQueue, leaveSession, readStoredSession, resumeStoredSession, sendAction } from '../online/onlineClient';
import { installBrowserCompat } from '../utils/browserCompat';

/**
 * Reproduz o comportamento do Safari/iOS: ao bloquear a tela ou trocar de app, a aba é congelada,
 * os timers param e o socket morre SEM disparar `close` (continua com readyState OPEN e engole o que for enviado).
 */
class MockWebSocket {
  static readonly CONNECTING = 0; static readonly OPEN = 1; static readonly CLOSING = 2; static readonly CLOSED = 3;
  static instances: MockWebSocket[] = [];
  readyState = MockWebSocket.CONNECTING;
  onopen: (() => unknown) | null = null;
  onmessage: ((e: { data: string }) => unknown) | null = null;
  onclose: (() => unknown) | null = null;
  onerror: (() => unknown) | null = null;
  readonly sent: Array<Record<string, any>> = [];
  constructor(readonly url: string) { MockWebSocket.instances.push(this); }
  send(m: string): void { this.sent.push(JSON.parse(m)); }
  close(): void { this.readyState = MockWebSocket.CLOSED; }
  open(): void { this.readyState = MockWebSocket.OPEN; this.onopen?.(); }
  receive(m: unknown): void { this.onmessage?.({ data: JSON.stringify(m) }); }
  /** iOS fechou o socket na suspensão, sem evento. */
  silentlyClose(): void { this.readyState = MockWebSocket.CLOSED; }
}

const session = new Map<string, string>();
const local = new Map<string, string>();
const listeners = new Map<string, Array<() => void>>();
const fire = (type: string) => listeners.get(type)?.forEach((fn) => fn());
const doc = { visibilityState: 'visible', addEventListener: (t: string, fn: () => void) => listeners.set(`doc:${t}`, [...(listeners.get(`doc:${t}`) ?? []), fn]) };
let standalone = false;
const handlers = () => ({ onStatus: vi.fn(), onMatched: vi.fn(), onSnapshot: vi.fn(), onRejected: vi.fn(), onPeer: vi.fn(), onRematch: vi.fn(), onSessionLost: vi.fn() });
const found = { type: 'duel.found', roomId: 'room-ios', seat: 'opponent', opponentName: 'Android', resumeToken: 'tok-ios', revision: 5, state: {} };
const storageOf = (m: Map<string, string>) => ({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) });

beforeEach(() => {
  vi.useFakeTimers();
  MockWebSocket.instances = [];
  session.clear(); local.clear();
  standalone = false;
  vi.stubGlobal('WebSocket', MockWebSocket);
  vi.stubGlobal('location', { protocol: 'https:' });
  vi.stubGlobal('window', {
    setTimeout, clearTimeout,
    addEventListener: (t: string, fn: () => void) => listeners.set(t, [...(listeners.get(t) ?? []), fn]),
    matchMedia: (q: string) => ({ matches: standalone && q.includes('standalone') }),
  });
  vi.stubGlobal('document', doc);
  vi.stubGlobal('navigator', {});
  vi.stubGlobal('sessionStorage', storageOf(session));
  vi.stubGlobal('localStorage', storageOf(local));
});
afterEach(() => { leaveSession(); vi.useRealTimers(); vi.unstubAllGlobals(); });

function matchedIphone() {
  const h = handlers();
  connect(h);
  joinQueue('iphone', 'iPhone 13', [1, 2, 3]);
  const ws = MockWebSocket.instances.at(-1)!;
  ws.open();
  ws.receive(found);
  return { h, ws };
}

describe('PvP no iPhone (Safari/iOS): suspensão de aba e socket zumbi', () => {
  it('ao desbloquear a tela, detecta o socket morto e retoma a sala em segundos', () => {
    const { h, ws } = matchedIphone();
    // Tela bloqueada: aba congelada; o servidor já derrubou a conexão, mas o Safari ainda diz OPEN.
    doc.visibilityState = 'hidden';
    fire('doc:visibilitychange');
    doc.visibilityState = 'visible';
    fire('doc:visibilitychange');
    expect(ws.sent.at(-1)).toMatchObject({ type: 'ping' });
    vi.advanceTimersByTime(WAKE_PROBE_MS);
    // Sem esperar os 40 s do heartbeat: socket novo já pedindo a retomada.
    const fresh = MockWebSocket.instances.at(-1)!;
    expect(fresh).not.toBe(ws);
    expect(ws.readyState).toBe(MockWebSocket.CLOSED);
    fresh.open();
    expect(fresh.sent[0]).toEqual({ type: 'session.resume', roomId: 'room-ios', resumeToken: 'tok-ios' });
    fresh.receive({ type: 'duel.snapshot', roomId: 'room-ios', revision: 9, state: {}, events: [] });
    expect(h.onSnapshot).toHaveBeenLastCalledWith(expect.objectContaining({ revision: 9 }));
    expect(MockWebSocket.instances).toHaveLength(2);
  });

  it('não reconecta à toa quando o socket ainda está vivo ao voltar', () => {
    const { ws } = matchedIphone();
    fire('doc:visibilitychange');
    ws.receive({ type: 'pong' });
    vi.advanceTimersByTime(WAKE_PROBE_MS * 3);
    expect(MockWebSocket.instances).toHaveLength(1);
    expect(ws.readyState).toBe(MockWebSocket.OPEN);
  });

  it('volta do bfcache do Safari (pageshow) com o socket fechado sem evento e reconecta na hora', () => {
    const { ws } = matchedIphone();
    ws.silentlyClose();
    fire('pageshow');
    expect(MockWebSocket.instances).toHaveLength(2);
    MockWebSocket.instances[1].open();
    expect(MockWebSocket.instances[1].sent[0]).toMatchObject({ type: 'session.resume', roomId: 'room-ios' });
  });

  it('jogada enviada por um socket zumbi não se perde em silêncio: reconecta e ressincroniza', () => {
    const { ws } = matchedIphone();
    expect(sendAction('a1', 5, { type: 'endTurn' } as never)).toBe(true);
    vi.advanceTimersByTime(ACTION_ACK_TIMEOUT_MS);
    expect(MockWebSocket.instances).toHaveLength(2);
    expect(ws.readyState).toBe(MockWebSocket.CLOSED);
  });

  it('jogada respondida pelo servidor não provoca reconexão', () => {
    const { ws } = matchedIphone();
    sendAction('a1', 5, { type: 'endTurn' } as never);
    ws.receive({ type: 'duel.snapshot', roomId: 'room-ios', revision: 6, state: {}, events: [] });
    vi.advanceTimersByTime(ACTION_ACK_TIMEOUT_MS * 2);
    expect(MockWebSocket.instances).toHaveLength(1);
  });

  it('timers congelados: ao "acordar" depois de muito tempo, o heartbeat troca o socket sem esperar backoff', () => {
    const { ws } = matchedIphone();
    vi.setSystemTime(Date.now() + CLIENT_IDLE_TIMEOUT_MS + 1); // relógio andou com a aba congelada
    vi.advanceTimersByTime(15_000);
    expect(ws.readyState).toBe(MockWebSocket.CLOSED);
    expect(MockWebSocket.instances).toHaveLength(2);
  });

  it('app da tela inicial: iOS encerrou o app (sessionStorage apagado) e a partida é retomada', () => {
    standalone = true;
    matchedIphone();
    session.clear();
    const saved = new Map(local);
    leaveSession();
    saved.forEach((v, k) => local.set(k, v));
    expect(readStoredSession()).toEqual({ roomId: 'room-ios', resumeToken: 'tok-ios' });
    expect(resumeStoredSession(handlers())).toBe(true);
  });

  it('app da tela inicial: sessão antiga demais não é retomada', () => {
    standalone = true;
    matchedIphone();
    session.clear();
    vi.setSystemTime(Date.now() + STANDALONE_SESSION_TTL_MS + 1);
    expect(readStoredSession()).toBeNull();
  });

  it('no navegador comum a sessão não vai para o localStorage (não vaza para outras abas)', () => {
    matchedIphone();
    expect(local.size).toBe(0);
  });
});

describe('compatibilidade com Safari antigo', () => {
  it('fornece structuredClone e Array.at quando faltam', () => {
    const fake = {} as typeof globalThis;
    installBrowserCompat(fake);
    const original = { players: { player: { lp: 8000, hand: [1, 2] } } };
    const copy = fake.structuredClone(original);
    expect(copy).toEqual(original);
    expect(copy).not.toBe(original);
    expect([1, 2, 3].at(-1)).toBe(3);
  });
});
