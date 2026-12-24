-- =============================================================================
-- SISTEMA DE AMIGOS — ID público, amizades, pedidos e convites de duelo 1v1
-- (migração ADITIVA: não altera nem remove nenhuma tabela existente).
--
-- Modelo de segurança:
--  * Nenhuma tabela aceita escrita direta de anon/authenticated. Toda mudança passa
--    por funções SECURITY DEFINER que usam auth.uid() (identidade da sessão), nunca
--    um id enviado pelo frontend.
--  * Clientes só LEEM as próprias linhas (RLS) — isso também alimenta o Realtime.
--  * A busca/perfil público expõe apenas: ID público, nome, avatar, cartas favoritas e
--    estatísticas de ranqueado. Nunca e-mail, id de autenticação, inventário ou saves.
--  * O id do Supabase Auth NUNCA é exposto: o identificador público é `public_id`.
--  * Operações são atômicas (travas consultivas + índices únicos parciais), então
--    pedidos/convites duplicados e corridas entre aceitar/cancelar são impossíveis.
--  * O servidor PvP (service_role) valida o convite aceito antes de abrir a sala direta.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Perfil público (opt-in automático no primeiro login) + ID público permanente.
-- -----------------------------------------------------------------------------
create table if not exists public.player_public_profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  public_id    text not null unique check (public_id ~ '^[A-HJ-NP-Z2-9]{8}$'),
  display_name text not null check (char_length(display_name) between 2 and 24),
  avatar       text not null default 'yugi' check (avatar in ('yugi','simon','royal-guard','iona','dartz')),
  favorites    integer[] not null default '{}' check (coalesce(array_length(favorites, 1), 0) <= 5),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists player_public_profiles_name_idx on public.player_public_profiles (lower(display_name) text_pattern_ops);

create table if not exists public.friendships (
  user_a     uuid not null references auth.users(id) on delete cascade,
  user_b     uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  -- Par canônico (menor id primeiro): a mesma amizade nunca existe duas vezes.
  check (user_a < user_b)
);
create index if not exists friendships_b_idx on public.friendships (user_b);

create table if not exists public.friend_requests (
  id           uuid primary key default gen_random_uuid(),
  sender_id    uuid not null references auth.users(id) on delete cascade,
  receiver_id  uuid not null references auth.users(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  check (sender_id <> receiver_id)
);
-- No máximo UM pedido pendente por par, em qualquer direção.
create unique index if not exists friend_requests_one_pending_pair on public.friend_requests
  (least(sender_id, receiver_id), greatest(sender_id, receiver_id)) where status = 'pending';
create index if not exists friend_requests_receiver_idx on public.friend_requests (receiver_id) where status = 'pending';
create index if not exists friend_requests_sender_idx on public.friend_requests (sender_id) where status = 'pending';

create table if not exists public.duel_invites (
  id            uuid primary key default gen_random_uuid(),
  challenger_id uuid not null references auth.users(id) on delete cascade,
  challenged_id uuid not null references auth.users(id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending','accepted','declined','cancelled','expired','started')),
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null default (now() + interval '90 seconds'),
  responded_at  timestamptz,
  started_at    timestamptz,
  check (challenger_id <> challenged_id)
);
-- Cada jogador tem no máximo um convite PENDENTE como desafiante e um como desafiado.
create unique index if not exists duel_invites_one_pending_challenger on public.duel_invites (challenger_id) where status = 'pending';
create unique index if not exists duel_invites_one_pending_challenged on public.duel_invites (challenged_id) where status = 'pending';
create index if not exists duel_invites_challenged_idx on public.duel_invites (challenged_id, created_at desc);
create index if not exists duel_invites_challenger_idx on public.duel_invites (challenger_id, created_at desc);

-- -----------------------------------------------------------------------------
-- RLS: cada jogador só enxerga as próprias linhas; ninguém escreve direto.
-- -----------------------------------------------------------------------------
alter table public.player_public_profiles enable row level security;
alter table public.friendships            enable row level security;
alter table public.friend_requests        enable row level security;
alter table public.duel_invites           enable row level security;

revoke all on public.player_public_profiles, public.friendships, public.friend_requests, public.duel_invites from anon, authenticated;
grant select on public.friendships, public.friend_requests, public.duel_invites to authenticated;

drop policy if exists friendships_own on public.friendships;
create policy friendships_own on public.friendships for select to authenticated
  using (user_a = (select auth.uid()) or user_b = (select auth.uid()));
drop policy if exists friend_requests_own on public.friend_requests;
create policy friend_requests_own on public.friend_requests for select to authenticated
  using (sender_id = (select auth.uid()) or receiver_id = (select auth.uid()));
drop policy if exists duel_invites_own on public.duel_invites;
create policy duel_invites_own on public.duel_invites for select to authenticated
  using (challenger_id = (select auth.uid()) or challenged_id = (select auth.uid()));

-- Realtime: pedidos, amizades e convites chegam ao vivo (a RLS acima filtra por jogador).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.friend_requests; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.friendships; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.duel_invites; exception when duplicate_object then null; end;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- Auxiliares internos (não executáveis por clientes).
-- -----------------------------------------------------------------------------
create or replace function public.friends_gen_public_id() returns text
language plpgsql volatile as $$
declare chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; out text := ''; i int;
begin
  for i in 1..8 loop out := out || substr(chars, 1 + floor(random() * length(chars))::int, 1); end loop;
  return out;
end $$;

create or replace function public.friends_clean_name(p_name text) returns text
language sql immutable as $$
  select left(btrim(regexp_replace(regexp_replace(coalesce(p_name, ''), '[\x01-\x1f\x7f<>]', '', 'g'), '\s+', ' ', 'g')), 24)
$$;

-- Trava por jogador (ordem fixa de ids evita deadlock) para serializar operações do mesmo par.
create or replace function public.friends_lock_pair(p_x uuid, p_y uuid) returns void
language plpgsql as $$
declare lo uuid := least(p_x, p_y); hi uuid := greatest(p_x, p_y);
begin
  perform pg_advisory_xact_lock(hashtextextended('friends:' || lo::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('friends:' || hi::text, 0));
end $$;

create or replace function public.friends_require_uid() returns uuid
language plpgsql stable as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'NOT_AUTHENTICATED' using errcode = 'P0001'; end if;
  return uid;
end $$;

create or replace function public.friends_are_friends(p_x uuid, p_y uuid) returns boolean
language sql stable as $$
  select exists (select 1 from public.friendships where user_a = least(p_x, p_y) and user_b = greatest(p_x, p_y))
$$;

-- Marca como expirados convites pendentes vencidos e aceitos que ninguém abriu a tempo.
create or replace function public.duel_invites_sweep() returns void
language sql as $$
  update public.duel_invites set status = 'expired', responded_at = coalesce(responded_at, now())
   where (status = 'pending' and expires_at <= now())
      or (status = 'accepted' and responded_at <= now() - interval '120 seconds')
$$;

-- -----------------------------------------------------------------------------
-- Perfil público próprio.
-- -----------------------------------------------------------------------------
create or replace function public.friends_ensure_profile(p_name text, p_avatar text default 'yugi', p_favorites integer[] default '{}')
returns table (public_id text, display_name text, avatar text, favorites integer[])
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := public.friends_require_uid();
  v_name text := public.friends_clean_name(p_name);
  v_avatar text := case when p_avatar in ('yugi','simon','royal-guard','iona','dartz') then p_avatar else 'yugi' end;
  v_favs integer[];
  v_id text;
  tries int := 0;
begin
  if char_length(v_name) < 2 then raise exception 'INVALID_NAME' using errcode = 'P0001'; end if;
  select coalesce(array_agg(f order by o), '{}') into v_favs
    from (select f, min(o) as o from unnest(coalesce(p_favorites, '{}')) with ordinality as t(f, o) where f between 1 and 100000 group by f order by min(o) limit 5) s;
  if exists (select 1 from public.player_public_profiles where user_id = uid) then
    update public.player_public_profiles set display_name = v_name, avatar = v_avatar, favorites = v_favs, updated_at = now() where user_id = uid;
  else
    loop
      v_id := public.friends_gen_public_id();
      begin
        insert into public.player_public_profiles (user_id, public_id, display_name, avatar, favorites) values (uid, v_id, v_name, v_avatar, v_favs);
        exit;
      exception when unique_violation then
        -- Outra sessão pode ter criado o perfil neste instante; senão, apenas o public_id colidiu.
        if exists (select 1 from public.player_public_profiles where user_id = uid) then
          update public.player_public_profiles set display_name = v_name, avatar = v_avatar, favorites = v_favs, updated_at = now() where user_id = uid;
          exit;
        end if;
        tries := tries + 1;
        if tries > 20 then raise; end if;
      end;
    end loop;
  end if;
  return query select p.public_id, p.display_name, p.avatar, p.favorites from public.player_public_profiles p where p.user_id = uid;
end $$;

-- -----------------------------------------------------------------------------
-- Busca por nome (prefixo) ou ID público (exato). Apenas campos públicos.
-- -----------------------------------------------------------------------------
create or replace function public.friends_search(p_query text)
returns table (public_id text, display_name text, avatar text, tier smallint, stars smallint, relation text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  uid uuid := public.friends_require_uid();
  q text := btrim(coalesce(p_query, ''));
  q_id text := upper(regexp_replace(q, '[^A-Za-z0-9]', '', 'g'));
  q_name text;
begin
  if char_length(q) < 2 or char_length(q) > 40 then return; end if;
  -- Escapa curingas do LIKE para a busca ser sempre por prefixo literal.
  q_name := regexp_replace(lower(q), '([\\%_])', '\\\1', 'g') || '%';
  return query
    select p.public_id, p.display_name, p.avatar, rp.tier, rp.stars,
           case
             when public.friends_are_friends(uid, p.user_id) then 'friend'
             when exists (select 1 from public.friend_requests r where r.status = 'pending' and r.sender_id = uid and r.receiver_id = p.user_id) then 'outgoing'
             when exists (select 1 from public.friend_requests r where r.status = 'pending' and r.sender_id = p.user_id and r.receiver_id = uid) then 'incoming'
             else 'none'
           end
      from public.player_public_profiles p
      left join public.ranked_profiles rp on rp.user_id = p.user_id
     where p.user_id <> uid
       and (p.public_id = q_id or lower(p.display_name) like q_name)
     order by (p.public_id = q_id) desc, lower(p.display_name), p.public_id
     limit 20;
end $$;

-- -----------------------------------------------------------------------------
-- Pedidos de amizade.
-- -----------------------------------------------------------------------------
create or replace function public.friends_send_request(p_public_id text)
returns table (result text, request_id uuid)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := public.friends_require_uid();
  target uuid;
  existing public.friend_requests;
  new_id uuid;
begin
  select user_id into target from public.player_public_profiles where public_id = upper(regexp_replace(coalesce(p_public_id, ''), '[^A-Za-z0-9]', '', 'g'));
  if target is null then raise exception 'PLAYER_NOT_FOUND' using errcode = 'P0001'; end if;
  if target = uid then raise exception 'CANNOT_ADD_SELF' using errcode = 'P0001'; end if;
  perform public.friends_lock_pair(uid, target);
  if public.friends_are_friends(uid, target) then raise exception 'ALREADY_FRIENDS' using errcode = 'P0001'; end if;
  select * into existing from public.friend_requests
   where status = 'pending' and least(sender_id, receiver_id) = least(uid, target) and greatest(sender_id, receiver_id) = greatest(uid, target);
  if found then
    if existing.sender_id = uid then raise exception 'REQUEST_ALREADY_SENT' using errcode = 'P0001'; end if;
    -- O outro jogador já tinha pedido a amizade: aceitar é o resultado natural.
    update public.friend_requests set status = 'accepted', responded_at = now() where id = existing.id;
    insert into public.friendships (user_a, user_b) values (least(uid, target), greatest(uid, target)) on conflict do nothing;
    return query select 'accepted'::text, existing.id;
    return;
  end if;
  if (select count(*) from public.friend_requests where sender_id = uid and status = 'pending') >= 50 then
    raise exception 'TOO_MANY_REQUESTS' using errcode = 'P0001';
  end if;
  insert into public.friend_requests (sender_id, receiver_id) values (uid, target) returning id into new_id;
  return query select 'sent'::text, new_id;
end $$;

create or replace function public.friends_respond_request(p_request_id uuid, p_accept boolean)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := public.friends_require_uid();
  req public.friend_requests;
begin
  select * into req from public.friend_requests where id = p_request_id;
  -- Mensagem idêntica para "não existe" e "não é seu": nada vaza sobre pedidos alheios.
  if not found or req.receiver_id <> uid then raise exception 'REQUEST_NOT_FOUND' using errcode = 'P0001'; end if;
  perform public.friends_lock_pair(req.sender_id, req.receiver_id);
  select * into req from public.friend_requests where id = p_request_id for update;
  if req.status <> 'pending' then raise exception 'REQUEST_NOT_PENDING' using errcode = 'P0001'; end if;
  if p_accept then
    update public.friend_requests set status = 'accepted', responded_at = now() where id = req.id;
    insert into public.friendships (user_a, user_b) values (least(req.sender_id, req.receiver_id), greatest(req.sender_id, req.receiver_id)) on conflict do nothing;
    return 'accepted';
  end if;
  update public.friend_requests set status = 'declined', responded_at = now() where id = req.id;
  return 'declined';
end $$;

create or replace function public.friends_cancel_request(p_request_id uuid)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := public.friends_require_uid();
  req public.friend_requests;
begin
  select * into req from public.friend_requests where id = p_request_id;
  if not found or req.sender_id <> uid then raise exception 'REQUEST_NOT_FOUND' using errcode = 'P0001'; end if;
  perform public.friends_lock_pair(req.sender_id, req.receiver_id);
  select * into req from public.friend_requests where id = p_request_id for update;
  if req.status <> 'pending' then raise exception 'REQUEST_NOT_PENDING' using errcode = 'P0001'; end if;
  update public.friend_requests set status = 'cancelled', responded_at = now() where id = req.id;
  return 'cancelled';
end $$;

create or replace function public.friends_remove(p_public_id text)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := public.friends_require_uid();
  target uuid;
begin
  select user_id into target from public.player_public_profiles where public_id = upper(regexp_replace(coalesce(p_public_id, ''), '[^A-Za-z0-9]', '', 'g'));
  if target is null then raise exception 'PLAYER_NOT_FOUND' using errcode = 'P0001'; end if;
  perform public.friends_lock_pair(uid, target);
  delete from public.friendships where user_a = least(uid, target) and user_b = greatest(uid, target);
  if not found then raise exception 'NOT_FRIENDS' using errcode = 'P0001'; end if;
  -- Um convite de duelo pendente entre os dois deixa de fazer sentido.
  update public.duel_invites set status = 'cancelled', responded_at = now()
   where status in ('pending','accepted') and least(challenger_id, challenged_id) = least(uid, target) and greatest(challenger_id, challenged_id) = greatest(uid, target);
  return 'removed';
end $$;

-- -----------------------------------------------------------------------------
-- Listas do próprio jogador.
-- -----------------------------------------------------------------------------
create or replace function public.friends_list()
returns table (public_id text, display_name text, avatar text, tier smallint, stars smallint, since timestamptz)
language sql stable security definer set search_path = public, pg_temp as $$
  select p.public_id, p.display_name, p.avatar, rp.tier, rp.stars, f.created_at
    from public.friendships f
    join public.player_public_profiles p on p.user_id = case when f.user_a = auth.uid() then f.user_b else f.user_a end
    left join public.ranked_profiles rp on rp.user_id = p.user_id
   where auth.uid() is not null and (f.user_a = auth.uid() or f.user_b = auth.uid())
   order by lower(p.display_name), p.public_id
$$;

create or replace function public.friends_requests()
returns table (id uuid, direction text, public_id text, display_name text, avatar text, tier smallint, stars smallint, created_at timestamptz)
language sql stable security definer set search_path = public, pg_temp as $$
  select r.id, case when r.sender_id = auth.uid() then 'outgoing' else 'incoming' end, p.public_id, p.display_name, p.avatar, rp.tier, rp.stars, r.created_at
    from public.friend_requests r
    join public.player_public_profiles p on p.user_id = case when r.sender_id = auth.uid() then r.receiver_id else r.sender_id end
    left join public.ranked_profiles rp on rp.user_id = p.user_id
   where auth.uid() is not null and r.status = 'pending' and (r.sender_id = auth.uid() or r.receiver_id = auth.uid())
   order by r.created_at desc
$$;

-- -----------------------------------------------------------------------------
-- Perfil público (somente leitura) de qualquer jogador, por ID público.
-- -----------------------------------------------------------------------------
create or replace function public.friends_public_profile(p_public_id text)
returns table (public_id text, display_name text, avatar text, favorites integer[], member_since timestamptz,
               tier smallint, stars smallint, wins integer, losses integer, total_matches integer, season_wins integer, season_losses integer, season_xp integer,
               relation text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := public.friends_require_uid();
begin
  return query
    select p.public_id, p.display_name, p.avatar, p.favorites, p.created_at,
           rp.tier, rp.stars, rp.wins, rp.losses, rp.total_matches, rp.season_wins, rp.season_losses, rp.season_xp,
           case
             when p.user_id = uid then 'self'
             when public.friends_are_friends(uid, p.user_id) then 'friend'
             when exists (select 1 from public.friend_requests r where r.status = 'pending' and r.sender_id = uid and r.receiver_id = p.user_id) then 'outgoing'
             when exists (select 1 from public.friend_requests r where r.status = 'pending' and r.sender_id = p.user_id and r.receiver_id = uid) then 'incoming'
             else 'none'
           end
      from public.player_public_profiles p
      left join public.ranked_profiles rp on rp.user_id = p.user_id
     where p.public_id = upper(regexp_replace(coalesce(p_public_id, ''), '[^A-Za-z0-9]', '', 'g'));
end $$;

-- -----------------------------------------------------------------------------
-- Convites de duelo 1v1 (somente entre amigos).
-- -----------------------------------------------------------------------------
create or replace function public.duel_invite_send(p_public_id text)
returns table (id uuid, expires_at timestamptz)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := public.friends_require_uid();
  target uuid;
  new_row public.duel_invites;
begin
  select user_id into target from public.player_public_profiles where public_id = upper(regexp_replace(coalesce(p_public_id, ''), '[^A-Za-z0-9]', '', 'g'));
  if target is null then raise exception 'PLAYER_NOT_FOUND' using errcode = 'P0001'; end if;
  if target = uid then raise exception 'CANNOT_CHALLENGE_SELF' using errcode = 'P0001'; end if;
  perform public.friends_lock_pair(uid, target);
  if not public.friends_are_friends(uid, target) then raise exception 'NOT_FRIENDS' using errcode = 'P0001'; end if;
  perform public.duel_invites_sweep();
  -- Conflitos: quem desafia não pode ter convite vivo (enviado ou recebido); o alvo também não.
  if exists (select 1 from public.duel_invites i where i.status in ('pending','accepted') and (i.challenger_id = uid or i.challenged_id = uid)) then
    raise exception 'YOU_HAVE_ACTIVE_INVITE' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.duel_invites i where i.status in ('pending','accepted') and (i.challenger_id = target or i.challenged_id = target)) then
    raise exception 'TARGET_BUSY' using errcode = 'P0001';
  end if;
  insert into public.duel_invites (challenger_id, challenged_id) values (uid, target) returning * into new_row;
  return query select new_row.id, new_row.expires_at;
end $$;

create or replace function public.duel_invite_respond(p_invite_id uuid, p_accept boolean)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := public.friends_require_uid();
  inv public.duel_invites;
begin
  select * into inv from public.duel_invites where id = p_invite_id;
  if not found or inv.challenged_id <> uid then raise exception 'INVITE_NOT_FOUND' using errcode = 'P0001'; end if;
  perform public.friends_lock_pair(inv.challenger_id, inv.challenged_id);
  select * into inv from public.duel_invites where id = p_invite_id for update;
  if inv.status = 'pending' and inv.expires_at <= now() then
    update public.duel_invites set status = 'expired', responded_at = now() where id = inv.id;
    raise exception 'INVITE_EXPIRED' using errcode = 'P0001';
  end if;
  if inv.status <> 'pending' then raise exception 'INVITE_NOT_PENDING' using errcode = 'P0001'; end if;
  if p_accept then
    update public.duel_invites set status = 'accepted', responded_at = now() where id = inv.id;
    return 'accepted';
  end if;
  update public.duel_invites set status = 'declined', responded_at = now() where id = inv.id;
  return 'declined';
end $$;

create or replace function public.duel_invite_cancel(p_invite_id uuid)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := public.friends_require_uid();
  inv public.duel_invites;
begin
  select * into inv from public.duel_invites where id = p_invite_id;
  if not found or inv.challenger_id <> uid then raise exception 'INVITE_NOT_FOUND' using errcode = 'P0001'; end if;
  perform public.friends_lock_pair(inv.challenger_id, inv.challenged_id);
  select * into inv from public.duel_invites where id = p_invite_id for update;
  if inv.status not in ('pending','accepted') then raise exception 'INVITE_NOT_PENDING' using errcode = 'P0001'; end if;
  update public.duel_invites set status = 'cancelled', responded_at = now() where id = inv.id;
  return 'cancelled';
end $$;

-- Convites vivos do jogador (enviados e recebidos) com nomes públicos. Também varre expirados.
create or replace function public.duel_invites_active()
returns table (id uuid, direction text, status text, public_id text, display_name text, avatar text, expires_at timestamptz, created_at timestamptz)
language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := public.friends_require_uid();
begin
  perform public.duel_invites_sweep();
  return query
    select i.id, case when i.challenger_id = uid then 'outgoing' else 'incoming' end, i.status, p.public_id, p.display_name, p.avatar,
           case when i.status = 'accepted' then i.responded_at + interval '120 seconds' else i.expires_at end, i.created_at
      from public.duel_invites i
      join public.player_public_profiles p on p.user_id = case when i.challenger_id = uid then i.challenged_id else i.challenger_id end
     where i.status in ('pending','accepted') and (i.challenger_id = uid or i.challenged_id = uid)
     order by i.created_at desc;
end $$;

-- -----------------------------------------------------------------------------
-- Servidor PvP (service_role): valida participantes e consome o convite uma única vez.
-- -----------------------------------------------------------------------------
create or replace function public.duel_invite_for_join(p_invite_id uuid, p_user_id uuid)
returns table (status text, role text, opponent_name text, own_name text)
language plpgsql security definer set search_path = public, pg_temp as $$
declare inv public.duel_invites;
begin
  perform public.duel_invites_sweep();
  select * into inv from public.duel_invites where id = p_invite_id;
  if not found or p_user_id not in (inv.challenger_id, inv.challenged_id) then
    return query select 'not_found'::text, null::text, null::text, null::text; return;
  end if;
  return query
    select inv.status, case when p_user_id = inv.challenger_id then 'challenger' else 'challenged' end,
           (select display_name from public.player_public_profiles where user_id = case when p_user_id = inv.challenger_id then inv.challenged_id else inv.challenger_id end),
           (select display_name from public.player_public_profiles where user_id = p_user_id);
end $$;

-- Marca o convite como iniciado (atômico): só um servidor/sala consegue consumi-lo.
create or replace function public.duel_invite_start(p_invite_id uuid)
returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  update public.duel_invites set status = 'started', started_at = now()
   where id = p_invite_id and status = 'accepted' and responded_at > now() - interval '120 seconds';
  get diagnostics n = row_count;
  return n = 1;
end $$;

-- -----------------------------------------------------------------------------
-- Permissões das funções.
-- -----------------------------------------------------------------------------
revoke all on function public.friends_gen_public_id(), public.friends_clean_name(text), public.friends_lock_pair(uuid, uuid), public.friends_require_uid(),
  public.friends_are_friends(uuid, uuid), public.duel_invites_sweep(),
  public.friends_ensure_profile(text, text, integer[]), public.friends_search(text), public.friends_send_request(text),
  public.friends_respond_request(uuid, boolean), public.friends_cancel_request(uuid), public.friends_remove(text), public.friends_list(),
  public.friends_requests(), public.friends_public_profile(text), public.duel_invite_send(text), public.duel_invite_respond(uuid, boolean),
  public.duel_invite_cancel(uuid), public.duel_invites_active(), public.duel_invite_for_join(uuid, uuid), public.duel_invite_start(uuid)
  from public, anon, authenticated;

grant execute on function public.friends_ensure_profile(text, text, integer[]), public.friends_search(text), public.friends_send_request(text),
  public.friends_respond_request(uuid, boolean), public.friends_cancel_request(uuid), public.friends_remove(text), public.friends_list(),
  public.friends_requests(), public.friends_public_profile(text), public.duel_invite_send(text), public.duel_invite_respond(uuid, boolean),
  public.duel_invite_cancel(uuid), public.duel_invites_active() to authenticated;
grant execute on function public.duel_invite_for_join(uuid, uuid), public.duel_invite_start(uuid) to service_role;
