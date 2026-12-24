import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { WebSocket } from 'ws';
import { db } from '../data';
import { ONLINE_PROTOCOL_VERSION } from '../online/protocol';
import { createRankedRuntime } from '../../server/ranked/runtime';
import { createFriendsDb, type FriendsDb } from './support/friendsDb';

vi.setConfig({ testTimeout: 60_000 });
process.env.PVP_GRACE_MS = '300';
process.env.RANKED_SEASON_CHECK_MS = '3600000';
process.env.PVP_CHALLENGE_WAIT_MS = '700';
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
}

let env: FriendsDb;
let server: Server;
let url = '';
const open: Client[] = [];
const deck = [...db.starterDeck.cards];
const tokens = new Map<string, string>();
async function client(): Promise<Client> { const c = await Client.open(url); open.push(c); return c; }
async function player(name: string) {
  const id = await env.addUser();
  const [row] = await env.asUser<{ public_id: string }>(id, 'select * from public.friends_ensure_profile($1, $2, $3)', [name, 'yugi', []]);
  const token = `jwt-${id}`; tokens.set(token, id);
  return { id, token, pid: row.public_id };
}
/** Dois amigos com um convite já ACEITO. */
async function acceptedInvite(an: string, bn: string) {
  const a = await player(an); const b = await player(bn);
  const [req] = await env.asUser<{ request_id: string }>(a.id, 'select * from public.friends_send_request($1)', [b.pid]);
  await env.asUser(b.id, 'select public.friends_respond_request($1, true)', [req.request_id]);
  const [inv] = await env.asUser<{ id: string }>(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
  await env.asUser(b.id, 'select public.duel_invite_respond($1, true)', [inv.id]);
  return { a, b, inviteId: inv.id };
}
const join = (c: Client, token: string, inviteId: string, extra: Msg = {}) => c.send({ type: 'challenge.join', protocol: ONLINE_PROTOCOL_VERSION, inviteId, accessToken: token, deck, ...extra });

beforeAll(async () => {
  env = await createFriendsDb();
  const runtime = createRankedRuntime({ rpc: env.rpc, verifyToken: async (token) => { const userId = tokens.get(token); return userId ? { userId } : null; } });
  ({ createPvpServer } = await import('../../server/authoritative-server'));
  server = createPvpServer({ ranked: runtime });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}/ws`;
}, 60_000);
afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close().catch(() => undefined))); });
afterAll(async () => { await new Promise<void>((r) => server.close(() => r())); await env.db.close(); });

describe('desafio 1v1 entre amigos no servidor PvP', () => {
  it('os dois amigos entram na mesma sala direta (sem fila, sem ranqueado) com o nome público de cada um', async () => {
    const { a, b, inviteId } = await acceptedInvite('Desafiante Ana', 'Desafiado Bia');
    const ca = await client(); const cb = await client();
    join(ca, a.token, inviteId);
    expect((await ca.type('queue.waiting')).queuePosition).toBe(1);
    join(cb, b.token, inviteId);
    const fa = await ca.type('duel.found'); const fb = await cb.type('duel.found');
    expect(fa.roomId).toBe(fb.roomId);
    expect([fa.seat, fb.seat].sort()).toEqual(['opponent', 'player']);
    expect(fa.ranked).toBeUndefined();
    expect(fa.opponentName).toBe('Desafiado Bia');
    expect(fb.opponentName).toBe('Desafiante Ana');
    const started = await env.db.query(`select status from public.duel_invites where id = $1`, [inviteId]);
    expect((started.rows[0] as { status: string }).status).toBe('started');
  });

  it('o convite é de uso único: não dá para reentrar depois que o duelo começou', async () => {
    const { a, b, inviteId } = await acceptedInvite('Unico Um', 'Unico Dois');
    const ca = await client(); const cb = await client();
    join(ca, a.token, inviteId); join(cb, b.token, inviteId);
    await ca.type('duel.found'); await cb.type('duel.found');
    const again = await client();
    join(again, a.token, inviteId);
    expect((await again.type('error')).code).toBe('CHALLENGE_STARTED');
  });

  it('quem não participa do convite é rejeitado; token falso e convite não aceito também', async () => {
    const { a, inviteId } = await acceptedInvite('Priv Um', 'Priv Dois');
    const outsider = await player('Intruso');
    const c1 = await client(); join(c1, outsider.token, inviteId);
    expect((await c1.type('error')).code).toBe('CHALLENGE_NOT_FOUND');
    const c2 = await client(); join(c2, 'jwt-falso', inviteId);
    expect((await c2.type('error')).code).toBe('INVALID_TOKEN');
    const x = await player('Pend Um'); const y = await player('Pend Dois');
    const [req] = await env.asUser<{ request_id: string }>(x.id, 'select * from public.friends_send_request($1)', [y.pid]);
    await env.asUser(y.id, 'select public.friends_respond_request($1, true)', [req.request_id]);
    const [pending] = await env.asUser<{ id: string }>(x.id, 'select * from public.duel_invite_send($1)', [y.pid]);
    const c3 = await client(); join(c3, x.token, pending.id);
    expect((await c3.type('error')).code).toBe('CHALLENGE_NOT_ACCEPTED');
    const c4 = await client(); join(c4, a.token, '00000000-0000-4000-8000-000000000000');
    expect((await c4.type('error')).code).toBe('CHALLENGE_NOT_FOUND');
  });

  it('valida o deck de cada jogador com a mesma regra do PvP normal', async () => {
    const { a, inviteId } = await acceptedInvite('Deck Um', 'Deck Dois');
    const c = await client();
    join(c, a.token, inviteId, { deck: [1, 2, 3] });
    expect((await c.type('error')).code).toBe('INVALID_DECK');
  });

  it('mensagem malformada (id de convite inválido) é recusada', async () => {
    const c = await client();
    join(c, 'x', 'nao-e-uuid');
    expect((await c.type('error')).code).toBe('BAD_MESSAGE');
  });

  it('a mesma conta não ocupa duas vagas do mesmo duelo', async () => {
    const { a, inviteId } = await acceptedInvite('Dupla Um', 'Dupla Dois');
    const c1 = await client(); const c2 = await client();
    join(c1, a.token, inviteId); await c1.type('queue.waiting');
    join(c2, a.token, inviteId);
    expect((await c2.type('error')).code).toBe('ALREADY_QUEUED');
  });

  it('se o amigo não conecta a tempo, quem esperava é avisado e liberado', async () => {
    const { a, inviteId } = await acceptedInvite('Timeout Um', 'Timeout Dois');
    const c = await client();
    join(c, a.token, inviteId); await c.type('queue.waiting');
    expect((await c.type('error', 3000)).code).toBe('CHALLENGE_TIMEOUT');
  });

  it('desconectar enquanto espera libera a vaga e o duelo ainda pode acontecer', async () => {
    const { a, b, inviteId } = await acceptedInvite('Volta Um', 'Volta Dois');
    const c1 = await client(); join(c1, a.token, inviteId); await c1.type('queue.waiting');
    await c1.close();
    await new Promise((r) => setTimeout(r, 100));
    const c2 = await client(); join(c2, a.token, inviteId); await c2.type('queue.waiting');
    const cb = await client(); join(cb, b.token, inviteId);
    expect((await c2.type('duel.found')).roomId).toBeTruthy();
    await cb.type('duel.found');
  });

  it('a fila normal continua funcionando e não mistura com desafios', async () => {
    const c1 = await client(); const c2 = await client();
    c1.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'n1', displayName: 'N1', deck });
    await c1.type('queue.waiting');
    c2.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'n2', displayName: 'N2', deck });
    expect((await c1.type('duel.found')).ranked).toBeUndefined();
    await c2.type('duel.found');
  });

  it('desafio entre amigos e fila casual ao mesmo tempo: ninguém é roubado nem pareado com o outro grupo', async () => {
    const { a, b, inviteId } = await acceptedInvite('Isolado Ana', 'Isolado Bia');
    const q1 = await client(); const q2 = await client(); const q3 = await client();
    const ca = await client(); const cb = await client();
    // Um jogador casual já espera na fila quando o amigo entra na sala direta.
    q1.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'iso-q1', displayName: 'Casual 1', deck });
    await q1.type('queue.waiting');
    join(ca, a.token, inviteId);
    await ca.type('queue.waiting');
    join(cb, b.token, inviteId);
    const fa = await ca.type('duel.found'); const fb = await cb.type('duel.found');
    expect(fa.roomId).toBe(fb.roomId);
    expect(fa.opponentName).toBe('Isolado Bia');
    // O jogador casual continua esperando: não foi pareado com nenhum dos amigos.
    await new Promise((r) => setTimeout(r, 400));
    expect(q1.inbox.some((m) => m.type === 'duel.found')).toBe(false);
    // E ainda encontra outro jogador casual normalmente.
    q2.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'iso-q2', displayName: 'Casual 2', deck });
    const f1 = await q1.type('duel.found'); const f2 = await q2.type('duel.found');
    expect(f1.roomId).toBe(f2.roomId);
    expect(f1.roomId).not.toBe(fa.roomId);
    expect(f1.ranked).toBeUndefined();
    // Um terceiro casual na fila não entra no duelo dos amigos.
    q3.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'iso-q3', displayName: 'Casual 3', deck });
    expect((await q3.type('queue.waiting')).queuePosition).toBe(1);
  });

  it('quem já está na fila casual não consegue entrar no desafio na mesma conexão (e vice-versa)', async () => {
    const { a, inviteId } = await acceptedInvite('Duplo Um', 'Duplo Dois');
    const queued = await client();
    queued.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'dup-q', displayName: 'Dup', deck });
    await queued.type('queue.waiting');
    join(queued, a.token, inviteId);
    expect((await queued.type('error')).code).toBe('ALREADY_QUEUED');
    const waiting = await client();
    join(waiting, a.token, inviteId);
    await waiting.type('queue.waiting');
    waiting.send({ type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'dup-w', displayName: 'Dup W', deck });
    expect((await waiting.type('error')).code).toBe('ALREADY_QUEUED');
  });

  it('sair do duelo de amigos é só sair: sem derrota ranqueada e o adversário não ganha resultado ranqueado', async () => {
    const { a, b, inviteId } = await acceptedInvite('Saida Ana', 'Saida Bia');
    const ca = await client(); const cb = await client();
    join(ca, a.token, inviteId); join(cb, b.token, inviteId);
    await ca.type('duel.found'); await cb.type('duel.found');
    ca.send({ type: 'session.leave' });
    const msgs: Msg[] = [];
    await new Promise((r) => setTimeout(r, 500));
    msgs.push(...cb.inbox);
    expect(msgs.some((m) => m.type === 'ranked.result' || m.ranked === true)).toBe(false);
  });
});
