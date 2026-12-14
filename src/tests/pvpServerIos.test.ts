import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { WebSocket } from 'ws';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MonsterActions } from '../components/MonsterActions';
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

describe('servidor PvP: iPhone (aba congelada) contra Windows', () => {
  it.each(['attack', 'defense'] as const)('preserva duelo e sigilo após iPhone baixar em %s e reconectar', async (position) => {
    const deck = db.cards.filter((card) => card.kind === 'monster').slice(0, 40).map((card) => card.id);
    const windows = await client();
    const iphone = await client();
    windows.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'windows-1', displayName: 'Windows', deck });
    iphone.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'iphone-1', displayName: 'iPhone', deck });
    const fa = await windows.type('duel.found');
    const fi = await iphone.type('duel.found');
    expect(fa.seat).toBe('player');

    // Windows posiciona um monstro revelado no primeiro turno e passa a vez ao iPhone.
    const windowsMonster = fa.state.players.player.hand[0] as number;
    windows.send({ type: 'duel.action', actionId: `win-play-${position}`, baseRevision: 1, action: { type: 'play', handIndices: [0], placement: { position: 'attack', faceDown: false } } });
    await windows.type('duel.snapshot', (m) => m.revision === 2);
    await iphone.type('duel.snapshot', (m) => m.revision === 2);
    windows.send({ type: 'duel.action', actionId: `win-end-${position}`, baseRevision: 2, action: { type: 'endTurn' } });
    await windows.type('duel.snapshot', (m) => m.revision === 3);
    const iphoneTurn = await iphone.type('duel.snapshot', (m) => m.revision === 3);
    expect(iphoneTurn.state.active).toBe('player');

    // iPhone coloca um monstro oculto; o Windows só recebe estado/evento redigido.
    const iosHandIndex = iphoneTurn.state.players.player.hand.findIndex((id: number) => db.getCard(id).kind === 'monster');
    expect(iosHandIndex).toBeGreaterThanOrEqual(0);
    const iosMonster = iphoneTurn.state.players.player.hand[iosHandIndex] as number;
    iphone.send({ type: 'duel.action', actionId: `ios-set-${position}`, baseRevision: 3, action: { type: 'play', handIndices: [iosHandIndex], placement: { position, faceDown: true } } });
    const iosHidden = await iphone.type('duel.snapshot', (m) => m.revision === 4);
    const windowsHidden = await windows.type('duel.snapshot', (m) => m.revision === 4);
    expect(iosHidden.state.players.player.monsters[0]).toMatchObject({ cardId: iosMonster, faceDown: true, position });
    expect(windowsHidden.state.players.opponent.monsters[0]).toMatchObject({ cardId: 0, faceDown: true, position });
    expect(windowsHidden.events.find((event: Msg) => event.type === 'summon')).toMatchObject({ cardId: 0, faceDown: true });
    expect(windowsHidden.state.players.player.monsters[0]?.cardId).toBe(windowsMonster);

    // Simula o Safari congelado depois da carta baixada e retoma a mesma revisão/sala.
    iphone.freeze();
    const peer = await windows.type('duel.peer', (m) => m.status === 'disconnected');
    expect(peer.graceMs).toBe(5000);
    const iphone2 = await client();
    iphone2.send({ type: 'session.resume', roomId: fi.roomId, resumeToken: fi.resumeToken });
    const resumed = await iphone2.type('duel.snapshot');
    expect(resumed.revision).toBe(4);
    expect(resumed.state.players.player.monsters[0]).toMatchObject({ cardId: iosMonster, faceDown: true, position });
    await windows.type('duel.peer', (m) => m.status === 'reconnected');

    // A partida continua: o Windows abre as ações do seu monstro contra o alvo oculto.
    iphone2.send({ type: 'duel.action', actionId: `ios-end-${position}`, baseRevision: 4, action: { type: 'endTurn' } });
    const si = await iphone2.type('duel.snapshot', (m) => m.revision === 5);
    const sa = await windows.type('duel.snapshot', (m) => m.revision === 5);
    expect(si.state.players.player.lp).toBe(sa.state.players.opponent.lp);
    expect(si.state.players.opponent.lp).toBe(sa.state.players.player.lp);
    expect(sa.state.active).toBe('player');
    expect(si.state.active).toBe('opponent');
    expect(sa.state.turn).toBe(si.state.turn);
    expect(sa.state.players.opponent.monsters[0]).toMatchObject({ cardId: 0, faceDown: true, position });
    const markup = renderToStaticMarkup(createElement(MonsterActions, { game: sa.state, slot: 0, compact: true }));
    expect(markup).toContain('aria-label="Atacar"');
    expect(markup.match(/<button\b[^>]*aria-label="Atacar"[^>]*>/)?.[0]).not.toContain('disabled');
    expect(windows.ws.readyState).toBe(WebSocket.OPEN);
    expect(iphone2.ws.readyState).toBe(WebSocket.OPEN);
    expect(windows.inbox.some((message) => message.type === 'duel.peer' && message.status === 'left')).toBe(false);
  });
});
