import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { db as gameDb } from '../data';
import { createShopDb, type ShopDb } from './support/shopDb';

/** O Supabase real já tem auth.identities; o preludio de teste só tem auth.users. */
const IDENTITIES_STUB = `create table auth.identities (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, provider text not null);`;

interface State { eligible: boolean; claimed: boolean; card_id: number; gift_id: string }
interface Claim { status: 'ok' | 'already_claimed'; card_id: number }

let sdb: ShopDb;
async function userWith(provider: 'google' | 'email', collection: Record<string, unknown> | null = {}): Promise<string> {
  const uid = await sdb.addUser(collection);
  await sdb.db.query('insert into auth.identities (user_id, provider) values ($1, $2)', [uid, provider]);
  return uid;
}
const owned = async (uid: string) => (await sdb.db.query<{ c: Record<string, number> }>(`select collection -> 'owned' as c from public.player_saves where user_id = $1`, [uid])).rows[0]?.c ?? {};

beforeEach(async () => {
  sdb = await createShopDb();
  await sdb.db.exec(IDENTITIES_STUB);
  await sdb.db.exec(readFileSync('supabase/migrations/20261228000000_christmas_gift.sql', 'utf8'));
});

describe('Presente de Natal — Santa Claws (servidor)', () => {
  it('conta Google que nunca resgatou: elegível e não resgatada', async () => {
    const uid = await userWith('google');
    expect(await sdb.call<State>(uid, 'christmas_gift_state')).toMatchObject({ eligible: true, claimed: false, card_id: 723 });
  });

  it('e-mail/senha não é elegível: não vê o presente e o resgate é recusado', async () => {
    const uid = await userWith('email');
    expect((await sdb.call<State>(uid, 'christmas_gift_state')).eligible).toBe(false);
    await expect(sdb.call(uid, 'christmas_gift_claim')).rejects.toThrow(/not_eligible/);
    expect(await owned(uid)).not.toHaveProperty('723');
    expect((await sdb.db.query('select 1 from public.christmas_gift_claims')).rows).toHaveLength(0);
  });

  it('sem sessão (convidado) não há estado nem resgate', async () => {
    await expect(sdb.call('', 'christmas_gift_state')).rejects.toThrow(/not authenticated/);
    await expect(sdb.call('', 'christmas_gift_claim')).rejects.toThrow(/not authenticated/);
  });

  it('resgata uma única vez: coleção, livro-razão e claim mudam juntos', async () => {
    const starter = gameDb.starterDeck.cards[0];
    const uid = await userWith('google', { owned: { [starter]: 1 } });
    expect(await sdb.call<Claim>(uid, 'christmas_gift_claim')).toEqual({ status: 'ok', card_id: 723 });
    expect(await owned(uid)).toMatchObject({ [starter]: 1, '723': 1 });
    const ledger = await sdb.db.query<{ legacy_copies: number; drop_copies: number }>('select legacy_copies, drop_copies from public.shop_card_ledger where user_id = $1 and card_id = 723', [uid]);
    expect(ledger.rows).toEqual([{ legacy_copies: 1, drop_copies: 0 }]);
    expect(await sdb.call<State>(uid, 'christmas_gift_state')).toMatchObject({ eligible: true, claimed: true });
  });

  it('é idempotente: repetir, reconectar ou clicar várias vezes nunca dá a 2ª cópia', async () => {
    const uid = await userWith('google');
    await sdb.call(uid, 'christmas_gift_claim');
    for (let i = 0; i < 3; i++) expect(await sdb.call<Claim>(uid, 'christmas_gift_claim')).toEqual({ status: 'already_claimed', card_id: 723 });
    expect(await owned(uid)).toMatchObject({ '723': 1 });
    expect((await sdb.db.query<{ legacy_copies: number }>('select legacy_copies from public.shop_card_ledger where user_id = $1 and card_id = 723', [uid])).rows[0].legacy_copies).toBe(1);
    expect((await sdb.db.query('select 1 from public.christmas_gift_claims where user_id = $1', [uid])).rows).toHaveLength(1);
  });

  it('requisições simultâneas da mesma conta resultam em exatamente uma cópia', async () => {
    const uid = await userWith('google');
    const results = await Promise.all(Array.from({ length: 6 }, () => sdb.call<Claim>(uid, 'christmas_gift_claim')));
    expect(results.filter((r) => r.status === 'ok')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'already_claimed')).toHaveLength(5);
    expect(await owned(uid)).toMatchObject({ '723': 1 });
  });

  it('o claim sobrevive a nova sessão e cada conta só enxerga o próprio estado', async () => {
    const a = await userWith('google');
    const b = await userWith('google');
    await sdb.call(a, 'christmas_gift_claim');
    expect((await sdb.call<State>(a, 'christmas_gift_state')).claimed).toBe(true);
    expect((await sdb.call<State>(b, 'christmas_gift_state')).claimed).toBe(false);
    expect(await sdb.asUser(b, 'select * from public.christmas_gift_claims')).toHaveLength(0);
  });

  it('o cliente não consegue se dar a carta nem forjar o claim', async () => {
    const uid = await userWith('google', { owned: {} });
    // gravar 723 direto no save é reduzido pelo gatilho ao que o livro-razão autoriza (0)
    await sdb.asUser(uid, `update public.player_saves set collection = '{"owned":{"723":5}}'::jsonb where user_id = $1`, [uid]);
    expect(await owned(uid)).not.toHaveProperty('723');
    await expect(sdb.asUser(uid, `insert into public.christmas_gift_claims (user_id, gift_id, card_id) values ($1, 'x', 723)`, [uid])).rejects.toThrow();
    await expect(sdb.asUser(uid, 'delete from public.christmas_gift_claims')).rejects.toThrow();
    await expect(sdb.asUser(uid, 'select public.christmas_gift_is_google($1)', [uid])).rejects.toThrow();
  });

  it('depois do claim o gatilho aceita a carta no save e ela não é vendável nem entra na loja', async () => {
    const uid = await userWith('google', { owned: {} });
    await sdb.call(uid, 'christmas_gift_claim');
    await sdb.asUser(uid, `update public.player_saves set collection = '{"owned":{"723":9}}'::jsonb where user_id = $1`, [uid]);
    expect(await owned(uid)).toMatchObject({ '723': 1 });
    const state = await sdb.call<{ sellable: Record<string, number>; catalog: { card_id: number }[] }>(uid, 'shop_state');
    expect(state.sellable['723']).toBeUndefined();
    expect(state.catalog.map((c) => c.card_id)).not.toContain(723);
  });

  it('quem ainda não tem save recebe o claim e a carta é aceita no primeiro save', async () => {
    const uid = await userWith('google', null);
    expect((await sdb.call<Claim>(uid, 'christmas_gift_claim')).status).toBe('ok');
    await sdb.asUser(uid, `insert into public.player_saves (user_id, collection) values ($1, '{"owned":{"723":1}}')`, [uid]);
    expect(await owned(uid)).toMatchObject({ '723': 1 });
  });
});
