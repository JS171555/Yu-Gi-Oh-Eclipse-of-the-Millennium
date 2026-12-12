import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { WebSocket } from 'ws';
import { db } from '../data';
import { ONLINE_PROTOCOL_VERSION } from '../online/protocol';

// Servidor real com heartbeat curto, para reproduzir em segundos o iPhone congelado.
process.env.PVP_GRACE_MS = '5000';
process.env.PVP_HEARTBEAT_MS = '100';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
let createPvpServer: typeof import('../../server/authoritative-server').createPvpServer;

type Msg = Record<string, any>;
class Client {
  readonly inbox: Msg[] = [];
  private waiters: Array<{ pred: (m: Msg) => boolean; resolve: (m: Msg) => void; timer: NodeJS.Timeout }> = [];
  constructor(readonly ws: WebSocket) {
    ws.on('message', (raw) => {
      const m = JSON.parse(raw.toString()) as Msg;
      const i = this.waiters.findIndex((w) => w.pred(m));
      if (i >= 0) { const [w] = this.waiters.splice(i, 1); clearTimeout(w.timer); w.resolve(m); } else this.inbox.push(m);
    });
  }
  static open(url: string): Promise<Client> { return new Promise((resolve, reject) => { const ws = new WebSocket(url); const c = new Client(ws); ws.once('open', () => resolve(c)); ws.once('error', reject); }); }
  send(m: Msg): void { this.ws.send(JSON.stringify(m)); }
  type(t: string, extra: (m: Msg) => boolean = () => true, ms = 3000): Promise<Msg> {
    const pred = (m: Msg) => m.type === t && extra(m);
    const i = this.inbox.findIndex(pred);
    if (i >= 0) return Promise.resolve(this.inbox.splice(i, 1)[0]);
    return new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new Error(`timeout aguardando ${t}`)), ms); this.waiters.push({ pred, resolve, timer }); });
  }
  /** Simula a aba do Safari congelada: para de ler o socket, logo não responde ao ping do servidor. */
  freeze(): void { (this.ws as unknown as { _socket: { pause: () => void } })._socket.pause(); }
}

let server: Server;
let url = '';
const all: Client[] = [];
const client = async () => { const c = await Client.open(url); all.push(c); return c; };

beforeAll(async () => {
  ({ createPvpServer } = await import('../../server/authoritative-server'));
  server = createPvpServer();
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}/ws`;
});
afterAll(async () => { all.forEach((c) => c.ws.terminate()); await new Promise<void>((r) => server.close(() => r())); });

describe('servidor PvP: iPhone (aba congelada) contra Android', () => {
  it('derruba o iPhone congelado, avisa o Android, retoma o iPhone e mantém os dois sincronizados', async () => {
    const deck = [...db.starterDeck.cards];
    const android = await client();
    const iphone = await client();
    android.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'android-1', displayName: 'Android', deck });
    await android.type('queue.waiting');
    iphone.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'iphone-1', displayName: 'iPhone', deck });
    const fa = await android.type('duel.found');
    const fi = await iphone.type('duel.found');
    expect(fa.seat).toBe('player');

    // Android joga enquanto o iPhone ainda está ativo.
    android.send({ type: 'duel.action', actionId: 'and-1', baseRevision: 1, action: { type: 'endTurn' } });
    await android.type('duel.snapshot', (m) => m.revision === 2);
    await iphone.type('duel.snapshot', (m) => m.revision === 2);

    // iPhone bloqueia a tela: a aba congela e para de responder.
    iphone.freeze();
    const peer = await android.type('duel.peer', (m) => m.status === 'disconnected');
    expect(peer.graceMs).toBe(5000);

    // iPhone volta: socket novo, retoma com o token e recebe exatamente o estado atual.
    const iphone2 = await client();
    iphone2.send({ type: 'session.resume', roomId: fi.roomId, resumeToken: fi.resumeToken });
    const resumed = await iphone2.type('duel.snapshot');
    expect(resumed.revision).toBe(2);
    expect(resumed.state.active).toBe('player'); // vez do iPhone (assento do servidor "opponent")
    await android.type('duel.peer', (m) => m.status === 'reconnected');

    // Partida continua: iPhone joga, Android vê a mesma revisão, LP e turno.
    iphone2.send({ type: 'duel.action', actionId: 'ios-1', baseRevision: 2, action: { type: 'endTurn' } });
    const si = await iphone2.type('duel.snapshot', (m) => m.revision === 3);
    const sa = await android.type('duel.snapshot', (m) => m.revision === 3);
    expect(si.state.players.player.lp).toBe(sa.state.players.opponent.lp);
    expect(si.state.players.opponent.lp).toBe(sa.state.players.player.lp);
    expect(sa.state.active).toBe('player');
    expect(si.state.active).toBe('opponent');
    expect(sa.state.turn).toBe(si.state.turn);
  });
});
