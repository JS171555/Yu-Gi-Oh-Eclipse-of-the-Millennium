-- =============================================================================
-- PRESENTE DE NATAL — Santa Claws (carta #723), uma cópia por conta Google.
-- Migração ADITIVA: não altera tabelas/funções existentes (apenas insere a carta 723 na tabela
-- de referência e cria a tabela de claims + 2 RPCs).
--
-- Segurança:
--  * Elegibilidade = a conta tem identidade Google em auth.identities (dado do Supabase Auth,
--    nunca informado pelo cliente). Convidados não têm sessão; e-mail/senha não têm identidade Google.
--  * O claim é uma função SECURITY DEFINER que usa auth.uid(). A chave primária (user_id, gift_id)
--    impede duplicidade mesmo com requisições simultâneas; repetir devolve 'already_claimed'.
--  * Claim + livro-razão (shop_card_ledger) + coleção (player_saves) mudam na MESMA transação.
--    A cópia entra como "legacy" (não vendável na loja) e o gatilho shop_guard_collection a reconhece.
--  * A tabela de claims só tem SELECT das próprias linhas; ninguém escreve direto.
-- =============================================================================

insert into public.shop_cards_ref (card_id, kind, card_type, level, name)
values (723, 'monster', 'Fiend', 6, 'Santa Claws')
on conflict (card_id) do update set kind = excluded.kind, card_type = excluded.card_type, level = excluded.level, name = excluded.name;

create table if not exists public.christmas_gift_claims (
  user_id    uuid    not null references auth.users(id) on delete cascade,
  gift_id    text    not null check (char_length(gift_id) between 1 and 60),
  card_id    integer not null references public.shop_cards_ref(card_id),
  claimed_at timestamptz not null default now(),
  primary key (user_id, gift_id)
);
alter table public.christmas_gift_claims enable row level security;
drop policy if exists christmas_gift_claims_select on public.christmas_gift_claims;
create policy christmas_gift_claims_select on public.christmas_gift_claims for select to authenticated using (user_id = auth.uid());
revoke all on public.christmas_gift_claims from anon, authenticated;
grant select on public.christmas_gift_claims to authenticated;

-- Conta autenticada pelo Google (identidade vinculada pelo Supabase Auth). Uso interno.
create or replace function public.christmas_gift_is_google(p_user uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from auth.identities where user_id = p_user and provider = 'google');
$$;

-- Estado do presente para o usuário autenticado.
create or replace function public.christmas_gift_state()
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  return jsonb_build_object(
    'gift_id', 'santa-claws-2026',
    'card_id', 723,
    'eligible', public.christmas_gift_is_google(uid),
    'claimed', exists (select 1 from public.christmas_gift_claims where user_id = uid and gift_id = 'santa-claws-2026')
  );
end $$;

-- Resgate idempotente: no máximo uma cópia por conta, para sempre.
create or replace function public.christmas_gift_claim()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); inserted integer; allowed integer;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if not public.christmas_gift_is_google(uid) then raise exception 'not_eligible' using errcode = '42501'; end if;

  insert into public.christmas_gift_claims (user_id, gift_id, card_id) values (uid, 'santa-claws-2026', 723)
    on conflict (user_id, gift_id) do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then
    return jsonb_build_object('status', 'already_claimed', 'card_id', 723);
  end if;

  insert into public.shop_card_ledger (user_id, card_id, legacy_copies) values (uid, 723, 1)
    on conflict (user_id, card_id) do update set legacy_copies = public.shop_card_ledger.legacy_copies + 1;

  -- Se o save já existe, a cópia entra na coleção agora (o gatilho confere com o livro-razão).
  allowed := greatest(public.shop_entitlement(uid, 723), 1);
  update public.player_saves
     set collection = jsonb_set(
           coalesce(collection, '{}'::jsonb), '{owned}',
           (case when jsonb_typeof(collection -> 'owned') = 'object' then collection -> 'owned' else '{}'::jsonb end)
             || jsonb_build_object('723', allowed))
   where user_id = uid;

  return jsonb_build_object('status', 'ok', 'card_id', 723);
end $$;

revoke all on function public.christmas_gift_is_google(uuid), public.christmas_gift_state(), public.christmas_gift_claim() from public, anon, authenticated;
grant execute on function public.christmas_gift_state(), public.christmas_gift_claim() to authenticated;
