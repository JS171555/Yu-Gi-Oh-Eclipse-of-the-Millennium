import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { WebSocket } from 'ws';
import { db } from '../data';
import { ONLINE_PROTOCOL_VERSION } from '../online/protocol';
import { createRankedRuntime } from '../../server/ranked/runtime';
import { getTierConfig } from '../ranked/rankConfig';
import { createRankedDb, type RankedDb } from './support/rankedDb';

vi.setConfig({ testTimeout: 60_000 });
const forced = vi.hoisted(() => ({ winner: null as null | 'player' | 'opponent' }));
vi.mock('../engine/gameEngine', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../engine/gameEngine')>();
  return {
    ...actual,
    applyAction: (state: Parameters<typeof actual.applyAction>[0], action: Parameters<typeof actual.applyAction>[1]) => {
      const result = actual.applyAction(state, action);
      if (forced.winner && action.type === 'endTurn') { result.state.winner = forced.winner; result.state.winReason = 'life-points'; }
      return result;
    },
  };
});
process.env.PVP_GRACE_MS = '300';
process.env.RANKED_SEASON_CHECK_MS = '3600000';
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
  static open(url: string): Promise<Client> { return new Promise((resolve, reject) => { const ws = new WebSocket(url); const c = new Client(ws); ws.once('open', () => resolve(c)); ws.once('error', reject); }); }
  send(m: Msg): void { this.ws.send(JSON.stringify(m)); }
  next(pred: (m: Msg) => boolean, ms = 5000): Promise<Msg> {
    const i = this.inbox.findIndex(pred);
    if (i >= 0) return Promise.resolve(this.inbox.splice(i, 1)[0]);
    return new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new Error('timeout aguardando mensagem')), ms); this.waiters.push({ pred, resolve, reject, timer }); });
  }
  type(t: string, ms?: number): Promise<Msg> { return this.next((m) => m.type === t, ms); }
  close(): Promise<void> { return new Promise((r) => { if (this.ws.readyState === WebSocket.CLOSED) return r(); this.ws.once('close', () => r()); this.ws.close(); }); }
  kill(): void { this.ws.terminate(); }
}

let env: RankedDb;
let server: Server;
let url = '';
const open: Client[] = [];
const deck = [...db.starterDeck.cards];
const users = new Map<string, string>(); // token -> userId
async function client(): Promise<Client> { const c = await Client.open(url); open.push(c); return c; }
async function newUser(): Promise<{ id: string; token: string }> { const id = await env.addUser(); const token = `jwt-${id}`; users.set(token, id); return { id, token }; }
const profile = async (id: string) => (await env.db.query<Record<string, number>>('select * from public.ranked_profiles where user_id = $1', [id])).rows[0];
const rankedJoin = (c: Client, token: string, extra: Msg = {}) => c.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'ignored-by-ranked', displayName: 'Duelista', deck, mode: 'ranked', accessToken: token, ...extra });

async function rankedMatch(): Promise<{ a: Client; b: Client; ua: { id: string; token: string }; ub: { id: string; token: string }; fa: Msg; fb: Msg }> {
  const ua = await newUser(); const ub = await newUser();
  const a = await client(); const b = await client();
  rankedJoin(a, ua.token); await a.type('queue.waiting');
  rankedJoin(b, ub.token);
  const fa = await a.type('duel.found'); const fb = await b.type('duel.found');
  return { a, b, ua, ub, fa, fb };
}
/**
 * Encerra o duelo pelo caminho real do servidor (ação -> motor -> room.state.winner). Passar turnos nunca esvazia
 * o deck (a mão só compra até o tamanho máximo), então o motor é envolvido por um wrapper que declara o vencedor
 * no próximo `endTurn`; todo o restante (validação de turno, revisão, liquidação ranqueada) é o código real.
 */
async function playUntilResult(a: Client, b: Client, revision: number, seatOfA: 'player' | 'opponent', winner: 'player' | 'opponent' = 'player'): Promise<Msg> {
  forced.winner = winner;
  const actor = seatOfA === 'player' ? a : b; // o assento 'player' começa
  actor.send({ type: 'duel.action', actionId: 'finish', baseRevision: revision, action: { type: 'endTurn' } });
  const snap = await actor.next((m) => (m.type === 'duel.snapshot' && m.revision === revision + 1) || m.type === 'duel.rejected');
  forced.winner = null;
  if (snap.type === 'duel.rejected') throw new Error(`rejeitada: ${snap.message}`);
  return snap;
}

beforeAll(async () => {
  env = await createRankedDb();
  const runtime = createRankedRuntime({ rpc: env.rpc, verifyToken: async (token) => { const userId = users.get(token); return userId ? { userId } : null; } });
  await runtime.maintainSeasons();
  ({ createPvpServer } = await import('../../server/authoritative-server'));
  server = createPvpServer({ ranked: runtime });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}/ws`;
}, 60_000);
afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close().catch(() => undefined))); });
afterAll(async () => { await new Promise<void>((r) => server.close(() => r())); await env.db.close(); });

describe('servidor PvP ranqueado', () => {
  it('rejeita token inválido e não coloca o jogador na fila', async () => {
    const c = await client();
    rankedJoin(c, 'jwt-falso');
    const err = await c.type('error');
    expect(err.code).toBe('INVALID_TOKEN');
    const healthy = await fetch(url.replace('ws://', 'http://').replace('/ws', '/')).then((r) => r.json());
    expect(healthy.queue).toBe(0);
  });

  it('exige accessToken para entrar no ranqueado (mensagem sem token é inválida)', async () => {
    const c = await client();
    c.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'x', displayName: 'X', deck, mode: 'ranked' });
    expect((await c.type('error')).code).toBe('BAD_MESSAGE');
  });

  it('a identidade vem do token verificado: playerId forjado pelo cliente é ignorado', async () => {
    const u = await newUser(); const victim = await newUser();
    const c = await client();
    rankedJoin(c, u.token, { playerId: `ranked-${victim.id}` });
    const waiting = await c.type('queue.waiting');
    expect(waiting.playerId).toBe(`ranked-${u.id}`);
  });

  it('a mesma conta não entra duas vezes (nem joga contra si mesma)', async () => {
    const u = await newUser();
    const c1 = await client(); const c2 = await client();
    rankedJoin(c1, u.token); await c1.type('queue.waiting');
    rankedJoin(c2, u.token);
    expect((await c2.type('error')).code).toBe('ALREADY_QUEUED');
  });

  it('vitória decidida pelo servidor concede XP ao vencedor e penaliza o perdedor, uma única vez', async () => {
    const { a, b, ua, ub, fa } = await rankedMatch();
    expect(fa.ranked).toBe(true);
    const snap = await playUntilResult(a, b, fa.revision, fa.seat, 'player');
    expect(snap.state.winner).toBe('player');
    const winnerIsA = fa.seat === 'player';
    const ra = await a.type('ranked.result'); const rb = await b.type('ranked.result');
    expect(ra.status).toBe('recorded'); expect(rb.status).toBe('recorded');
    expect(ra.outcome).toBe(winnerIsA ? 'win' : 'loss');
    expect(rb.outcome).toBe(winnerIsA ? 'loss' : 'win');
    const [pw, pl] = await Promise.all([profile(winnerIsA ? ua.id : ub.id), profile(winnerIsA ? ub.id : ua.id)]);
    expect(pw).toMatchObject({ wins: 1, xp: getTierConfig(1).winXp, total_matches: 1 });
    expect(pl).toMatchObject({ losses: 1, xp: 0, total_matches: 1 });
    const matches = await env.db.query('select * from public.ranked_matches where match_id = $1', [fa.roomId]);
    expect(matches.rows).toHaveLength(1);
    // revanche não existe no ranqueado (evita farm entre dois jogadores)
    a.send({ type: 'duel.rematch' });
    expect((await a.type('error')).code).toBe('RANKED_NO_REMATCH');
  }, 60_000);

  it('PvP normal continua funcionando e NÃO concede XP ranqueado', async () => {
    const before = await env.db.query<{ n: number }>('select count(*)::int as n from public.ranked_matches');
    const profilesBefore = await env.db.query<{ n: number }>('select count(*)::int as n from public.ranked_profiles');
    const a = await client(); const b = await client();
    a.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'n-a', displayName: 'Ana', deck });
    await a.type('queue.waiting');
    b.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'n-b', displayName: 'Beto', deck });
    const fa = await a.type('duel.found'); await b.type('duel.found');
    expect(fa.ranked).toBeUndefined();
    const snap = await playUntilResult(a, b, fa.revision, fa.seat, 'player');
    expect(snap.state.winner).toBeTruthy();
    await new Promise((r) => setTimeout(r, 300));
    expect(a.inbox.concat(b.inbox).some((m) => m.type === 'ranked.result')).toBe(false);
    expect((await env.db.query<{ n: number }>('select count(*)::int as n from public.ranked_matches')).rows[0].n).toBe(before.rows[0].n);
    expect((await env.db.query<{ n: number }>('select count(*)::int as n from public.ranked_profiles')).rows[0].n).toBe(profilesBefore.rows[0].n);
    // revanche segue existindo no normal
    a.send({ type: 'duel.rematch' });
    expect((await a.type('duel.rematch')).status).toBe('waiting');
  }, 60_000);

  it('sair no meio de um duelo ranqueado é derrota por desistência', async () => {
    const { a, b, ua, ub } = await rankedMatch();
    a.send({ type: 'session.leave' });
    const rb = await b.type('ranked.result');
    expect(rb).toMatchObject({ outcome: 'win', status: 'recorded' });
    expect((await profile(ub.id)).wins).toBe(1);
    expect((await profile(ua.id)).losses).toBe(1);
  });

  it('queda de conexão sem retorno dentro da janela vira derrota; quem ficou ganha', async () => {
    const { a, b, ua, ub } = await rankedMatch();
    await b.type('duel.snapshot', 100).catch(() => undefined);
    a.kill();
    const rb = await b.type('ranked.result', 5000);
    expect(rb).toMatchObject({ outcome: 'win', status: 'recorded' });
    expect((await profile(ub.id)).wins).toBe(1);
    expect((await profile(ua.id)).losses).toBe(1);
  });

  it('quem reconecta a tempo recebe o resultado pendente e não perde por abandono', async () => {
    const { a, b, ua, ub, fa } = await rankedMatch();
    a.kill();
    await b.type('duel.peer');
    const c = await client();
    c.send({ type: 'session.resume', roomId: fa.roomId, resumeToken: fa.resumeToken });
    await c.type('duel.snapshot');
    await new Promise((r) => setTimeout(r, 600));
    expect((await profile(ua.id)).losses).toBe(0);
    expect((await profile(ub.id)).wins).toBe(0);
    void b;
  });
});

describe('servidor sem backend ranqueado', () => {
  it('responde RANKED_UNAVAILABLE e o PvP normal segue funcionando', async () => {
    await new Promise<void>((r) => server.close(() => r()));
    server = createPvpServer({ ranked: null });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
    url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}/ws`;
    const u = await newUser();
    const c = await client();
    rankedJoin(c, u.token);
    expect((await c.type('error')).code).toBe('RANKED_UNAVAILABLE');
    const a = await client(); const b = await client();
    a.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'z-a', displayName: 'A', deck });
    await a.type('queue.waiting');
    b.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'z-b', displayName: 'B', deck });
    await a.type('duel.found');
  });
});
