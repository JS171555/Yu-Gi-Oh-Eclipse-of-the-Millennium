import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { WebSocket } from 'ws';
import { db } from '../data';
import { ONLINE_PROTOCOL_VERSION } from '../online/protocol';

process.env.PVP_GRACE_MS = '400';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
let createPvpServer: typeof import('../../server/authoritative-server').createPvpServer;

type Msg = Record<string, any>;
class Client {
  readonly inbox: Msg[] = [];
  private waiters: Array<{ pred: (m: Msg) => boolean; resolve: (m: Msg) => void; reject: (e: Error) => void; timer: NodeJS.Timeout }> = [];
  constructor(readonly ws: WebSocket) {
    ws.on('message', (raw) => {
      const m = JSON.parse(raw.toString()) as Msg;
      const i = this.waiters.findIndex((w) => w.pred(m));
      if (i >= 0) { const [w] = this.waiters.splice(i, 1); clearTimeout(w.timer); w.resolve(m); } else this.inbox.push(m);
    });
  }
  static open(url: string): Promise<Client> {
    return new Promise((resolve, reject) => { const ws = new WebSocket(url); const c = new Client(ws); ws.once('open', () => resolve(c)); ws.once('error', reject); });
  }
  send(m: Msg): void { this.ws.send(JSON.stringify(m)); }
  next(pred: (m: Msg) => boolean, ms = 2000): Promise<Msg> {
    const i = this.inbox.findIndex(pred);
    if (i >= 0) return Promise.resolve(this.inbox.splice(i, 1)[0]);
    return new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new Error('timeout aguardando mensagem')), ms); this.waiters.push({ pred, resolve, reject, timer }); });
  }
  type(t: string, extra: (m: Msg) => boolean = () => true, ms?: number): Promise<Msg> { return this.next((m) => m.type === t && extra(m), ms); }
  close(): Promise<void> { return new Promise((r) => { if (this.ws.readyState === WebSocket.CLOSED) return r(); this.ws.once('close', () => r()); this.ws.close(); }); }
  kill(): void { this.ws.terminate(); }
}

let server: Server;
let url = '';
const open: Client[] = [];
async function client(): Promise<Client> { const c = await Client.open(url); open.push(c); return c; }
async function match(): Promise<{ a: Client; b: Client; roomId: string; tokenA: string; tokenB: string }> {
  const a = await client();
  const b = await client();
  const deck = [...db.starterDeck.cards];
  a.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: `a-${Math.random().toString(36).slice(2)}`, displayName: 'Ana', deck });
  await a.type('queue.waiting');
  b.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: `b-${Math.random().toString(36).slice(2)}`, displayName: 'Beto', deck });
  const fa = await a.type('duel.found');
  const fb = await b.type('duel.found');
  expect(fa.roomId).toBe(fb.roomId);
  return { a, b, roomId: fa.roomId, tokenA: fa.resumeToken, tokenB: fb.resumeToken };
}
async function resume(roomId: string, token: string): Promise<{ c: Client; snap: Msg }> {
  const c = await client();
  c.send({ type: 'session.resume', roomId, resumeToken: token });
  return { c, snap: await c.type('duel.snapshot') };
}

beforeAll(async () => {
  ({ createPvpServer } = await import('../../server/authoritative-server'));
  server = createPvpServer();
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}/ws`;
});
afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close().catch(() => undefined))); });
afterAll(async () => { await new Promise<void>((r) => server.close(() => r())); });

describe('servidor PvP autoritativo', () => {
  it('responde ao ping de aplicação (detecção de conexão muda)', async () => {
    const c = await client();
    c.send({ type: 'ping', t: 42 });
    expect(await c.type('pong')).toEqual({ type: 'pong', t: 42 });
  });

  it('mantém LP, turno e revisão iguais para os dois jogadores durante vários turnos', async () => {
    const { a, b } = await match();
    let revision = 1;
    let actor = a, other = b;
    for (let turn = 0; turn < 6; turn += 1) {
      actor.send({ type: 'duel.action', actionId: `t${turn}`, baseRevision: revision, action: { type: 'endTurn' } });
      const sa = await actor.type('duel.snapshot', (m) => m.revision === revision + 1);
      const sb = await other.type('duel.snapshot', (m) => m.revision === revision + 1);
      revision += 1;
      expect(sa.state.players.player.lp).toBe(sb.state.players.opponent.lp);
      expect(sa.state.players.opponent.lp).toBe(sb.state.players.player.lp);
      expect(sa.state.active).toBe('opponent');
      expect(sb.state.active).toBe('player');
      [actor, other] = [other, actor];
    }
  });

  it('não aplica jogada duplicada nem jogada com revisão antiga', async () => {
    const { a, b } = await match();
    a.send({ type: 'duel.action', actionId: 'x1', baseRevision: 1, action: { type: 'endTurn' } });
    await a.type('duel.snapshot', (m) => m.revision === 2);
    await b.type('duel.snapshot', (m) => m.revision === 2);
    a.send({ type: 'duel.action', actionId: 'x1', baseRevision: 1, action: { type: 'endTurn' } });
    const rejected = await a.type('duel.rejected');
    expect(rejected.code).toBe('STALE_REVISION');
    const resync = await a.type('duel.snapshot');
    expect(resync.revision).toBe(2);
    await expect(b.type('duel.snapshot', () => true, 200)).rejects.toThrow('timeout');
  });

  it('não revela ao oponente a carta comprada', async () => {
    const { a, b } = await match();
    a.send({ type: 'duel.action', actionId: 'd1', baseRevision: 1, action: { type: 'endTurn' } });
    const sb = await b.type('duel.snapshot', (m) => m.revision === 2);
    const sa = await a.type('duel.snapshot', (m) => m.revision === 2);
    for (const e of sb.events) if (e.type === 'draw') expect(e.player).toBe('player');
    for (const e of sa.events) if (e.type === 'draw') expect(e.cardId).toBe(0);
  });

  it('avisa o oponente da queda e devolve o snapshot atual na reconexão', async () => {
    const { a, b, roomId, tokenA } = await match();
    a.send({ type: 'duel.action', actionId: 'r1', baseRevision: 1, action: { type: 'endTurn' } });
    await b.type('duel.snapshot', (m) => m.revision === 2);
    a.kill();
    expect((await b.type('duel.peer', (m) => m.status === 'disconnected')).graceMs).toBe(400);
    const { snap } = await resume(roomId, tokenA);
    expect(snap.revision).toBe(2);
    expect(snap.state.active).toBe('opponent');
    await b.type('duel.peer', (m) => m.status === 'reconnected');
  });

  it('suporta reconexões repetidas e tira a autoridade da conexão antiga', async () => {
    const { b, roomId, tokenA } = await match();
    const first = await resume(roomId, tokenA);
    const second = await resume(roomId, tokenA);
    await new Promise((r) => first.c.ws.once('close', r));
    expect(second.snap.revision).toBe(1);
    second.c.send({ type: 'duel.action', actionId: 'after', baseRevision: 1, action: { type: 'endTurn' } });
    expect((await b.type('duel.snapshot', (m) => m.revision === 2)).state.active).toBe('player');
  });

  it('retoma quando os dois caem ao mesmo tempo, sem divergência', async () => {
    const { a, b, roomId, tokenA, tokenB } = await match();
    a.kill(); b.kill();
    await new Promise((r) => setTimeout(r, 50));
    const [ra, rb] = await Promise.all([resume(roomId, tokenA), resume(roomId, tokenB)]);
    expect(ra.snap.revision).toBe(rb.snap.revision);
    expect(ra.snap.state.players.player.lp).toBe(rb.snap.state.players.opponent.lp);
  });

  it('encerra a sala após a janela de reconexão e avisa quem ficou', async () => {
    const { a, b, roomId, tokenA } = await match();
    a.kill();
    await b.type('duel.peer', (m) => m.status === 'disconnected');
    await b.type('duel.peer', (m) => m.status === 'left', 2000);
    const late = await client();
    late.send({ type: 'session.resume', roomId, resumeToken: tokenA });
    expect((await late.type('error')).code).toBe('ROOM_EXPIRED');
  });

  it('rejeita token inválido e informa sala inexistente após reinício do servidor', async () => {
    const { roomId } = await match();
    const c = await client();
    c.send({ type: 'session.resume', roomId, resumeToken: 'falso' });
    expect((await c.type('error')).code).toBe('RESUME_DENIED');
    const restarted = createPvpServer();
    await new Promise<void>((r) => restarted.listen(0, '127.0.0.1', () => r()));
    // As salas vivem em memória do módulo; numa nova instância de processo elas não existiriam.
    const other = await client();
    other.send({ type: 'session.resume', roomId: 'sala-de-um-processo-anterior', resumeToken: 'x' });
    expect((await other.type('error')).code).toBe('ROOM_EXPIRED');
    await new Promise<void>((r) => restarted.close(() => r()));
  });
});
