import { afterEach, describe, expect, it, vi } from 'vitest';
import { connect, leaveSession, sendAction } from '../online/onlineClient';
import { parseClientMessage } from '../online/protocol';

class MockWebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  static instances: MockWebSocket[] = [];

  readyState = MockWebSocket.CONNECTING;
  onopen: ((this: WebSocket, event: Event) => unknown) | null = null;
  onmessage: ((this: WebSocket, event: MessageEvent) => unknown) | null = null;
  onclose: ((this: WebSocket, event: CloseEvent) => unknown) | null = null;
  onerror: ((this: WebSocket, event: Event) => unknown) | null = null;
  readonly sent: string[] = [];

  constructor(readonly url: string) {
    MockWebSocket.instances.push(this);
  }

  send(message: string): void {
    this.sent.push(message);
  }

  close(): void {
    this.readyState = MockWebSocket.CLOSED;
  }

  open(): void {
    this.readyState = MockWebSocket.OPEN;
    this.onopen?.call(this as unknown as WebSocket, {} as Event);
  }

  receive(message: unknown): void {
    this.onmessage?.call(this as unknown as WebSocket, { data: JSON.stringify(message) } as MessageEvent);
  }

  drop(): void {
    this.readyState = MockWebSocket.CLOSED;
    this.onclose?.call(this as unknown as WebSocket, {} as CloseEvent);
  }
}

afterEach(() => {
  leaveSession();
  vi.unstubAllGlobals();
});

describe('reconexão de partida PvP', () => {
  it('retoma a sala usando o campo resumeToken aceito pelo servidor', () => {
    const timers: Array<() => void> = [];
    vi.stubGlobal('WebSocket', MockWebSocket);
    vi.stubGlobal('location', { protocol: 'https:', host: 'pvp.test' });
    vi.stubGlobal('window', {
      setTimeout: (callback: () => void) => { timers.push(callback); return timers.length; },
      clearTimeout: vi.fn(),
    });

    const handlers = {
      onStatus: vi.fn(),
      onMatched: vi.fn(),
      onSnapshot: vi.fn(),
      onRejected: vi.fn(),
      onPeer: vi.fn(),
      onRematch: vi.fn(),
    };

    connect(handlers);
    const firstSocket = MockWebSocket.instances[0];
    expect(firstSocket.url).toBe('wss://eclipse-pvp-server.onrender.com/ws');
    firstSocket.open();
    firstSocket.receive({
      type: 'duel.found',
      roomId: 'room-123',
      seat: 'player',
      opponentName: 'Oponente',
      resumeToken: 'resume-secret',
      revision: 1,
      state: {},
    });

    firstSocket.drop();
    expect(sendAction('action-offline', 1, { type: 'endTurn' })).toBe(false);
    expect(timers).toHaveLength(1);
    timers[0]();

    const reconnectedSocket = MockWebSocket.instances[1];
    reconnectedSocket.open();
    const resume = JSON.parse(reconnectedSocket.sent[0] ?? 'null') as unknown;

    expect(resume).toEqual({
      type: 'session.resume',
      roomId: 'room-123',
      resumeToken: 'resume-secret',
    });
    expect(parseClientMessage(JSON.stringify(resume))).toEqual(resume);
  });
});
