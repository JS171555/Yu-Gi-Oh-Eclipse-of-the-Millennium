import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import type { RpcCaller } from '../../../server/ranked/rankedService';

const PRELUDE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public, auth to anon, authenticated, service_role;
`;

/** Postgres real (WASM) com ranqueado + amigos aplicados e papéis estilo Supabase. */
export async function createFriendsDb() {
  const db = new PGlite();
  await db.exec(PRELUDE);
  await db.exec(readFileSync('supabase/migrations/20261220000000_ranked_pvp.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/20261226000000_friends.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/20261227000000_leaderboard_identity.sql', 'utf8'));

  async function inRole<T>(role: string, uid: string | null, work: (tx: { query: PGlite['query'] }) => Promise<T>): Promise<T> {
    return db.transaction(async (tx) => {
      await tx.exec(`set local role ${role}`);
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid ?? '']);
      return work(tx as unknown as { query: PGlite['query'] });
    });
  }
  /** SQL como usuário autenticado (RLS ativa). */
  async function asUser<T = Record<string, unknown>>(uid: string, sql: string, params: unknown[] = []): Promise<T[]> {
    return inRole('authenticated', uid, async (tx) => (await tx.query<T>(sql, params)).rows);
  }
  async function asAnon<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    return inRole('anon', null, async (tx) => (await tx.query<T>(sql, params)).rows);
  }
  async function asService<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    return inRole('service_role', null, async (tx) => (await tx.query<T>(sql, params)).rows);
  }
  async function addUser(): Promise<string> {
    const { rows } = await db.query<{ id: string }>('insert into auth.users (email) values ($1) returning id', [`u${Math.random()}@test`]);
    return rows[0].id;
  }
  /** RPC como service_role (o papel do servidor PvP). */
  const rpc: RpcCaller = async (fn, args = {}) => {
    const keys = Object.keys(args);
    const sql = `select * from public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')})`;
    const values = keys.map((k) => { const v = args[k]; return v !== null && typeof v === 'object' ? JSON.stringify(v) : v; });
    const rows = (await inRole('service_role', null, (tx) => tx.query<Record<string, unknown>>(sql, values))).rows;
    if (rows.length === 1 && Object.keys(rows[0]).length === 1 && fn in rows[0]) return rows[0][fn];
    return rows;
  };
  return { db, rpc, asUser, asAnon, asService, addUser };
}
export type FriendsDb = Awaited<ReturnType<typeof createFriendsDb>>;
