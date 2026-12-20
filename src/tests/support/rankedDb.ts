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

/** Postgres real (WASM) com a migração de ranqueado aplicada + papéis estilo Supabase. */
export async function createRankedDb() {
  const db = new PGlite();
  await db.exec(PRELUDE);
  await db.exec(readFileSync('supabase/migrations/20261220000000_ranked_pvp.sql', 'utf8'));

  async function inRole<T>(role: string, uid: string | null, work: (tx: { query: PGlite['query'] }) => Promise<T>): Promise<T> {
    return db.transaction(async (tx) => {
      await tx.exec(`set local role ${role}`);
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid ?? '']);
      return work(tx as unknown as { query: PGlite['query'] });
    });
  }

  /** Executa como service_role (o único papel com acesso às funções de escrita). */
  const rpc: RpcCaller = async (fn, args = {}) => {
    const keys = Object.keys(args);
    const sql = `select * from public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')})`;
    const values = keys.map((k) => { const v = args[k]; return v !== null && typeof v === 'object' ? JSON.stringify(v) : v; });
    const result = await inRole('service_role', null, (tx) => tx.query<Record<string, unknown>>(sql, values));
    const rows = result.rows;
    if (rows.length === 1 && Object.keys(rows[0]).length === 1 && fn in rows[0]) return rows[0][fn];
    return rows;
  };

  /** Executa SQL como um usuário autenticado (RLS ativa). */
  async function asUser<T = Record<string, unknown>>(uid: string, sql: string, params: unknown[] = []): Promise<T[]> {
    return inRole('authenticated', uid, async (tx) => (await tx.query<T>(sql, params)).rows);
  }
  async function addUser(): Promise<string> {
    const { rows } = await db.query<{ id: string }>('insert into auth.users (email) values ($1) returning id', [`u${Math.random()}@test`]);
    return rows[0].id;
  }
  return { db, rpc, asUser, addUser };
}
export type RankedDb = Awaited<ReturnType<typeof createRankedDb>>;
