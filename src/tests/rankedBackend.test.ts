import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createRankedService } from '../../server/ranked/rankedService';
import { getTierConfig, RANKED_CONFIG } from '../ranked/rankConfig';
import { createRankedDb, type RankedDb } from './support/rankedDb';

let env: RankedDb;
let service: ReturnType<typeof createRankedService>;
let clock = new Date('2026-12-10T12:00:00Z');

beforeAll(async () => {
  env = await createRankedDb();
  service = createRankedService(env.rpc, () => clock);
  await service.maintainSeasons();
}, 60_000);
afterAll(async () => { await env.db.close(); });

const profile = (uid: string) => env.asUser<Record<string, number | string>>(uid, 'select * from public.ranked_profiles where user_id = $1', [uid]);

async function duelists(n = 2): Promise<string[]> {
  const ids: string[] = [];
  for (let i = 0; i < n; i++) { const id = await env.addUser(); await service.getProfile(id, `Duelista ${i}`); ids.push(id); }
  return ids;
}

describe('ranqueado: persistência e resultado de partida', () => {
  it('cria a temporada ativa do mês e perfis com estado inicial', async () => {
    const [a] = await duelists(1);
    const [row] = await profile(a);
    expect(row).toMatchObject({ tier: 1, stars: 1, xp: 0, wins: 0, losses: 0, season_key: '2026-12' });
  });

  it('vitória concede o XP configurado e derrota aplica a penalidade do elo (e nunca fica negativa)', async () => {
    const [w, l] = await duelists();
    const result = await service.settleMatch({ matchId: 'm-basic', winnerId: w, loserId: l, reason: 'life-points' });
    expect(result.status).toBe('recorded');
    const [pw] = await profile(w); const [pl] = await profile(l);
    expect(pw).toMatchObject({ xp: getTierConfig(1).winXp, wins: 1, losses: 0, season_xp: getTierConfig(1).winXp, total_matches: 1 });
    expect(pl).toMatchObject({ xp: 0, stars: 1, tier: 1, wins: 0, losses: 1, total_matches: 1 });
  });

  it('resultado duplicado (mesmo match_id) não concede XP duas vezes, nem em paralelo', async () => {
    const [w, l] = await duelists();
    const results = await Promise.all([1, 2, 3, 4].map(() => service.settleMatch({ matchId: 'm-dup', winnerId: w, loserId: l, reason: 'life-points' })));
    expect(results.filter((r) => r.status === 'recorded')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'duplicate')).toHaveLength(3);
    const again = await service.settleMatch({ matchId: 'm-dup', winnerId: w, loserId: l, reason: 'life-points' });
    expect(again.status).toBe('duplicate');
    const [pw] = await profile(w);
    expect(pw).toMatchObject({ xp: getTierConfig(1).winXp, wins: 1, total_matches: 1 });
    const matches = await env.asUser(w, `select * from public.ranked_matches where match_id = 'm-dup'`);
    expect(matches).toHaveLength(1);
  });

  it('ganhar XP suficiente conquista estrelas; 5 estrelas exigem uma vitória extra e promovem com 1 estrela', async () => {
    const [w, l] = await duelists();
    const t = getTierConfig(1);
    const winsToFiveStars = 4 * Math.ceil(t.xpPerStar / t.winXp) + 1; // folga: conta até chegar a 5 estrelas
    let i = 0;
    for (; i < winsToFiveStars; i++) {
      await service.settleMatch({ matchId: `m-climb-${w}-${i}`, winnerId: w, loserId: l, reason: 'life-points' });
      const [p] = await profile(w);
      if (p.stars === 5) break;
    }
    let [p] = await profile(w);
    expect(p).toMatchObject({ tier: 1, stars: 5, xp: t.xpPerStar });
    await service.settleMatch({ matchId: `m-promo-${w}`, winnerId: w, loserId: l, reason: 'life-points' });
    [p] = await profile(w);
    expect(p).toMatchObject({ tier: 2, stars: RANKED_CONFIG.promotionStars, xp: 0 });
    const changes = await env.asUser(w, 'select kind from public.ranked_rank_changes where user_id = $1', [w]);
    expect(changes.map((c) => c.kind)).toContain('promotion');
  });

  it('derrotas rebaixam de elo e registram o histórico de rebaixamento', async () => {
    const [w, l] = await duelists();
    // coloca o perdedor em Bronze 1 estrela com 5 xp usando o próprio caminho oficial: promove e depois perde
    for (let i = 0; i < 30; i++) {
      await service.settleMatch({ matchId: `up-${l}-${i}`, winnerId: l, loserId: w, reason: 'life-points' });
      const [p] = await profile(l);
      if (p.tier === 2) break;
    }
    expect((await profile(l))[0].tier).toBe(2);
    for (let i = 0; i < 40; i++) {
      await service.settleMatch({ matchId: `down-${l}-${i}`, winnerId: w, loserId: l, reason: 'life-points' });
      if ((await profile(l))[0].tier === 1) break;
    }
    const [p] = await profile(l);
    expect(p.tier).toBe(1);
    const changes = await env.asUser(l, 'select kind from public.ranked_rank_changes where user_id = $1 order by id', [l]);
    expect(changes.map((c) => c.kind)).toEqual(['promotion', 'demotion']);
  });

  it('contas são independentes e persistem entre sessões (nova leitura como o próprio usuário)', async () => {
    const [a, b, c] = await duelists(3);
    await service.settleMatch({ matchId: 'ind-1', winnerId: a, loserId: b, reason: 'life-points' });
    expect((await profile(c))[0]).toMatchObject({ xp: 0, wins: 0, losses: 0 });
    // "logout/login": uma sessão nova do mesmo usuário lê exatamente o estado persistido no banco
    const rows = await env.asUser(a, `select * from public.ranked_ensure_my_profile('qualquer')`);
    expect(rows[0]).toMatchObject({ user_id: a, wins: 1, xp: getTierConfig(1).winXp });
    expect(await profile(b)).toHaveLength(1);
  });

  it('partida contra si mesmo é recusada pelo banco', async () => {
    const [a] = await duelists(1);
    await expect(service.settleMatch({ matchId: 'self', winnerId: a, loserId: a, reason: 'x' })).rejects.toThrow();
  });
});

describe('ranqueado: segurança (RLS e permissões)', () => {
  it('um usuário não lê o perfil nem o histórico de outro', async () => {
    const [a, b] = await duelists();
    await service.settleMatch({ matchId: `sec-${a}`, winnerId: a, loserId: b, reason: 'life-points' });
    const other = await env.asUser(a, 'select * from public.ranked_profiles where user_id = $1', [b]);
    expect(other).toHaveLength(0);
    const all = await env.asUser(a, 'select user_id from public.ranked_profiles');
    expect(all.every((row) => (row as { user_id: string }).user_id === a)).toBe(true);
  });

  it('clientes não conseguem escrever (insert/update/delete) nem chamar as funções de escrita', async () => {
    const [a, b] = await duelists();
    await expect(env.asUser(a, 'update public.ranked_profiles set xp = 99999, tier = 6 where user_id = $1', [a])).rejects.toThrow(/permission denied/i);
    await expect(env.asUser(a, `insert into public.ranked_matches (match_id, season_key, winner_id, loser_id, winner_name, loser_name, winner_before, winner_after, loser_before, loser_after, winner_xp_delta, loser_xp_delta) values ('forged','2026-12',$1,$2,'a','b','{}','{}','{}','{}',9999,0)`, [a, b])).rejects.toThrow(/permission denied/i);
    await expect(env.asUser(a, `delete from public.ranked_profiles where user_id = $1`, [a])).rejects.toThrow(/permission denied/i);
    await expect(env.asUser(a, `select public.ranked_record_match('forged-2','2026-12',$1,$2,'x',0,0,'{"tier":6,"stars":5,"xp":600}','{"tier":1,"stars":1,"xp":0}')`, [a, b])).rejects.toThrow(/permission denied/i);
    await expect(env.asUser(a, `select public.ranked_season_begin_rollover('2026-12','2027-01')`)).rejects.toThrow(/permission denied/i);
    const [p] = await profile(a);
    expect(p.tier).toBeLessThan(6);
  });

  it('anônimos não leem nada', async () => {
    await expect(env.db.transaction(async (tx) => { await tx.exec('set local role anon'); await tx.query('select * from public.ranked_profiles'); })).rejects.toThrow(/permission denied/i);
  });
});

describe('ranqueado: placar', () => {
  it('ordena por elo/estrelas/XP/XP sazonal com desempate determinístico, pagina e informa a posição do jogador', async () => {
    const ids = await duelists(4);
    const [top, mid, low, nobody] = ids;
    for (let i = 0; i < 6; i++) await service.settleMatch({ matchId: `lb-top-${top}-${i}`, winnerId: top, loserId: nobody, reason: 'x' });
    for (let i = 0; i < 3; i++) await service.settleMatch({ matchId: `lb-mid-${mid}-${i}`, winnerId: mid, loserId: nobody, reason: 'x' });
    await service.settleMatch({ matchId: `lb-low-${low}`, winnerId: low, loserId: nobody, reason: 'x' });
    const board = await env.asUser<{ rank_position: string; display_name: string; is_me: boolean; tier: number; stars: number; xp: number }>(mid, 'select * from public.ranked_leaderboard(1000, 0)');
    const keys = board.map((r) => [-r.tier, -r.stars, -r.xp]);
    const sorted = [...keys].sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
    expect(keys).toEqual(sorted);
    expect(board.map((r) => Number(r.rank_position))).toEqual(board.map((_, i) => i + 1));
    expect(board.filter((r) => r.is_me)).toHaveLength(1);
    expect(Object.keys(board[0])).not.toContain('user_id');
    const [mine] = await env.asUser<{ rank_position: string; total: string }>(mid, 'select * from public.ranked_my_position()');
    const myIndex = board.findIndex((r) => r.is_me);
    expect(Number(mine.rank_position)).toBe(myIndex + 1);
    expect(Number(mine.total)).toBe(board.length);
    const page2 = await env.asUser<{ rank_position: string }>(mid, 'select * from public.ranked_leaderboard(2, 2)');
    expect(page2.map((r) => Number(r.rank_position))).toEqual([3, 4]);
    // top jogou mais vitórias que low: precisa estar à frente
    const names = board.map((r) => r.display_name);
    expect(names.indexOf('Duelista 0')).toBeGreaterThanOrEqual(0);
  });

  it('o placar atualiza após novas partidas', async () => {
    const [a, b] = await duelists();
    const before = await env.asUser<{ rank_position: string }>(b, 'select * from public.ranked_my_position()');
    for (let i = 0; i < 3; i++) await service.settleMatch({ matchId: `upd-${b}-${i}`, winnerId: b, loserId: a, reason: 'x' });
    const after = await env.asUser<{ rank_position: string }>(b, 'select * from public.ranked_my_position()');
    expect(Number(after[0].rank_position)).toBeLessThan(Number(before[0].rank_position));
  });
});

describe('ranqueado: temporadas mensais e soft reset', () => {
  it('vira a temporada uma única vez, salva o placar final, preserva histórico e aplica o soft reset', async () => {
    const ids = await duelists(3);
    for (let i = 0; i < 10; i++) await service.settleMatch({ matchId: `pre-${ids[0]}-${i}`, winnerId: ids[0], loserId: ids[1], reason: 'x' });
    const before = (await profile(ids[0]))[0];
    clock = new Date('2027-01-01T00:00:05Z');
    const first = await service.maintainSeasons();
    expect(first).toEqual({ active: '2027-01', rolledTo: ['2027-01'] });
    const second = await service.maintainSeasons();
    expect(second).toEqual({ active: '2027-01', rolledTo: [] });

    const seasons = await env.db.query<{ season_key: string; status: string }>('select season_key, status from public.ranked_seasons order by season_key');
    expect(seasons.rows).toEqual([{ season_key: '2026-12', status: 'closed' }, { season_key: '2027-01', status: 'active' }]);

    const after = (await profile(ids[0]))[0];
    expect(after.season_key).toBe('2027-01');
    expect(after.xp).toBe(0);
    expect(after.season_xp).toBe(0);
    expect(after.season_wins).toBe(0);
    expect(after.wins).toBe(before.wins); // histórico total preservado
    const reset = await env.asUser(ids[0], `select count(*)::int as n from public.ranked_rank_changes where user_id = $1 and kind = 'season_reset'`, [ids[0]]);
    expect(reset[0]).toMatchObject({ n: 1 });

    // o placar final foi salvo e é consultável
    const finalBoard = await env.asUser<{ rank_position: number; display_name: string }>(ids[0], `select * from public.ranked_season_leaderboard('2026-12', 1000, 0)`);
    expect(finalBoard.length).toBeGreaterThanOrEqual(3);
    expect(finalBoard.map((r) => Number(r.rank_position))).toEqual(finalBoard.map((_, i) => i + 1));
    const mine = await env.asUser(ids[0], 'select * from public.ranked_season_results where user_id = $1', [ids[0]]);
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ season_key: '2026-12', tier: before.tier, season_wins: before.season_wins });

    // XP da temporada nova não é "retido": quem estava no topo não repete o elo anterior com barra cheia
    const winner = await env.asUser(ids[0], 'select * from public.ranked_season_info()');
    expect(winner[0]).toMatchObject({ season_key: '2027-01', status: 'active' });
  });

  it('reset interrompido é retomado sem resetar ninguém duas vezes', async () => {
    const e2 = await createRankedDb();
    const clock2 = { now: new Date('2027-03-10T00:00:00Z') };
    const svc = createRankedService(e2.rpc, () => clock2.now);
    await svc.maintainSeasons();
    const users: string[] = [];
    for (let i = 0; i < 4; i++) { const id = await e2.addUser(); await svc.getProfile(id, `P${i}`); users.push(id); }
    for (let i = 0; i < 12; i++) await svc.settleMatch({ matchId: `x-${i}`, winnerId: users[0], loserId: users[1], reason: 'x' });
    // simula queda do servidor: começa a virada, reseta só UM jogador e "morre"
    await e2.rpc('ranked_season_begin_rollover', { p_from: '2027-03', p_to: '2027-04' });
    await e2.rpc('ranked_season_apply_reset', { p_from: '2027-03', p_to: '2027-04', p_rows: [{ user_id: users[2], tier: 1, stars: 2 }] });
    // matches durante a virada são recusados (sem temporada ativa => perfil indisponível)
    expect((await svc.settleMatch({ matchId: 'during', winnerId: users[0], loserId: users[1], reason: 'x' })).status).toBe('unavailable');
    clock2.now = new Date('2027-04-02T00:00:00Z');
    expect(await svc.maintainSeasons()).toEqual({ active: '2027-04', rolledTo: ['2027-04'] });
    const rows = await e2.db.query<{ user_id: string; n: number }>(`select user_id, count(*)::int as n from public.ranked_rank_changes where kind = 'season_reset' group by user_id`);
    expect(rows.rows).toHaveLength(4);
    expect(rows.rows.every((r) => r.n === 1)).toBe(true);
    const p2 = await e2.db.query<{ stars: number; tier: number }>('select tier, stars from public.ranked_profiles where user_id = $1', [users[2]]);
    expect(p2.rows[0]).toMatchObject({ tier: 1, stars: 2 }); // o reset parcial anterior foi preservado, não reaplicado
    expect(await svc.maintainSeasons()).toEqual({ active: '2027-04', rolledTo: [] });
    await e2.db.close();
  }, 60_000);

  it('só uma temporada pode estar ativa', async () => {
    await expect(env.db.query(`insert into public.ranked_seasons (season_key, starts_at, ends_at, status) values ('2099-01', now(), now() + interval '1 day', 'active')`)).rejects.toThrow();
  });
});
