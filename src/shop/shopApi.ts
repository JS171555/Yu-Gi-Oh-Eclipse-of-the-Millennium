import { supabase } from '../lib/supabase';

export interface ShopStateDto {
  stars: number;
  isAdmin: boolean;
  catalog: { cardId: number; price: number; featured: boolean; addedAt?: number }[];
  /** Cópias vendáveis por carta (drops de monstros ainda possuídos). */
  sellable: Record<number, number>;
}
export interface BuyResult { status: 'ok' | 'duplicate'; stars: number; cardId: number; owned: number; price: number }
export interface SellResult { status: 'ok' | 'duplicate'; stars: number; cardId: number; owned: number; received: number }
export interface AdminItem { cardId: number; price: number; published: boolean; featured: boolean; updatedAt: string }

function client() {
  if (!supabase) throw new Error('Supabase não configurado');
  return supabase;
}
async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await client().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/** Data de entrada na loja em ms; ausente (servidor sem a migração) ou inválida vira 0. */
function parseAddedAt(value: unknown): number {
  const time = typeof value === 'string' ? Date.parse(value) : Number.NaN;
  return Number.isFinite(time) ? time : 0;
}

export async function fetchShopState(): Promise<ShopStateDto> {
  const raw = await rpc<{ stars: number; is_admin: boolean; catalog: { card_id: number; price: number; featured?: boolean; added_at?: string }[]; sellable: Record<string, number> }>('shop_state');
  return {
    stars: Number(raw.stars),
    isAdmin: raw.is_admin === true,
    catalog: (raw.catalog ?? []).map((item) => ({ cardId: Number(item.card_id), price: Number(item.price), featured: item.featured === true, addedAt: parseAddedAt(item.added_at) })),
    sellable: Object.fromEntries(Object.entries(raw.sellable ?? {}).map(([id, copies]) => [Number(id), Number(copies)])),
  };
}
export async function buyCard(requestId: string, cardId: number): Promise<BuyResult> {
  const r = await rpc<{ status: 'ok' | 'duplicate'; stars: number; card_id: number; owned: number; price: number }>('shop_buy', { p_request_id: requestId, p_card_id: cardId });
  return { status: r.status, stars: Number(r.stars), cardId: Number(r.card_id), owned: Number(r.owned), price: Number(r.price) };
}
export async function sellCard(requestId: string, cardId: number): Promise<SellResult> {
  const r = await rpc<{ status: 'ok' | 'duplicate'; stars: number; card_id: number; owned: number; received: number }>('shop_sell', { p_request_id: requestId, p_card_id: cardId });
  return { status: r.status, stars: Number(r.stars), cardId: Number(r.card_id), owned: Number(r.owned), received: Number(r.received) };
}
export async function recordDrop(requestId: string, cardId: number): Promise<void> {
  await rpc('shop_record_drop', { p_request_id: requestId, p_card_id: cardId });
}

type RawAdminItem = { card_id: number; price: number; published: boolean; featured?: boolean; updated_at: string };
const toAdminItem = (r: RawAdminItem): AdminItem => ({ cardId: Number(r.card_id), price: Number(r.price), published: r.published === true, featured: r.featured === true, updatedAt: r.updated_at });
export async function adminList(): Promise<AdminItem[]> {
  return (await rpc<RawAdminItem[]>('shop_admin_list')).map(toAdminItem);
}
export async function adminSetItem(cardId: number, price: number, published: boolean): Promise<AdminItem> {
  return toAdminItem(await rpc<RawAdminItem>('shop_admin_set_item', { p_card_id: cardId, p_price: price, p_published: published }));
}
export async function adminRemoveItem(cardId: number): Promise<void> {
  await rpc('shop_admin_remove_item', { p_card_id: cardId });
}
export async function adminSetFeatured(cardId: number, featured: boolean): Promise<void> {
  await rpc('shop_admin_set_featured', { p_card_id: cardId, p_featured: featured });
}
