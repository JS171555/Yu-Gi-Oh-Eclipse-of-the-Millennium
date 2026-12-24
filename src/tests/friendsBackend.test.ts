import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createFriendsDb, type FriendsDb } from './support/friendsDb';

let env: FriendsDb;
beforeAll(async () => { env = await createFriendsDb(); }, 60_000);
afterAll(async () => { await env.db.close(); });

type Row = Record<string, unknown>;
const call = <T = Row>(uid: string, sql: string, params: unknown[] = []) => env.asUser<T>(uid, sql, params);
async function expectError(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toThrow(code);
}
async function player(name: string): Promise<{ id: string; pid: string }> {
  const id = await env.addUser();
  const [row] = await call<{ public_id: string }>(id, 'select * from public.friends_ensure_profile($1, $2, $3)', [name, 'yugi', []]);
  return { id, pid: row.public_id };
}
async function befriend(a: { id: string; pid: string }, b: { id: string; pid: string }) {
  const [sent] = await call<{ result: string; request_id: string }>(a.id, 'select * from public.friends_send_request($1)', [b.pid]);
  await call(b.id, 'select public.friends_respond_request($1, true)', [sent.request_id]);
}

describe('amigos: ID público e perfil público', () => {
  it('gera um ID público permanente, no formato esperado, sem expor o id de autenticação', async () => {
    const id = await env.addUser();
    const [first] = await call<Row>(id, 'select * from public.friends_ensure_profile($1, $2, $3)', ['Kaiba Seto', 'yugi', []]);
    expect(first.public_id).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect(JSON.stringify(first)).not.toContain(id);
    const [again] = await call<Row>(id, 'select * from public.friends_ensure_profile($1, $2, $3)', ['Seto Kaiba', 'iona', [1, 2]]);
    expect(again.public_id).toBe(first.public_id);
    expect(again).toMatchObject({ display_name: 'Seto Kaiba', avatar: 'iona', favorites: [1, 2] });
  });

  it('IDs públicos são únicos entre jogadores', async () => {
    const ids = await Promise.all(Array.from({ length: 12 }, (_, i) => player(`Jogador ${i}`)));
    expect(new Set(ids.map((p) => p.pid)).size).toBe(12);
  });

  it('sanitiza nome, avatar e favoritas (máx. 5, sem repetidas, só valores válidos)', async () => {
    const id = await env.addUser();
    const [row] = await call<Row>(id, 'select * from public.friends_ensure_profile($1, $2, $3)', ['  <b>Yami</b>\u0007   Muto  ', 'hacker', [5, 5, 7, 8, 9, 10, 11, -3]]);
    expect(row.display_name).toBe('bYami/b Muto');
    expect(row.avatar).toBe('yugi');
    expect(row.favorites).toEqual([5, 7, 8, 9, 10]);
    await expectError(call(id, 'select * from public.friends_ensure_profile($1, $2, $3)', ['x', 'yugi', []]), 'INVALID_NAME');
  });

  it('exige autenticação em todas as funções', async () => {
    await expect(env.asAnon('select * from public.friends_search($1)', ['ab'])).rejects.toThrow();
    await expect(env.asAnon('select * from public.friends_list()')).rejects.toThrow();
    await expect(env.asAnon('select public.duel_invite_send($1)', ['AAAAAAAA'])).rejects.toThrow();
  });
});

describe('amigos: busca', () => {
  it('encontra por nome (prefixo, sem diferenciar maiúsculas) e por ID público, sem a si mesmo', async () => {
    const me = await player('Buscador Alfa');
    const other = await player('Zelador Omega');
    const byName = await call<Row>(me.id, 'select * from public.friends_search($1)', ['zelador']);
    expect(byName.map((r) => r.public_id)).toContain(other.pid);
    const byId = await call<Row>(me.id, 'select * from public.friends_search($1)', [other.pid.toLowerCase()]);
    expect(byId.map((r) => r.public_id)).toEqual([other.pid]);
    const self = await call<Row>(me.id, 'select * from public.friends_search($1)', ['Buscador Alfa']);
    expect(self.map((r) => r.public_id)).not.toContain(me.pid);
    expect(byId[0]).toMatchObject({ relation: 'none' });
  });

  it('só devolve campos públicos e trata % e _ como texto literal', async () => {
    const me = await player('Busca Segura');
    await player('Nome Comum');
    const wildcard = await call<Row>(me.id, 'select * from public.friends_search($1)', ['%%']);
    expect(wildcard).toHaveLength(0);
    const rows = await call<Row>(me.id, 'select * from public.friends_search($1)', ['Nome Comum']);
    expect(Object.keys(rows[0]).sort()).toEqual(['avatar', 'display_name', 'public_id', 'relation', 'stars', 'tier']);
    expect(await call(me.id, 'select * from public.friends_search($1)', ['a'])).toHaveLength(0);
  });

  it('a busca reflete o relacionamento (pedido enviado/recebido, amigo)', async () => {
    const a = await player('Relacao Aaa');
    const b = await player('Relacao Bbb');
    await call(a.id, 'select * from public.friends_send_request($1)', [b.pid]);
    expect((await call<Row>(a.id, 'select * from public.friends_search($1)', [b.pid]))[0].relation).toBe('outgoing');
    expect((await call<Row>(b.id, 'select * from public.friends_search($1)', [a.pid]))[0].relation).toBe('incoming');
  });
});

describe('amigos: pedidos e amizades', () => {
  it('envia, lista, aceita e passa a listar como amigo nos dois lados', async () => {
    const a = await player('Fluxo Um');
    const b = await player('Fluxo Dois');
    const [sent] = await call<{ result: string; request_id: string }>(a.id, 'select * from public.friends_send_request($1)', [b.pid]);
    expect(sent.result).toBe('sent');
    expect((await call<Row>(b.id, 'select * from public.friends_requests()'))[0]).toMatchObject({ direction: 'incoming', public_id: a.pid });
    expect((await call<Row>(a.id, 'select * from public.friends_requests()'))[0]).toMatchObject({ direction: 'outgoing', public_id: b.pid });
    await call(b.id, 'select public.friends_respond_request($1, true)', [sent.request_id]);
    expect((await call<Row>(a.id, 'select * from public.friends_list()')).map((r) => r.public_id)).toEqual([b.pid]);
    expect((await call<Row>(b.id, 'select * from public.friends_list()')).map((r) => r.public_id)).toEqual([a.pid]);
    expect(await call(a.id, 'select * from public.friends_requests()')).toHaveLength(0);
  });

  it('impede adicionar a si mesmo, duplicar pedido, pedir a quem já é amigo e pedir a ID inexistente', async () => {
    const a = await player('Regra Um');
    const b = await player('Regra Dois');
    await expectError(call(a.id, 'select * from public.friends_send_request($1)', [a.pid]), 'CANNOT_ADD_SELF');
    await expectError(call(a.id, 'select * from public.friends_send_request($1)', ['ZZZZZZZZ']), 'PLAYER_NOT_FOUND');
    await call(a.id, 'select * from public.friends_send_request($1)', [b.pid]);
    await expectError(call(a.id, 'select * from public.friends_send_request($1)', [b.pid]), 'REQUEST_ALREADY_SENT');
    const [req] = await call<{ id: string }>(b.id, 'select * from public.friends_requests()');
    await call(b.id, 'select public.friends_respond_request($1, true)', [req.id]);
    await expectError(call(a.id, 'select * from public.friends_send_request($1)', [b.pid]), 'ALREADY_FRIENDS');
    await expectError(call(b.id, 'select * from public.friends_send_request($1)', [a.pid]), 'ALREADY_FRIENDS');
  });

  it('pedidos simultâneos (corrida) geram uma única relação', async () => {
    const a = await player('Corrida Um');
    const b = await player('Corrida Dois');
    const results = await Promise.allSettled([
      call(a.id, 'select * from public.friends_send_request($1)', [b.pid]),
      call(a.id, 'select * from public.friends_send_request($1)', [b.pid]),
      call(b.id, 'select * from public.friends_send_request($1)', [a.pid]),
      call(b.id, 'select * from public.friends_send_request($1)', [a.pid]),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled').length).toBeGreaterThanOrEqual(1);
    const pending = await env.db.query(`select count(*)::int as n from public.friend_requests where status = 'pending' and least(sender_id, receiver_id) = least($1::uuid, $2::uuid) and greatest(sender_id, receiver_id) = greatest($1::uuid, $2::uuid)`, [a.id, b.id]);
    const friends = await env.db.query(`select count(*)::int as n from public.friendships where user_a = least($1::uuid, $2::uuid) and user_b = greatest($1::uuid, $2::uuid)`, [a.id, b.id]);
    expect((pending.rows[0] as { n: number }).n + (friends.rows[0] as { n: number }).n).toBe(1);
  });

  it('pedido cruzado (o outro já tinha pedido) vira amizade, sem pedido pendente sobrando', async () => {
    const a = await player('Cruzado Um');
    const b = await player('Cruzado Dois');
    await call(a.id, 'select * from public.friends_send_request($1)', [b.pid]);
    const [cross] = await call<Row>(b.id, 'select * from public.friends_send_request($1)', [a.pid]);
    expect(cross.result).toBe('accepted');
    expect(await call(a.id, 'select * from public.friends_list()')).toHaveLength(1);
    expect(await call(a.id, 'select * from public.friends_requests()')).toHaveLength(0);
  });

  it('recusar e cancelar encerram o pedido; só o destinatário responde e só o remetente cancela', async () => {
    const a = await player('Resp Um');
    const b = await player('Resp Dois');
    const c = await player('Resp Tres');
    const [sent] = await call<{ request_id: string }>(a.id, 'select * from public.friends_send_request($1)', [b.pid]);
    await expectError(call(c.id, 'select public.friends_respond_request($1, true)', [sent.request_id]), 'REQUEST_NOT_FOUND');
    await expectError(call(a.id, 'select public.friends_respond_request($1, true)', [sent.request_id]), 'REQUEST_NOT_FOUND');
    await expectError(call(b.id, 'select public.friends_cancel_request($1)', [sent.request_id]), 'REQUEST_NOT_FOUND');
    await expectError(call(c.id, 'select public.friends_cancel_request($1)', [sent.request_id]), 'REQUEST_NOT_FOUND');
    expect((await call<{ friends_respond_request: string }>(b.id, 'select public.friends_respond_request($1, false)', [sent.request_id]))[0].friends_respond_request).toBe('declined');
    await expectError(call(b.id, 'select public.friends_respond_request($1, true)', [sent.request_id]), 'REQUEST_NOT_PENDING');
    expect(await call(a.id, 'select * from public.friends_list()')).toHaveLength(0);
    // após recusar, é possível pedir de novo; e cancelar remove o pedido pendente
    const [again] = await call<{ request_id: string }>(a.id, 'select * from public.friends_send_request($1)', [b.pid]);
    await call(a.id, 'select public.friends_cancel_request($1)', [again.request_id]);
    expect(await call(b.id, 'select * from public.friends_requests()')).toHaveLength(0);
    await expectError(call(a.id, 'select public.friends_cancel_request($1)', [again.request_id]), 'REQUEST_NOT_PENDING');
  });

  it('remover amigo apaga a amizade nos dois lados e só funciona entre amigos', async () => {
    const a = await player('Remover Um');
    const b = await player('Remover Dois');
    const c = await player('Remover Tres');
    await befriend(a, b);
    await expectError(call(c.id, 'select public.friends_remove($1)', [a.pid]), 'NOT_FRIENDS');
    await call(b.id, 'select public.friends_remove($1)', [a.pid]);
    expect(await call(a.id, 'select * from public.friends_list()')).toHaveLength(0);
    expect(await call(b.id, 'select * from public.friends_list()')).toHaveLength(0);
    await expectError(call(a.id, 'select public.friends_remove($1)', [b.pid]), 'NOT_FRIENDS');
  });

  it('limita pedidos pendentes por jogador', async () => {
    const a = await player('Spammer');
    const targets = await Promise.all(Array.from({ length: 51 }, (_, i) => player(`Alvo ${i}`)));
    for (let i = 0; i < 50; i++) await call(a.id, 'select * from public.friends_send_request($1)', [targets[i].pid]);
    await expectError(call(a.id, 'select * from public.friends_send_request($1)', [targets[50].pid]), 'TOO_MANY_REQUESTS');
  }, 60_000);
});

describe('amigos: perfil público e isolamento de contas', () => {
  it('perfil público traz só dados públicos e a relação; nada de e-mail ou id de autenticação', async () => {
    const a = await player('Publico Um');
    const b = await player('Publico Dois');
    const [view] = await call<Row>(a.id, 'select * from public.friends_public_profile($1)', [b.pid]);
    expect(view).toMatchObject({ public_id: b.pid, display_name: 'Publico Dois', relation: 'none' });
    expect(Object.keys(view).sort()).toEqual(['avatar', 'display_name', 'favorites', 'losses', 'member_since', 'public_id', 'relation', 'season_losses', 'season_wins', 'season_xp', 'stars', 'tier', 'total_matches', 'wins']);
    expect(JSON.stringify(view)).not.toContain(b.id);
    expect((await call<Row>(a.id, 'select * from public.friends_public_profile($1)', [a.pid]))[0].relation).toBe('self');
    expect(await call(a.id, 'select * from public.friends_public_profile($1)', ['ZZZZZZZZ'])).toHaveLength(0);
  });

  it('clientes não escrevem nas tabelas e só leem as próprias linhas (RLS)', async () => {
    const a = await player('Iso Um');
    const b = await player('Iso Dois');
    const c = await player('Iso Tres');
    await befriend(a, b);
    await expect(call(a.id, `insert into public.friendships (user_a, user_b) values (least($1::uuid, $2::uuid), greatest($1::uuid, $2::uuid))`, [a.id, c.id])).rejects.toThrow();
    await expect(call(a.id, `insert into public.friend_requests (sender_id, receiver_id) values ($1, $2)`, [a.id, c.id])).rejects.toThrow();
    await expect(call(a.id, `insert into public.duel_invites (challenger_id, challenged_id) values ($1, $2)`, [a.id, c.id])).rejects.toThrow();
    await expect(call(a.id, `update public.player_public_profiles set display_name = 'Hack' where user_id = $1`, [b.id])).rejects.toThrow();
    await expect(call(a.id, `delete from public.friendships`)).rejects.toThrow();
    await expect(call(a.id, 'select * from public.player_public_profiles')).rejects.toThrow();
    expect(await call(c.id, 'select * from public.friendships')).toHaveLength(0);
    expect(await call(a.id, 'select * from public.friendships')).toHaveLength(1);
    await call(a.id, 'select * from public.friends_send_request($1)', [c.pid]);
    expect(await call(b.id, 'select * from public.friend_requests')).toHaveLength(1); // o pedido de b (aceito) — nunca o de a para c
    expect((await call<Row>(b.id, 'select * from public.friend_requests')).every((r) => r.receiver_id === b.id || r.sender_id === b.id)).toBe(true);
  });

  it('funções internas e de servidor não são executáveis por clientes', async () => {
    const a = await player('Interno Um');
    await expect(call(a.id, 'select public.friends_lock_pair($1, $1)', [a.id])).rejects.toThrow();
    await expect(call(a.id, 'select * from public.duel_invite_for_join($1, $2)', [a.id, a.id])).rejects.toThrow();
    await expect(call(a.id, 'select public.duel_invite_start($1)', [a.id])).rejects.toThrow();
  });
});

describe('convites de duelo 1v1', () => {
  it('só amigos podem se desafiar; não dá para desafiar a si mesmo', async () => {
    const a = await player('Duelo Um');
    const b = await player('Duelo Dois');
    await expectError(call(a.id, 'select * from public.duel_invite_send($1)', [b.pid]), 'NOT_FRIENDS');
    await expectError(call(a.id, 'select * from public.duel_invite_send($1)', [a.pid]), 'CANNOT_CHALLENGE_SELF');
    await befriend(a, b);
    const [inv] = await call<Row>(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
    expect(new Date(inv.expires_at as string).getTime()).toBeGreaterThan(Date.now());
  });

  it('o desafiado recebe, aceita e ambos veem o convite; recusar libera os dois', async () => {
    const a = await player('Aceite Um');
    const b = await player('Aceite Dois');
    await befriend(a, b);
    const [inv] = await call<{ id: string }>(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
    expect((await call<Row>(b.id, 'select * from public.duel_invites_active()'))[0]).toMatchObject({ direction: 'incoming', status: 'pending', public_id: a.pid });
    expect((await call<Row>(a.id, 'select * from public.duel_invites_active()'))[0]).toMatchObject({ direction: 'outgoing', status: 'pending' });
    await call(b.id, 'select public.duel_invite_respond($1, false)', [inv.id]);
    expect(await call(a.id, 'select * from public.duel_invites_active()')).toHaveLength(0);
    const [second] = await call<{ id: string }>(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
    expect((await call<{ duel_invite_respond: string }>(b.id, 'select public.duel_invite_respond($1, true)', [second.id]))[0].duel_invite_respond).toBe('accepted');
    expect((await call<Row>(a.id, 'select * from public.duel_invites_active()'))[0].status).toBe('accepted');
  });

  it('impede convites duplicados e conflitantes (desafiante ou alvo ocupados)', async () => {
    const a = await player('Conf Um');
    const b = await player('Conf Dois');
    const c = await player('Conf Tres');
    await befriend(a, b); await befriend(a, c); await befriend(b, c);
    await call(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
    await expectError(call(a.id, 'select * from public.duel_invite_send($1)', [b.pid]), 'YOU_HAVE_ACTIVE_INVITE');
    await expectError(call(a.id, 'select * from public.duel_invite_send($1)', [c.pid]), 'YOU_HAVE_ACTIVE_INVITE');
    await expectError(call(c.id, 'select * from public.duel_invite_send($1)', [b.pid]), 'TARGET_BUSY');
    await expectError(call(b.id, 'select * from public.duel_invite_send($1)', [a.pid]), 'YOU_HAVE_ACTIVE_INVITE'); // b já tem um convite recebido
    await expectError(call(c.id, 'select * from public.duel_invite_send($1)', [a.pid]), 'TARGET_BUSY');
  });

  it('convites simultâneos (corrida) resultam em apenas um', async () => {
    const a = await player('Race Um');
    const b = await player('Race Dois');
    const c = await player('Race Tres');
    await befriend(a, b); await befriend(c, b);
    const results = await Promise.allSettled([
      call(a.id, 'select * from public.duel_invite_send($1)', [b.pid]),
      call(c.id, 'select * from public.duel_invite_send($1)', [b.pid]),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  it('só o desafiado responde e só o desafiante cancela; terceiros não enxergam o convite', async () => {
    const a = await player('Perm Um');
    const b = await player('Perm Dois');
    const c = await player('Perm Tres');
    await befriend(a, b);
    const [inv] = await call<{ id: string }>(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
    await expectError(call(c.id, 'select public.duel_invite_respond($1, true)', [inv.id]), 'INVITE_NOT_FOUND');
    await expectError(call(a.id, 'select public.duel_invite_respond($1, true)', [inv.id]), 'INVITE_NOT_FOUND');
    await expectError(call(b.id, 'select public.duel_invite_cancel($1)', [inv.id]), 'INVITE_NOT_FOUND');
    expect(await call(c.id, 'select * from public.duel_invites')).toHaveLength(0);
    await call(a.id, 'select public.duel_invite_cancel($1)', [inv.id]);
    await expectError(call(b.id, 'select public.duel_invite_respond($1, true)', [inv.id]), 'INVITE_NOT_PENDING');
  });

  it('convite expira sozinho: não pode ser aceito e libera os jogadores', async () => {
    const a = await player('Exp Um');
    const b = await player('Exp Dois');
    await befriend(a, b);
    const [inv] = await call<{ id: string }>(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
    await env.db.query(`update public.duel_invites set expires_at = now() - interval '1 second' where id = $1`, [inv.id]);
    await expectError(call(b.id, 'select public.duel_invite_respond($1, true)', [inv.id]), 'INVITE_EXPIRED');
    expect(await call(a.id, 'select * from public.duel_invites_active()')).toHaveLength(0);
    await call(a.id, 'select * from public.duel_invite_send($1)', [b.pid]); // pode desafiar de novo
    // convite pendente vencido que ninguém abriu também é varrido
    await env.db.query(`update public.duel_invites set expires_at = now() - interval '1 second' where status = 'pending' and challenger_id = $1`, [a.id]);
    expect(await call(b.id, 'select * from public.duel_invites_active()')).toHaveLength(0);
  });

  it('aceito e não aberto no prazo também expira', async () => {
    const a = await player('Aberto Um');
    const b = await player('Aberto Dois');
    await befriend(a, b);
    const [inv] = await call<{ id: string }>(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
    await call(b.id, 'select public.duel_invite_respond($1, true)', [inv.id]);
    await env.db.query(`update public.duel_invites set responded_at = now() - interval '5 minutes' where id = $1`, [inv.id]);
    expect(await call(a.id, 'select * from public.duel_invites_active()')).toHaveLength(0);
    expect((await env.asService<Row>('select * from public.duel_invite_for_join($1, $2)', [inv.id, a.id]))[0].status).toBe('expired');
    expect((await env.asService<{ duel_invite_start: boolean }>('select public.duel_invite_start($1)', [inv.id]))[0].duel_invite_start).toBe(false);
  });

  it('servidor PvP: valida participantes, informa o papel e consome o convite uma única vez', async () => {
    const a = await player('Serv Um');
    const b = await player('Serv Dois');
    const c = await player('Serv Tres');
    await befriend(a, b);
    const [inv] = await call<{ id: string }>(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
    // ainda pendente: o servidor não abre sala
    expect((await env.asService<Row>('select * from public.duel_invite_for_join($1, $2)', [inv.id, a.id]))[0].status).toBe('pending');
    expect((await env.asService<{ duel_invite_start: boolean }>('select public.duel_invite_start($1)', [inv.id]))[0].duel_invite_start).toBe(false);
    await call(b.id, 'select public.duel_invite_respond($1, true)', [inv.id]);
    expect((await env.asService<Row>('select * from public.duel_invite_for_join($1, $2)', [inv.id, c.id]))[0]).toMatchObject({ status: 'not_found', role: null });
    expect((await env.asService<Row>('select * from public.duel_invite_for_join($1, $2)', [inv.id, a.id]))[0]).toMatchObject({ status: 'accepted', role: 'challenger', opponent_name: 'Serv Dois', own_name: 'Serv Um' });
    expect((await env.asService<Row>('select * from public.duel_invite_for_join($1, $2)', [inv.id, b.id]))[0]).toMatchObject({ status: 'accepted', role: 'challenged', opponent_name: 'Serv Um' });
    const starts = await Promise.all([1, 2, 3].map(() => env.asService<{ duel_invite_start: boolean }>('select public.duel_invite_start($1)', [inv.id])));
    expect(starts.filter((r) => r[0].duel_invite_start).length).toBe(1);
    expect((await env.asService<Row>('select * from public.duel_invite_for_join($1, $2)', [inv.id, a.id]))[0].status).toBe('started');
    // após iniciar, os dois podem convidar de novo (o convite não está mais vivo)
    await call(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
  });

  it('remover a amizade cancela o convite vivo entre os dois', async () => {
    const a = await player('Fim Um');
    const b = await player('Fim Dois');
    await befriend(a, b);
    await call(a.id, 'select * from public.duel_invite_send($1)', [b.pid]);
    await call(b.id, 'select public.friends_remove($1)', [a.pid]);
    expect(await call(a.id, 'select * from public.duel_invites_active()')).toHaveLength(0);
  });
});

describe('placar com identidade pública', () => {
  it('ranked_leaderboard_v2 devolve retrato e ID público (sem user_id) e exige autenticação', async () => {
    const a = await player('Placar Um');
    await call(a.id, 'select * from public.ranked_ensure_my_profile($1)', ['Placar Um']);
    const board = await call<{ public_id: string | null; avatar: string | null; is_me: boolean }>(a.id, 'select * from public.ranked_leaderboard_v2(100, 0)');
    const mine = board.find((r) => r.is_me);
    expect(mine).toMatchObject({ public_id: a.pid, avatar: 'yugi' });
    expect(Object.keys(board[0])).not.toContain('user_id');
    await expect(env.asAnon('select * from public.ranked_leaderboard_v2(10, 0)')).rejects.toThrow();
  });
});
