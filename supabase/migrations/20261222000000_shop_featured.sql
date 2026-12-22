-- Card Shop: destaque especial (cartas "premium") definido por administradores.
-- Aplicar depois de 20261221000000_deck_shop.sql. Não altera preços, posse nem regras de venda.

alter table public.shop_catalog add column if not exists featured boolean not null default false;

-- Estado da loja: o catálogo passa a informar quais itens estão em destaque.
create or replace function public.shop_state()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); result jsonb;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  perform public.shop_ensure_wallet(uid);
  select jsonb_build_object(
    'stars', w.stars,
    'is_admin', public.shop_is_admin(),
    'catalog', coalesce((select jsonb_agg(jsonb_build_object('card_id', c.card_id, 'price', c.price, 'featured', c.featured) order by c.card_id)
                           from public.shop_catalog c where c.published), '[]'::jsonb),
    'sellable', coalesce((
        select jsonb_object_agg(l.card_id::text, least(l.drop_copies - l.sold_copies, public.shop_owned_copies(uid, l.card_id)))
          from public.shop_card_ledger l join public.shop_cards_ref r on r.card_id = l.card_id
         where l.user_id = uid and r.kind = 'monster' and l.drop_copies > l.sold_copies
           and public.shop_owned_copies(uid, l.card_id) > 0), '{}'::jsonb)
  ) into result from public.shop_wallets w where w.user_id = uid;
  return result;
end $$;

create or replace function public.shop_admin_list()
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.shop_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('card_id', c.card_id, 'price', c.price, 'published', c.published, 'featured', c.featured, 'updated_at', c.updated_at) order by c.card_id)
                     from public.shop_catalog c), '[]'::jsonb);
end $$;

-- Liga/desliga o destaque de uma carta que já está no catálogo.
create or replace function public.shop_admin_set_featured(p_card_id integer, p_featured boolean)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.shop_catalog;
begin
  if auth.uid() is null or not public.shop_is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.shop_catalog set featured = coalesce(p_featured, false), updated_by = auth.uid(), updated_at = now()
   where card_id = p_card_id returning * into item;
  if not found then raise exception 'not_in_catalog'; end if;
  return jsonb_build_object('card_id', item.card_id, 'featured', item.featured);
end $$;

revoke all on function public.shop_admin_set_featured(integer, boolean) from public, anon, authenticated;
grant execute on function public.shop_admin_set_featured(integer, boolean) to authenticated;
