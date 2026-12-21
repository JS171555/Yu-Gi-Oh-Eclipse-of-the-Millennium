import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { leaveSession, readStoredSession, RECONNECT_MAX_MS, resumeStoredSession, connect, joinQueue } from '../online/onlineClient';
import { useGameStore } from '../store/gameStore';

/**
 * Cenário relatado: iPhone 13 × Android. Quando o iPhone bloqueia a tela, o Android recebia o painel
 * "Conexão interrompida" com "Voltar ao lobby PvP"; tocar nele encerrava a partida dos dois.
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
  drop(): void { this.readyState = MockWebSocket.CLOSED; this.onclose?.(); }
}

const session = new Map<string, string>();
const local = new Map<string, string>();
const storageOf = (m: Map<string, string>) => ({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) });
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';

function stubBrowser(userAgent: string) {
  vi.stubGlobal('WebSocket', MockWebSocket);
  vi.stubGlobal('location', { protocol: 'https:' });
  vi.stubGlobal('window', { setTimeout, clearTimeout, addEventListener: () => undefined, matchMedia: () => ({ matches: false }) });
  vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: () => undefined });
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints: 5 });
  vi.stubGlobal('sessionStorage', storageOf(session));
  vi.stubGlobal('localStorage', storageOf(local));
}

const state = { active: 'opponent', winner: null } as never;

beforeEach(() => {
  vi.useFakeTimers();
  MockWebSocket.instances = [];
  session.clear(); local.clear();
});
afterEach(() => { useGameStore.getState().leaveGame(); leaveSession(); vi.useRealTimers(); vi.unstubAllGlobals(); });

function androidInDuel() {
  stubBrowser(ANDROID_UA);
  useGameStore.getState().startOnline('Android');
  const ws = MockWebSocket.instances.at(-1)!;
  ws.open();
  ws.receive({ type: 'duel.found', roomId: 'room-x', seat: 'player', opponentName: 'iPhone', resumeToken: 'tok-a', revision: 2, state });
  return ws;
}

describe('PvP iPhone × Android: queda do oponente', () => {
  it('quando o iPhone cai, o Android continua no duelo sem o painel de saída e vê só um aviso', () => {
    const ws = androidInDuel();
    expect(useGameStore.getState().onlineStatus).toBe('matched');
    ws.receive({ type: 'duel.peer', status: 'disconnected', graceMs: 300_000 });
    const s = useGameStore.getState();
    expect(s.onlineStatus).toBe('matched'); // painel "Conexão interrompida" não aparece
    expect(s.onlinePeerStatus).toBe('disconnected');
    expect(s.onlinePeerGraceUntil).toBe(Date.now() + 300_000);
    expect(s.online).toBe(true);
    expect(s.game).not.toBeNull();
  });

  it('quando o iPhone volta, o aviso some e o Android segue na mesma sala', () => {
    const ws = androidInDuel();
    ws.receive({ type: 'duel.peer', status: 'disconnected', graceMs: 300_000 });
    ws.receive({ type: 'duel.peer', status: 'reconnected' });
    const s = useGameStore.getState();
    expect(s.onlinePeerStatus).toBe('connected');
    expect(s.onlinePeerGraceUntil).toBeNull();
    expect(s.onlineRoomId).toBe('room-x');
    expect(ws.sent.some((m) => m.type === 'session.leave')).toBe(false);
  });
});

describe('PvP no iPhone: a própria conexão', () => {
  it('jogada enviada sem conexão reconecta na hora, sem esperar o backoff', () => {
    stubBrowser(IPHONE_UA);
    useGameStore.getState().startOnline('iPhone');
    const ws = MockWebSocket.instances.at(-1)!;
    ws.open();
    ws.receive({ type: 'duel.found', roomId: 'room-i', seat: 'player', opponentName: 'Android', resumeToken: 'tok-i', revision: 2, state: { active: 'player', winner: null } });
    // várias quedas seguidas deixam o backoff longo
    for (let i = 0; i < 5; i += 1) { MockWebSocket.instances.at(-1)!.drop(); vi.advanceTimersByTime(RECONNECT_MAX_MS); }
    MockWebSocket.instances.at(-1)!.drop();
    const before = MockWebSocket.instances.length;
    expect(useGameStore.getState().dispatch({ type: 'endTurn' } as never)).toBe(false);
    expect(MockWebSocket.instances.length).toBe(before + 1);
    MockWebSocket.instances.at(-1)!.open();
    expect(MockWebSocket.instances.at(-1)!.sent[0]).toEqual({ type: 'session.resume', roomId: 'room-i', resumeToken: 'tok-i' });
  });

  it('Safari do iPhone recarrega a aba descartada sem sessionStorage e mesmo assim retoma a partida', () => {
    stubBrowser(IPHONE_UA);
    const h = { onStatus: vi.fn(), onMatched: vi.fn(), onSnapshot: vi.fn(), onRejected: vi.fn(), onPeer: vi.fn(), onRematch: vi.fn(), onSessionLost: vi.fn() };
    connect(h);
    joinQueue('iphone', 'iPhone', [1, 2, 3]);
    const ws = MockWebSocket.instances.at(-1)!;
    ws.open();
    ws.receive({ type: 'duel.found', roomId: 'room-s', seat: 'opponent', opponentName: 'Android', resumeToken: 'tok-s', revision: 4, state: {} });
    ws.drop();
    session.clear(); // iOS descartou a aba por memória
    expect(readStoredSession()).toEqual({ roomId: 'room-s', resumeToken: 'tok-s' });
    expect(resumeStoredSession(h)).toBe(true);
  });

  it('no Android/Windows a sessão continua só na aba (sem localStorage)', () => {
    stubBrowser(ANDROID_UA);
    const h = { onStatus: vi.fn(), onMatched: vi.fn(), onSnapshot: vi.fn(), onRejected: vi.fn(), onPeer: vi.fn(), onRematch: vi.fn(), onSessionLost: vi.fn() };
    connect(h);
    joinQueue('android', 'Android', [1, 2, 3]);
    const ws = MockWebSocket.instances.at(-1)!;
    ws.open();
    ws.receive({ type: 'duel.found', roomId: 'room-a', seat: 'player', opponentName: 'iPhone', resumeToken: 'tok-a', revision: 4, state: {} });
    expect(local.size).toBe(0);
    expect(session.size).toBe(1);
  });

  it('a sala expirada no servidor encerra a tentativa e libera a volta ao lobby', () => {
    stubBrowser(IPHONE_UA);
    const h = { onStatus: vi.fn(), onMatched: vi.fn(), onSnapshot: vi.fn(), onRejected: vi.fn(), onPeer: vi.fn(), onRematch: vi.fn(), onSessionLost: vi.fn() };
    connect(h);
    joinQueue('iphone', 'iPhone', [1, 2, 3]);
    const ws = MockWebSocket.instances.at(-1)!;
    ws.open();
    ws.receive({ type: 'duel.found', roomId: 'room-e', seat: 'player', opponentName: 'Android', resumeToken: 'tok-e', revision: 4, state: {} });
    ws.drop();
    vi.advanceTimersByTime(RECONNECT_MAX_MS);
    const next = MockWebSocket.instances.at(-1)!;
    next.open();
    next.receive({ type: 'error', code: 'ROOM_EXPIRED', message: 'A sala expirou; entre novamente na fila' });
    expect(h.onSessionLost).toHaveBeenCalled();
    expect(h.onStatus).toHaveBeenLastCalledWith('error', expect.any(String));
    expect(readStoredSession()).toBeNull();
  });
});

describe('PvP: início de partida (apresentação dos duelistas)', () => {
  it('cada sala nova incrementa onlineMatchSeq, inclusive sem leaveGame entre as partidas', () => {
    const ws = androidInDuel();
    const first = useGameStore.getState().onlineMatchSeq;
    expect(first).toBeGreaterThan(0);
    ws.receive({ type: 'duel.found', roomId: 'room-y', seat: 'player', opponentName: 'Outro', resumeToken: 'tok-b', revision: 2, state });
    expect(useGameStore.getState().onlineMatchSeq).toBe(first + 1);
  });

  it('reconexão na mesma sala não reinicia a apresentação', () => {
    const ws = androidInDuel();
    const first = useGameStore.getState().onlineMatchSeq;
    ws.receive({ type: 'duel.found', roomId: 'room-x', seat: 'player', opponentName: 'iPhone', resumeToken: 'tok-a', revision: 3, state });
    expect(useGameStore.getState().onlineMatchSeq).toBe(first);
  });

  it('revanche (estado com vencedor → estado sem vencedor) conta como partida nova', () => {
    const ws = androidInDuel();
    const full = (winner: string | null) => ({ active: 'player', winner, players: { player: { monsters: [], hand: [] }, opponent: { monsters: [], hand: [] } } });
    ws.receive({ type: 'duel.found', roomId: 'room-x', seat: 'player', opponentName: 'iPhone', resumeToken: 'tok-a', revision: 3, state: full(null) });
    const first = useGameStore.getState().onlineMatchSeq;
    ws.receive({ type: 'duel.snapshot', roomId: 'room-x', revision: 4, state: full('player'), events: [] });
    expect(useGameStore.getState().onlineMatchSeq).toBe(first);
    ws.receive({ type: 'duel.snapshot', roomId: 'room-x', revision: 5, state: full(null), events: [] });
    expect(useGameStore.getState().onlineMatchSeq).toBe(first + 1);
  });
});
