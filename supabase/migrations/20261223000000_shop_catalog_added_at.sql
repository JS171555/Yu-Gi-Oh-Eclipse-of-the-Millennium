-- Card Shop: data em que cada carta entrou na loja, para mostrar as adições recentes no topo.
-- Aplicar depois de 20261222000000_shop_featured.sql. Não altera preços, posse nem regras de compra/venda.

alter table public.shop_catalog add column if not exists added_at timestamptz not null default now();
-- Itens que já existiam mantêm a data da última alteração (nada é marcado como "recém-adicionado" à força).
update public.shop_catalog set added_at = updated_at where added_at > updated_at;

-- A data é do servidor: nasce na inserção e é renovada só quando a carta passa de não publicada para publicada.
-- Mudar preço ou destaque não a altera, e o frontend não consegue escrevê-la.
create or replace function public.shop_catalog_touch_added_at()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.added_at := now();
  elsif new.published and not old.published then
    new.added_at := now();
  else
    new.added_at := old.added_at;
  end if;
  return new;
end $$;

drop trigger if exists shop_catalog_added_at on public.shop_catalog;
create trigger shop_catalog_added_at before insert or update on public.shop_catalog
  for each row execute function public.shop_catalog_touch_added_at();

-- Estado da loja: o catálogo informa também a data de adição de cada item.
create or replace function public.shop_state()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); result jsonb;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  perform public.shop_ensure_wallet(uid);
  select jsonb_build_object(
    'stars', w.stars,
    'is_admin', public.shop_is_admin(),
    'catalog', coalesce((select jsonb_agg(jsonb_build_object('card_id', c.card_id, 'price', c.price, 'featured', c.featured, 'added_at', c.added_at) order by c.card_id)
                           from public.shop_catalog c where c.published), '[]'::jsonb),
    'sellable', coalesce((
        select jsonb_object_agg(l.card_id::text, least(l.drop_copies - l.sold_copies, public.shop_owned_copies(uid, l.card_id)))
          from public.shop_card_ledger l join public.shop_cards_ref r on r.card_id = l.card_id
         where l.user_id = uid and r.kind = 'monster' and l.drop_copies > l.sold_copies
           and public.shop_owned_copies(uid, l.card_id) > 0), '{}'::jsonb)
  ) into result from public.shop_wallets w where w.user_id = uid;
  return result;
end $$;
