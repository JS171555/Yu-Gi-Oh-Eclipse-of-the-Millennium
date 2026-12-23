import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/** Papéis/esquema estilo Supabase + um player_saves equivalente ao do projeto real (RLS por auth.uid()). */
const PRELUDE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public, auth to anon, authenticated, service_role;
create table public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  collection jsonb not null default '{}'::jsonb,
  progress jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  pvp_name text,
  updated_at timestamptz not null default now()
);
alter table public.player_saves enable row level security;
create policy ps_select on public.player_saves for select to authenticated using (user_id = auth.uid());
create policy ps_insert on public.player_saves for insert to authenticated with check (user_id = auth.uid());
create policy ps_update on public.player_saves for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.player_saves to authenticated;
`;

export interface ShopDb {
  db: PGlite;
  addUser(collection?: Record<string, unknown> | null): Promise<string>;
  asUser<T = Record<string, unknown>>(uid: string, sql: string, params?: unknown[]): Promise<T[]>;
  call<T = Record<string, unknown>>(uid: string, fn: string, args?: unknown[]): Promise<T>;
  makeAdmin(uid: string): Promise<void>;
  applyMigration(): Promise<void>;
}

export async function createShopDb(options: { applyMigration?: boolean } = {}): Promise<ShopDb> {
  const db = new PGlite();
  await db.exec(PRELUDE);
  const migration = [
    '20261221000000_deck_shop.sql',
    '20261222000000_shop_featured.sql',
    '20261223000000_shop_catalog_added_at.sql',
    '20261224000000_shop_dartz_drops.sql',
    '20261225000000_shop_dartz_drops_v2.sql',
  ].map((file) => readFileSync(`supabase/migrations/${file}`, 'utf8')).join('\n');
  const applyMigration = async () => { await db.exec(migration); };
  if (options.applyMigration !== false) await applyMigration();

  async function asUser<T>(uid: string, sql: string, params: unknown[] = []): Promise<T[]> {
    return db.transaction(async (tx) => {
      await tx.exec('set local role authenticated');
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid]);
      return (await tx.query<T>(sql, params)).rows;
    });
  }
  /** Chama uma RPC como o usuário autenticado e devolve o jsonb; erros viram exceções com a mensagem do banco. */
  async function call<T>(uid: string, fn: string, args: unknown[] = []): Promise<T> {
    const placeholders = args.map((_, i) => `$${i + 1}`).join(', ');
    const rows = await asUser<Record<string, T>>(uid, `select public.${fn}(${placeholders}) as r`, args);
    return rows[0].r;
  }
  async function addUser(collection: Record<string, unknown> | null = {}): Promise<string> {
    const { rows } = await db.query<{ id: string }>('insert into auth.users (email) values ($1) returning id', [`u${Math.random()}@test`]);
    if (collection) await db.query('insert into public.player_saves (user_id, collection) values ($1, $2)', [rows[0].id, JSON.stringify(collection)]);
    return rows[0].id;
  }
  async function makeAdmin(uid: string) { await db.query('insert into public.shop_admins (user_id) values ($1)', [uid]); }
  return { db, addUser, asUser, call, makeAdmin, applyMigration };
}
