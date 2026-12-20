-- =============================================================================
-- PvP RANQUEADO — esquema, RLS e funções (migração ADITIVA: não altera nem remove
-- nenhuma tabela existente, incluindo player_saves).
--
-- Modelo de segurança:
--  * Clientes (anon/authenticated) só LEEM: o próprio perfil, o próprio histórico e
--    o placar (via funções SECURITY DEFINER que expõem apenas campos públicos).
--  * Toda escrita (resultado de partida, XP, temporadas) é feita por funções que só
--    o service_role executa — usado exclusivamente pelo servidor PvP autoritativo.
--  * A chave service_role NUNCA vai ao frontend.
-- =============================================================================

create table if not exists public.ranked_seasons (
  season_key   text primary key check (season_key ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  starts_at    timestamptz not null,
  ends_at      timestamptz not null check (ends_at > starts_at),
  status       text not null default 'upcoming' check (status in ('upcoming','active','closing','closed')),
  closed_at    timestamptz,
  created_at   timestamptz not null default now()
);
-- No máximo UMA temporada ativa (garante a unicidade mesmo sob concorrência).
create unique index if not exists ranked_seasons_single_active on public.ranked_seasons ((status)) where status = 'active';

create table if not exists public.ranked_profiles (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  display_name   text not null check (char_length(display_name) between 1 and 40),
  season_key     text not null references public.ranked_seasons(season_key),
  tier           smallint not null default 1 check (tier between 1 and 6),
  stars          smallint not null default 1 check (stars between 1 and 5),
  xp             integer  not null default 0 check (xp >= 0),
  season_xp      integer  not null default 0 check (season_xp >= 0),
  season_wins    integer  not null default 0 check (season_wins >= 0),
  season_losses  integer  not null default 0 check (season_losses >= 0),
  wins           integer  not null default 0 check (wins >= 0),
  losses         integer  not null default 0 check (losses >= 0),
  total_matches  integer  not null default 0 check (total_matches >= 0),
  version        integer  not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Índice do placar: ordem = elo, estrelas, XP da barra, XP sazonal, vitórias, desempate estável por user_id.
-- Colunas negadas para que uma única comparação de tupla (todas ascendentes) represente "melhor primeiro".
create index if not exists ranked_profiles_leaderboard_idx on public.ranked_profiles
  (season_key, (-tier), (-stars), (-xp), (-season_xp), (-season_wins), user_id);

create table if not exists public.ranked_matches (
  match_id        text primary key check (char_length(match_id) between 1 and 120),
  season_key      text not null references public.ranked_seasons(season_key),
  winner_id       uuid not null references auth.users(id) on delete cascade,
  loser_id        uuid not null references auth.users(id) on delete cascade,
  winner_name     text not null,
  loser_name      text not null,
  reason          text not null default 'life-points',
  winner_before   jsonb not null,
  winner_after    jsonb not null,
  loser_before    jsonb not null,
  loser_after     jsonb not null,
  winner_xp_delta integer not null,
  loser_xp_delta  integer not null,
  created_at      timestamptz not null default now(),
  check (winner_id <> loser_id)
);
create index if not exists ranked_matches_winner_idx on public.ranked_matches (winner_id, created_at desc);
create index if not exists ranked_matches_loser_idx  on public.ranked_matches (loser_id, created_at desc);

create table if not exists public.ranked_rank_changes (
  id          bigserial primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  season_key  text not null references public.ranked_seasons(season_key),
  match_id    text references public.ranked_matches(match_id) on delete cascade,
  kind        text not null check (kind in ('promotion','demotion','season_reset')),
  from_tier   smallint not null, from_stars smallint not null,
  to_tier     smallint not null, to_stars   smallint not null,
  created_at  timestamptz not null default now()
);
create index if not exists ranked_rank_changes_user_idx on public.ranked_rank_changes (user_id, created_at desc);
-- Uma mesma partida nunca registra duas vezes a mesma mudança para o mesmo jogador.
create unique index if not exists ranked_rank_changes_once_per_match on public.ranked_rank_changes (match_id, user_id, kind) where match_id is not null;
-- Um reset de temporada por jogador/temporada.
create unique index if not exists ranked_rank_changes_one_reset on public.ranked_rank_changes (user_id, season_key, kind) where kind = 'season_reset';

create table if not exists public.ranked_season_results (
  season_key    text not null references public.ranked_seasons(season_key),
  user_id       uuid not null references auth.users(id) on delete cascade,
  final_position integer not null,
  display_name  text not null,
  tier          smallint not null, stars smallint not null, xp integer not null,
  season_xp     integer not null, season_wins integer not null, season_losses integer not null,
  created_at    timestamptz not null default now(),
  primary key (season_key, user_id)
);
create index if not exists ranked_season_results_pos_idx on public.ranked_season_results (season_key, final_position);

-- -----------------------------------------------------------------------------
-- RLS: leitura só dos próprios dados; NENHUMA política de escrita para clientes.
-- -----------------------------------------------------------------------------
alter table public.ranked_seasons        enable row level security;
alter table public.ranked_profiles       enable row level security;
alter table public.ranked_matches        enable row level security;
alter table public.ranked_rank_changes   enable row level security;
alter table public.ranked_season_results enable row level security;

revoke all on public.ranked_seasons, public.ranked_profiles, public.ranked_matches, public.ranked_rank_changes, public.ranked_season_results from anon, authenticated;
revoke all on sequence public.ranked_rank_changes_id_seq from anon, authenticated;
grant select on public.ranked_seasons, public.ranked_profiles, public.ranked_matches, public.ranked_rank_changes, public.ranked_season_results to authenticated;

drop policy if exists ranked_seasons_read on public.ranked_seasons;
create policy ranked_seasons_read on public.ranked_seasons for select to authenticated using (true);
drop policy if exists ranked_profiles_own on public.ranked_profiles;
create policy ranked_profiles_own on public.ranked_profiles for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists ranked_matches_own on public.ranked_matches;
create policy ranked_matches_own on public.ranked_matches for select to authenticated using (winner_id = (select auth.uid()) or loser_id = (select auth.uid()));
drop policy if exists ranked_rank_changes_own on public.ranked_rank_changes;
create policy ranked_rank_changes_own on public.ranked_rank_changes for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists ranked_season_results_own on public.ranked_season_results;
create policy ranked_season_results_own on public.ranked_season_results for select to authenticated using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- Funções de LEITURA para clientes autenticados (campos públicos apenas).
-- -----------------------------------------------------------------------------

-- Cria o perfil do próprio usuário (estado inicial fixo) se ainda não existir e devolve temporada ativa.
create or replace function public.ranked_ensure_my_profile(p_display_name text)
returns public.ranked_profiles
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
  season text;
  result public.ranked_profiles;
  name text := left(btrim(coalesce(p_display_name, '')), 40);
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if name = '' then name := 'Duelista'; end if;
  select season_key into season from public.ranked_seasons where status = 'active';
  if season is null then
    perform public.ranked_ensure_active_season(to_char(now() at time zone 'utc', 'YYYY-MM'));
    select season_key into season from public.ranked_seasons where status = 'active';
  end if;
  insert into public.ranked_profiles (user_id, display_name, season_key) values (uid, name, season)
    on conflict (user_id) do nothing;
  select * into result from public.ranked_profiles where user_id = uid;
  return result;
end $$;

create or replace function public.ranked_leaderboard(p_limit integer default 25, p_offset integer default 0)
returns table (rank_position bigint, display_name text, tier smallint, stars smallint, xp integer, season_xp integer, season_wins integer, season_losses integer, is_me boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  select row_number() over (order by (-p.tier), (-p.stars), (-p.xp), (-p.season_xp), (-p.season_wins), p.user_id) + greatest(p_offset, 0) as rank_position,
         p.display_name, p.tier, p.stars, p.xp, p.season_xp, p.season_wins, p.season_losses, p.user_id = auth.uid()
    from (
      select * from public.ranked_profiles
       where season_key = (select season_key from public.ranked_seasons where status in ('active','closing') order by starts_at desc limit 1)
       order by (-tier), (-stars), (-xp), (-season_xp), (-season_wins), user_id
       limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
    ) p
   where auth.uid() is not null
   order by rank_position;
$$;

-- Posição do jogador autenticado no placar atual (null se ainda não jogou/perfil inexistente) + total.
create or replace function public.ranked_my_position()
returns table (rank_position bigint, total bigint)
language sql stable security definer set search_path = public, pg_temp as $$
  with s as (select season_key from public.ranked_seasons where status in ('active','closing') order by starts_at desc limit 1),
       me as (select * from public.ranked_profiles where user_id = auth.uid() and season_key = (select season_key from s))
  select case when exists (select 1 from me) then
           1 + (select count(*) from public.ranked_profiles p, me
                 where p.season_key = me.season_key
                   and (-p.tier, -p.stars, -p.xp, -p.season_xp, -p.season_wins, p.user_id) < (-me.tier, -me.stars, -me.xp, -me.season_xp, -me.season_wins, me.user_id))
         end,
         (select count(*) from public.ranked_profiles p where p.season_key = (select season_key from s))
   where auth.uid() is not null;
$$;

-- Temporada vigente (ativa, ou em virada) — usada pela interface e pelo agendador do servidor.
create or replace function public.ranked_season_info()
returns table (season_key text, status text, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public, pg_temp as $$
  select s.season_key, s.status, s.starts_at, s.ends_at from public.ranked_seasons s
   where s.status in ('active','closing') order by s.starts_at desc limit 1;
$$;

-- Placar final de uma temporada encerrada (histórico acessível).
create or replace function public.ranked_season_leaderboard(p_season text, p_limit integer default 25, p_offset integer default 0)
returns table (rank_position integer, display_name text, tier smallint, stars smallint, xp integer, season_xp integer, season_wins integer, season_losses integer, is_me boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  select r.final_position, r.display_name, r.tier, r.stars, r.xp, r.season_xp, r.season_wins, r.season_losses, r.user_id = auth.uid()
    from public.ranked_season_results r
   where r.season_key = p_season and auth.uid() is not null
   order by r.final_position
   limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
$$;

-- -----------------------------------------------------------------------------
-- Funções de ESCRITA (somente service_role).
-- -----------------------------------------------------------------------------

-- Garante que exista a temporada p_key e que ela seja a ativa (só se não houver outra ativa/closing).
create or replace function public.ranked_ensure_active_season(p_key text)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  y int := substr(p_key, 1, 4)::int;
  m int := substr(p_key, 6, 2)::int;
  starts timestamptz := make_timestamptz(y, m, 1, 0, 0, 0, 'UTC');
  active_key text;
begin
  perform pg_advisory_xact_lock(hashtext('ranked_season_lifecycle'));
  select season_key into active_key from public.ranked_seasons where status in ('active','closing') order by starts_at desc limit 1;
  if active_key is not null then return active_key; end if;
  insert into public.ranked_seasons (season_key, starts_at, ends_at, status)
    values (p_key, starts, starts + interval '1 month', 'active')
    on conflict (season_key) do update set status = 'active' where public.ranked_seasons.status = 'upcoming';
  select season_key into active_key from public.ranked_seasons where status = 'active';
  return active_key;
end $$;

-- Registra o resultado de UMA partida de forma atômica e idempotente.
-- p_*_after: {"tier":..,"stars":..,"xp":..,"xp_delta":..,"season_xp_gain":..,"change":"promotion|demotion|..."}
-- Retorna {"status":"recorded"|"duplicate"|"conflict"|"season_mismatch"|"unknown_profile"}.
create or replace function public.ranked_record_match(
  p_match_id text, p_season text, p_winner uuid, p_loser uuid, p_reason text,
  p_winner_version integer, p_loser_version integer, p_winner_after jsonb, p_loser_after jsonb)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  w public.ranked_profiles; l public.ranked_profiles;
  inserted int;
  wt int := (p_winner_after->>'tier')::int; ws int := (p_winner_after->>'stars')::int; wx int := (p_winner_after->>'xp')::int;
  lt int := (p_loser_after->>'tier')::int;  ls int := (p_loser_after->>'stars')::int;  lx int := (p_loser_after->>'xp')::int;
begin
  if p_winner = p_loser then raise exception 'winner and loser must differ'; end if;
  if wt not between 1 and 6 or lt not between 1 and 6 or ws not between 1 and 5 or ls not between 1 and 5 or wx < 0 or lx < 0 then
    raise exception 'invalid rank state';
  end if;
  -- Trava as duas linhas em ordem determinística (evita deadlock entre partidas cruzadas).
  if p_winner < p_loser then
    select * into w from public.ranked_profiles where user_id = p_winner for update;
    select * into l from public.ranked_profiles where user_id = p_loser  for update;
  else
    select * into l from public.ranked_profiles where user_id = p_loser  for update;
    select * into w from public.ranked_profiles where user_id = p_winner for update;
  end if;
  if w.user_id is null or l.user_id is null then return jsonb_build_object('status','unknown_profile'); end if;
  -- Idempotência: o match_id é chave primária; uma segunda tentativa nunca altera XP de novo.
  if exists (select 1 from public.ranked_matches where match_id = p_match_id) then
    return jsonb_build_object('status','duplicate');
  end if;
  if w.season_key <> p_season or l.season_key <> p_season
     or not exists (select 1 from public.ranked_seasons where season_key = p_season and status = 'active') then
    return jsonb_build_object('status','season_mismatch');
  end if;
  if w.version <> p_winner_version or l.version <> p_loser_version then
    return jsonb_build_object('status','conflict');
  end if;

  insert into public.ranked_matches (match_id, season_key, winner_id, loser_id, winner_name, loser_name, reason,
      winner_before, winner_after, loser_before, loser_after, winner_xp_delta, loser_xp_delta)
    values (p_match_id, p_season, p_winner, p_loser, w.display_name, l.display_name, left(coalesce(p_reason,'life-points'), 40),
      jsonb_build_object('tier',w.tier,'stars',w.stars,'xp',w.xp), p_winner_after,
      jsonb_build_object('tier',l.tier,'stars',l.stars,'xp',l.xp), p_loser_after,
      coalesce((p_winner_after->>'xp_delta')::int, 0), coalesce((p_loser_after->>'xp_delta')::int, 0))
    on conflict (match_id) do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then return jsonb_build_object('status','duplicate'); end if;

  update public.ranked_profiles set tier = wt, stars = ws, xp = wx,
      season_xp = season_xp + greatest(coalesce((p_winner_after->>'season_xp_gain')::int, 0), 0),
      season_wins = season_wins + 1, wins = wins + 1, total_matches = total_matches + 1,
      version = version + 1, updated_at = now()
    where user_id = p_winner;
  update public.ranked_profiles set tier = lt, stars = ls, xp = lx,
      season_losses = season_losses + 1, losses = losses + 1, total_matches = total_matches + 1,
      version = version + 1, updated_at = now()
    where user_id = p_loser;

  if p_winner_after->>'change' in ('promotion','demotion') then
    insert into public.ranked_rank_changes (user_id, season_key, match_id, kind, from_tier, from_stars, to_tier, to_stars)
      values (p_winner, p_season, p_match_id, p_winner_after->>'change', w.tier, w.stars, wt, ws) on conflict do nothing;
  end if;
  if p_loser_after->>'change' in ('promotion','demotion') then
    insert into public.ranked_rank_changes (user_id, season_key, match_id, kind, from_tier, from_stars, to_tier, to_stars)
      values (p_loser, p_season, p_match_id, p_loser_after->>'change', l.tier, l.stars, lt, ls) on conflict do nothing;
  end if;
  return jsonb_build_object('status','recorded');
end $$;

-- Passo 1 da virada: congela a temporada (status closing), cria a próxima (upcoming) e grava o placar final.
-- Idempotente: só a primeira chamada que encontra status 'active' faz algo.
create or replace function public.ranked_season_begin_rollover(p_from text, p_to text)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  cur text;
  y int := substr(p_to, 1, 4)::int; m int := substr(p_to, 6, 2)::int;
  starts timestamptz := make_timestamptz(y, m, 1, 0, 0, 0, 'UTC');
begin
  perform pg_advisory_xact_lock(hashtext('ranked_season_lifecycle'));
  select status into cur from public.ranked_seasons where season_key = p_from for update;
  if cur is null then return 'missing'; end if;
  if cur <> 'active' then return cur; end if;
  if p_to <= p_from then raise exception 'next season must be after current'; end if;
  update public.ranked_seasons set status = 'closing' where season_key = p_from;
  insert into public.ranked_seasons (season_key, starts_at, ends_at, status)
    values (p_to, starts, starts + interval '1 month', 'upcoming') on conflict (season_key) do nothing;
  insert into public.ranked_season_results (season_key, user_id, final_position, display_name, tier, stars, xp, season_xp, season_wins, season_losses)
    select p_from, user_id, row_number() over (order by (-tier), (-stars), (-xp), (-season_xp), (-season_wins), user_id),
           display_name, tier, stars, xp, season_xp, season_wins, season_losses
      from public.ranked_profiles where season_key = p_from
    on conflict (season_key, user_id) do nothing;
  return 'closing';
end $$;

-- Lote de perfis ainda não resetados (para o servidor calcular o soft reset com a config central).
create or replace function public.ranked_season_pending_batch(p_from text, p_limit integer default 500)
returns table (user_id uuid, tier smallint, stars smallint, xp integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select p.user_id, p.tier, p.stars, p.xp from public.ranked_profiles p
   where p.season_key = p_from and exists (select 1 from public.ranked_seasons s where s.season_key = p_from and s.status = 'closing')
   order by p.user_id limit least(greatest(p_limit, 1), 1000);
$$;

-- Aplica o reset a um lote. Só mexe em perfis que AINDA estão na temporada antiga => nunca reseta duas vezes.
-- p_rows: [{"user_id":"..","tier":n,"stars":n}]
create or replace function public.ranked_season_apply_reset(p_from text, p_to text, p_rows jsonb)
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare n integer := 0; r record;
begin
  if not exists (select 1 from public.ranked_seasons where season_key = p_from and status = 'closing')
     or not exists (select 1 from public.ranked_seasons where season_key = p_to and status = 'upcoming') then
    return 0;
  end if;
  for r in select (e->>'user_id')::uuid as user_id, (e->>'tier')::int as tier, (e->>'stars')::int as stars from jsonb_array_elements(p_rows) e loop
    if r.tier not between 1 and 6 or r.stars not between 1 and 5 then raise exception 'invalid reset state'; end if;
    with old as (select tier, stars from public.ranked_profiles where user_id = r.user_id and season_key = p_from for update),
         upd as (
           update public.ranked_profiles p set tier = r.tier, stars = r.stars, xp = 0, season_xp = 0, season_wins = 0, season_losses = 0,
                  season_key = p_to, version = p.version + 1, updated_at = now()
             from old where p.user_id = r.user_id and p.season_key = p_from returning old.tier as ot, old.stars as os)
    insert into public.ranked_rank_changes (user_id, season_key, kind, from_tier, from_stars, to_tier, to_stars)
      select r.user_id, p_from, 'season_reset', ot, os, r.tier, r.stars from upd
      on conflict do nothing;
    if found then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- Passo final: com todos os perfis migrados, fecha a antiga e ativa a nova (idempotente).
create or replace function public.ranked_season_complete_rollover(p_from text, p_to text)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare pending integer;
begin
  perform pg_advisory_xact_lock(hashtext('ranked_season_lifecycle'));
  select count(*) into pending from public.ranked_profiles where season_key = p_from;
  if pending > 0 then return 'pending'; end if;
  if exists (select 1 from public.ranked_seasons where season_key = p_from and status = 'closing')
     and exists (select 1 from public.ranked_seasons where season_key = p_to and status = 'upcoming') then
    update public.ranked_seasons set status = 'closed', closed_at = now() where season_key = p_from;
    update public.ranked_seasons set status = 'active' where season_key = p_to;
    return 'completed';
  end if;
  return 'noop';
end $$;

-- Perfil de um usuário (uso do servidor após validar o JWT) criando-o se necessário.
create or replace function public.ranked_server_profile(p_user uuid, p_display_name text, p_refresh_name boolean default false)
returns public.ranked_profiles
language plpgsql security definer set search_path = public, pg_temp as $$
declare season text; result public.ranked_profiles; name text := left(btrim(coalesce(p_display_name,'')), 40);
begin
  if name = '' then name := 'Duelista'; end if;
  select season_key into season from public.ranked_seasons where status = 'active';
  if season is null then return null; end if;
  insert into public.ranked_profiles (user_id, display_name, season_key) values (p_user, name, season) on conflict (user_id) do nothing;
  if p_refresh_name then
    update public.ranked_profiles set display_name = name where user_id = p_user and display_name <> name;
  end if;
  select * into result from public.ranked_profiles where user_id = p_user;
  return result;
end $$;

-- -----------------------------------------------------------------------------
-- Permissões das funções: leitura -> authenticated; escrita -> service_role.
-- -----------------------------------------------------------------------------
revoke all on function public.ranked_ensure_my_profile(text), public.ranked_leaderboard(integer, integer), public.ranked_my_position(),
  public.ranked_season_leaderboard(text, integer, integer), public.ranked_season_info(),
  public.ranked_ensure_active_season(text), public.ranked_record_match(text, text, uuid, uuid, text, integer, integer, jsonb, jsonb),
  public.ranked_season_begin_rollover(text, text), public.ranked_season_pending_batch(text, integer),
  public.ranked_season_apply_reset(text, text, jsonb), public.ranked_season_complete_rollover(text, text),
  public.ranked_server_profile(uuid, text, boolean) from public, anon, authenticated;

grant execute on function public.ranked_ensure_my_profile(text), public.ranked_leaderboard(integer, integer), public.ranked_my_position(),
  public.ranked_season_leaderboard(text, integer, integer), public.ranked_season_info() to authenticated, service_role;
grant execute on function public.ranked_ensure_active_season(text), public.ranked_record_match(text, text, uuid, uuid, text, integer, integer, jsonb, jsonb),
  public.ranked_season_begin_rollover(text, text), public.ranked_season_pending_batch(text, integer),
  public.ranked_season_apply_reset(text, text, jsonb), public.ranked_season_complete_rollover(text, text),
  public.ranked_server_profile(uuid, text, boolean) to service_role;
