import { beforeAll, describe, expect, it } from 'vitest';
import { db as cards } from '../data';
import { dropTableCardIds } from '../engine/drops';
import { createShopDb, type ShopDb } from './support/shopDb';

let s: ShopDb;
beforeAll(async () => { s = await createShopDb(); }, 60_000);

const uuid = () => crypto.randomUUID();
const allDropIds = [...new Set(cards.duelists.flatMap((d) => { try { return dropTableCardIds(d.id); } catch { return []; } }))];
const dropMonster = (level?: number) => allDropIds.map((id) => cards.getCard(id)).find((c) => c.kind === 'monster' && (level === undefined || c.level === level))!;
const dropNonMonster = (kind: string) => allDropIds.map((id) => cards.getCard(id)).find((c) => c.kind === kind);
const starterId = cards.starterDeck.cards[0];
const starterOwned = () => { const o: Record<string, number> = {}; for (const id of cards.starterDeck.cards) o[id] = (o[id] ?? 0) + 1; return o; };
const freshSave = () => ({ owned: starterOwned(), drops: [], deck: [...cards.starterDeck.cards], draftDeck: [...cards.starterDeck.cards] });

async function player(collection: Record<string, unknown> = freshSave()) { return s.addUser(collection); }
async function admin() { const a = await player(); await s.makeAdmin(a); return a; }
async function publish(a: string, cardId: number, price: number) { return s.call(a, 'shop_admin_set_item', [cardId, price, true]); }
const state = (u: string) => s.call<{ stars: number; is_admin: boolean; catalog: { card_id: number; price: number }[]; sellable: Record<string, number> }>(u, 'shop_state');
const save = async (u: string) => (await s.db.query<{ collection: any }>('select collection from public.player_saves where user_id = $1', [u])).rows[0].collection;
const grantStars = (u: string, n: number) => s.db.query('insert into public.shop_wallets (user_id, stars) values ($1,$2) on conflict (user_id) do update set stars = $2', [u, n]);
const fail = async (p: Promise<unknown>) => { try { await p; } catch (e) { return (e as Error).message; } return null; };
async function dropAndWait(u: string, cardId: number) {
  await s.db.query('update public.shop_wallets set last_drop_at = null where user_id = $1', [u]);
  return s.call(u, 'shop_record_drop', [uuid(), cardId]);
}
/** Simula o cliente: registra o drop e sincroniza coleção (owned+1, drops+1). */
async function receiveDrop(u: string, cardId: number) {
  await s.call(u, 'shop_state');
  await dropAndWait(u, cardId);
  const c = await save(u);
  c.owned[cardId] = (c.owned[cardId] ?? 0) + 1; c.drops.push(cardId);
  await s.asUser(u, 'update public.player_saves set collection = $2 where user_id = $1', [u, JSON.stringify(c)]);
}

describe('loja: catálogo e leitura', () => {
  it('1. jogador vê apenas cartas publicadas', async () => {
    const a = await admin(); const u = await player();
    const magic = dropNonMonster('magic') ?? cards.cards.find((c) => c.kind === 'magic')!;
    await publish(a, 30, 5);
    await s.call(a, 'shop_admin_set_item', [magic.id, 9, false]);
    const st = await state(u);
    expect(st.catalog).toEqual(expect.arrayContaining([expect.objectContaining({ card_id: 30, price: 5 })]));
    expect(st.catalog.find((c) => c.card_id === magic.id)).toBeUndefined();
    expect(await s.asUser(u, 'select card_id from public.shop_catalog')).toEqual(expect.not.arrayContaining([{ card_id: magic.id }]));
  });
});

describe('loja: compra', () => {
  it('2/4/5. compra com Stars suficientes: debita o preço correto e adiciona exatamente 1 cópia', async () => {
    const a = await admin(); const u = await player();
    await publish(a, 31, 7); await grantStars(u, 20);
    const before = (await save(u)).owned['31'] ?? 0;
    const r = await s.call<any>(u, 'shop_buy', [uuid(), 31]);
    expect(r).toMatchObject({ status: 'ok', stars: 13, owned: before + 1, price: 7 });
    expect((await save(u)).owned['31']).toBe(before + 1);
    expect((await state(u)).stars).toBe(13);
  });
  it('3. compra falha sem Stars suficientes e nada muda', async () => {
    const a = await admin(); const u = await player();
    await publish(a, 32, 50); await grantStars(u, 49);
    expect(await fail(s.call(u, 'shop_buy', [uuid(), 32]))).toContain('insufficient_stars');
    expect((await state(u)).stars).toBe(49);
    expect((await save(u)).owned['32']).toBeUndefined();
  });
  it('só compra cartas publicadas (não publicada ou inexistente no catálogo é recusada)', async () => {
    const a = await admin(); const u = await player(); await grantStars(u, 999);
    await s.call(a, 'shop_admin_set_item', [33, 1, false]);
    expect(await fail(s.call(u, 'shop_buy', [uuid(), 33]))).toContain('not_for_sale');
    expect(await fail(s.call(u, 'shop_buy', [uuid(), 34]))).toContain('not_for_sale');
  });
  it('16. compra duplicada (mesmo request_id, inclusive em paralelo) é processada uma única vez', async () => {
    const a = await admin(); const u = await player();
    await publish(a, 35, 10); await grantStars(u, 100);
    const id = uuid();
    const results = await Promise.all([1, 2, 3].map(() => s.call<any>(u, 'shop_buy', [id, 35])));
    expect(results.filter((r) => r.status === 'ok')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'duplicate')).toHaveLength(2);
    expect((await state(u)).stars).toBe(90);
    expect((await save(u)).owned['35']).toBe(1);
    expect(await fail(s.call(u, 'shop_buy', [id, 36]))).toContain('request_id_reuse');
  });
  it('compras concorrentes com ids diferentes nunca deixam o saldo negativo', async () => {
    const a = await admin(); const u = await player();
    await publish(a, 37, 10); await grantStars(u, 25);
    const res = await Promise.all([1, 2, 3, 4].map(() => fail(s.call(u, 'shop_buy', [uuid(), 37]))));
    expect(res.filter((e) => e === null)).toHaveLength(2);
    expect((await state(u)).stars).toBe(5);
  });
});

describe('loja: venda', () => {
  it('6/7. vende um monstro normal obtido por drop e recebe Stars iguais ao nível', async () => {
    const u = await player(); const card = dropMonster(4) ?? dropMonster()!;
    await receiveDrop(u, card.id);
    expect((await state(u)).sellable[String(card.id)]).toBe(1);
    const before = (await save(u)).owned[card.id];
    const r = await s.call<any>(u, 'shop_sell', [uuid(), card.id]);
    expect(r).toMatchObject({ status: 'ok', received: card.level, stars: card.level, owned: before - 1 });
    const c = await save(u);
    expect(c.owned[card.id] ?? 0).toBe(before - 1);
    expect(c.drops.filter((id: number) => id === card.id)).toHaveLength(0);
    expect((await state(u)).sellable[String(card.id)]).toBeUndefined();
  });
  it('venda remove exatamente uma cópia e uma ocorrência de drop', async () => {
    const u = await player(); const card = dropMonster()!;
    await receiveDrop(u, card.id); await receiveDrop(u, card.id);
    await s.call(u, 'shop_sell', [uuid(), card.id]);
    const c = await save(u);
    expect(c.drops.filter((id: number) => id === card.id)).toHaveLength(1);
    expect((await state(u)).sellable[String(card.id)]).toBe(1);
  });
  it('8. cartas do deck inicial não podem ser vendidas', async () => {
    const u = await player(); await s.call(u, 'shop_state');
    expect(await fail(s.call(u, 'shop_sell', [uuid(), starterId]))).toMatch(/no_eligible_copy|not_sellable/);
    expect((await save(u)).owned[starterId]).toBeGreaterThan(0);
  });
  it('9. cartas compradas na loja não podem ser vendidas', async () => {
    const a = await admin(); const u = await player(); const m = cards.cards.find((c) => c.kind === 'monster' && !allDropIds.includes(c.id))!;
    await publish(a, m.id, 3); await grantStars(u, 10);
    await s.call(u, 'shop_buy', [uuid(), m.id]);
    expect(await fail(s.call(u, 'shop_sell', [uuid(), m.id]))).toContain('no_eligible_copy');
    expect((await state(u)).sellable[String(m.id)]).toBeUndefined();
  });
  it('9b. comprar uma carta que também dropa não a torna vendável', async () => {
    const a = await admin(); const u = await player(); const card = dropMonster()!;
    await publish(a, card.id, 2); await grantStars(u, 10);
    await s.call(u, 'shop_buy', [uuid(), card.id]);
    expect(await fail(s.call(u, 'shop_sell', [uuid(), card.id]))).toContain('no_eligible_copy');
    await receiveDrop(u, card.id);
    expect((await state(u)).sellable[String(card.id)]).toBe(1);
  });
  it('10. magia, equip, armadilha e ritual (inclusive vindos de drop) não podem ser vendidos', async () => {
    const u = await player();
    for (const kind of ['magic', 'equip', 'trap', 'ritual']) {
      const card = dropNonMonster(kind);
      if (!card) continue;
      await receiveDrop(u, card.id);
      expect(await fail(s.call(u, 'shop_sell', [uuid(), card.id]))).toContain('not_sellable');
    }
    expect(Object.keys((await state(u)).sellable)).toHaveLength(0);
  });
  it('não vende carta que não possui', async () => {
    const u = await player(); const card = dropMonster()!;
    await s.call(u, 'shop_state');
    expect(await fail(s.call(u, 'shop_sell', [uuid(), card.id]))).toContain('no_eligible_copy');
  });
  it('11. carta necessária ao deck ativo não pode ser vendida; liberada ao retirá-la do deck', async () => {
    const u = await player(); const card = dropMonster()!;
    await receiveDrop(u, card.id);
    const c = await save(u); c.deck = [...c.deck.slice(0, 39), card.id]; c.draftDeck = [...c.deck];
    await s.asUser(u, 'update public.player_saves set collection = $2 where user_id = $1', [u, JSON.stringify(c)]);
    expect(await fail(s.call(u, 'shop_sell', [uuid(), card.id]))).toContain('card_in_deck');
    expect((await save(u)).owned[card.id]).toBe(1);
    c.deck = c.deck.filter((id: number) => id !== card.id).concat(starterId); c.draftDeck = [...c.deck];
    await s.asUser(u, 'update public.player_saves set collection = $2 where user_id = $1', [u, JSON.stringify(c)]);
    expect((await s.call<any>(u, 'shop_sell', [uuid(), card.id])).status).toBe('ok');
  });
  it('16b. venda duplicada (mesmo request_id) credita uma vez só', async () => {
    const u = await player(); const card = dropMonster()!;
    await receiveDrop(u, card.id); await receiveDrop(u, card.id);
    const id = uuid();
    const res = await Promise.all([1, 2, 3].map(() => s.call<any>(u, 'shop_sell', [id, card.id])));
    expect(res.filter((r) => r.status === 'ok')).toHaveLength(1);
    expect((await state(u)).stars).toBe(card.level);
    expect((await save(u)).owned[card.id]).toBe(1);
  });
});

describe('loja: segurança e isolamento', () => {
  it('12. jogador não consegue alterar o próprio saldo, preços, ledger nem criar administradores', async () => {
    const u = await player(); await s.call(u, 'shop_state');
    for (const sql of [
      'update public.shop_wallets set stars = 99999',
      `insert into public.shop_wallets (user_id, stars) values (gen_random_uuid(), 5)`,
      'delete from public.shop_wallets',
      'insert into public.shop_catalog (card_id, price, published) values (1, 1, true)',
      'update public.shop_catalog set price = 1',
      'insert into public.shop_card_ledger (user_id, card_id, drop_copies) values (auth.uid(), 30, 5)',
      'insert into public.shop_transactions (user_id, request_id, kind, card_id, stars_delta, balance_after) values (auth.uid(), gen_random_uuid(), \'sell\', 30, 9, 9)',
      'insert into public.shop_admins (user_id) values (auth.uid())',
    ]) expect(await fail(s.asUser(u, sql)), sql).toMatch(/permission denied|row-level security/);
    expect((await state(u)).stars).toBe(0);
    expect(await fail(s.asUser(u, 'select * from public.shop_admins'))).toMatch(/permission denied/);
  });
  it('12b. cliente não pode se dar cartas pelo player_saves (gatilho limita ao autorizado)', async () => {
    const u = await player(); await s.call(u, 'shop_state');
    const c = await save(u); c.owned['1'] = 3; c.owned[String(starterId)] = 50; c.drops.push(1, 1, 1);
    await s.asUser(u, 'update public.player_saves set collection = $2 where user_id = $1', [u, JSON.stringify(c)]);
    const after = await save(u);
    expect(after.owned['1']).toBeUndefined();
    expect(after.owned[String(starterId)]).toBe(starterOwned()[starterId]);
    // inserir uma linha nova com coleção forjada também é limitado
    const v = await s.addUser(null);
    await s.asUser(v, 'insert into public.player_saves (user_id, collection) values ($1, $2)', [v, JSON.stringify({ owned: { 1: 9, 2: 9 } })]);
    expect((await save(v)).owned).toEqual({});
  });
  it('drops só valem se registrados no servidor, apenas das tabelas oficiais, com limite de ritmo', async () => {
    const u = await player(); await s.call(u, 'shop_state');
    const notDrop = cards.cards.find((c) => !allDropIds.includes(c.id))!;
    expect(await fail(s.call(u, 'shop_record_drop', [uuid(), notDrop.id]))).toContain('invalid_drop');
    const card = dropMonster()!;
    await s.call(u, 'shop_record_drop', [uuid(), card.id]);
    expect(await fail(s.call(u, 'shop_record_drop', [uuid(), card.id]))).toContain('rate_limited');
    const id = uuid(); await s.db.query('update public.shop_wallets set last_drop_at = null where user_id = $1', [u]);
    await s.call(u, 'shop_record_drop', [id, card.id]);
    expect((await s.call<any>(u, 'shop_record_drop', [id, card.id])).status).toBe('duplicate');
  });
  it('13. jogador comum não acessa nenhuma função de administração', async () => {
    const u = await player();
    expect((await state(u)).is_admin).toBe(false);
    expect(await fail(s.call(u, 'shop_admin_list'))).toContain('forbidden');
    expect(await fail(s.call(u, 'shop_admin_set_item', [40, 5, true]))).toContain('forbidden');
    expect(await fail(s.call(u, 'shop_admin_remove_item', [40]))).toContain('forbidden');
  });
  it('anônimo não executa nenhuma RPC da loja', async () => {
    await s.db.exec('set role anon');
    const r = await fail(s.db.query('select public.shop_state()'));
    await s.db.exec('reset role');
    expect(r).toMatch(/permission denied/);
  });
  it('15. contas diferentes têm carteiras e inventários totalmente independentes', async () => {
    const a = await admin(); const u1 = await player(); const u2 = await player();
    await publish(a, 41, 4); await grantStars(u1, 10); await grantStars(u2, 6);
    await s.call(u1, 'shop_buy', [uuid(), 41]);
    expect((await state(u1)).stars).toBe(6); expect((await state(u2)).stars).toBe(6);
    expect((await save(u1)).owned['41']).toBe(1); expect((await save(u2)).owned['41']).toBeUndefined();
    expect(await s.asUser(u2, 'select * from public.shop_wallets')).toHaveLength(1);
    expect(await s.asUser(u2, 'select * from public.shop_transactions')).toHaveLength(0);
    expect(await s.asUser(u2, 'select * from public.shop_card_ledger')).toHaveLength(0);
    const c = await receiveDrop(u1, dropMonster()!.id).then(() => state(u2));
    expect(Object.keys(c.sellable)).toHaveLength(0);
  });
});

describe('administração da loja', () => {
  it('14. admin publica, edita preço, despublica e remove itens (e isso reflete para os jogadores)', async () => {
    const a = await admin(); const u = await player();
    expect((await state(a)).is_admin).toBe(true);
    await publish(a, 50, 12);
    expect((await state(u)).catalog.find((c) => c.card_id === 50)?.price).toBe(12);
    await s.call(a, 'shop_admin_set_item', [50, 20, true]);
    expect((await state(u)).catalog.find((c) => c.card_id === 50)?.price).toBe(20);
    await s.call(a, 'shop_admin_set_item', [50, 20, false]);
    expect((await state(u)).catalog.find((c) => c.card_id === 50)).toBeUndefined();
    const list = await s.call<any[]>(a, 'shop_admin_list');
    expect(list.find((i) => i.card_id === 50)).toMatchObject({ published: false, price: 20 });
    expect(await s.call(a, 'shop_admin_remove_item', [50])).toMatchObject({ removed: true });
    expect((await s.call<any[]>(a, 'shop_admin_list')).find((i) => i.card_id === 50)).toBeUndefined();
  });
  it('admin pode publicar qualquer categoria e publicar não concede a carta a ninguém', async () => {
    const a = await admin(); const u = await player();
    for (const kind of ['monster', 'magic', 'equip', 'trap', 'ritual']) {
      const c = cards.cards.find((x) => x.kind === kind)!;
      await publish(a, c.id, 3);
    }
    expect(Object.keys((await save(u)).owned)).toEqual(Object.keys(starterOwned()));
  });
  it('valida preço e carta no servidor', async () => {
    const a = await admin();
    for (const price of [0, -5, 1000001]) expect(await fail(s.call(a, 'shop_admin_set_item', [60, price, true]))).toContain('invalid_price');
    expect(await fail(s.call(a, 'shop_admin_set_item', [999999, 5, true]))).toContain('unknown_card');
  });
});

describe('migração e dados de referência', () => {
  it('a referência embutida bate com src/data (cartas, deck inicial, drops)', async () => {
    const ref = await s.db.query<{ card_id: number; kind: string; level: number }>('select card_id, kind, level from public.shop_cards_ref order by card_id');
    expect(ref.rows).toHaveLength(cards.cards.length);
    for (const row of ref.rows) { const c = cards.getCard(row.card_id); expect([row.kind, row.level]).toEqual([c.kind, c.level]); }
    const st = await s.db.query<{ card_id: number; copies: number }>('select * from public.shop_starter_cards');
    expect(Object.fromEntries(st.rows.map((r) => [r.card_id, r.copies]))).toEqual(starterOwned() && Object.fromEntries(Object.entries(starterOwned()).map(([k, v]) => [Number(k), v])));
    const dr = await s.db.query<{ card_id: number }>('select card_id from public.shop_drop_cards order by card_id');
    expect(dr.rows.map((r) => r.card_id)).toEqual([...allDropIds].sort((x, y) => x - y));
  });
  it('é aditiva e idempotente, e faz backfill preservando a coleção existente', async () => {
    const m = await createShopDb({ applyMigration: false });
    const dropCard = dropMonster()!;
    const owned = { ...starterOwned(), [dropCard.id]: 2, 5: 3 };
    const u = await m.addUser({ owned, drops: [dropCard.id, dropCard.id], deck: [], draftDeck: [] });
    await m.applyMigration();
    const row = (await m.db.query<any>('select * from public.shop_card_ledger where user_id = $1 and card_id = $2', [u, dropCard.id])).rows[0];
    expect(row).toMatchObject({ drop_copies: 2, legacy_copies: 0 });
    // a coleção existente continua intacta depois do gatilho
    const after = (await m.db.query<any>('select collection from public.player_saves where user_id = $1', [u])).rows[0].collection;
    await m.db.query('update public.player_saves set updated_at = now(), collection = collection where user_id = $1', [u]);
    expect((await m.db.query<any>('select collection from public.player_saves where user_id = $1', [u])).rows[0].collection.owned).toEqual(after.owned);
    await expect(m.applyMigration()).resolves.not.toThrow();
  }, 60_000);

  it('catálogo informa added_at: nasce na publicação, não muda com preço e renova ao republicar', async () => {
    const a = await admin(); const u = await player();
    await publish(a, 31, 7);
    const at = async (id: number) => (await s.db.query<any>('select added_at from public.shop_catalog where card_id = $1', [id])).rows[0].added_at as Date;
    const first = await at(31);
    const item = (await state(u) as any).catalog.find((c: any) => c.card_id === 31);
    expect(new Date(item.added_at).getTime()).toBe(first.getTime());
    await s.db.query("update public.shop_catalog set added_at = now() - interval '2 days' where card_id = 31");
    const old = await at(31);
    await s.call(a, 'shop_admin_set_item', [31, 9, true]); // só preço
    expect((await at(31)).getTime()).toBe(old.getTime());
    await s.call(a, 'shop_admin_set_item', [31, 9, false]); // despublica
    expect((await at(31)).getTime()).toBe(old.getTime());
    await s.call(a, 'shop_admin_set_item', [31, 9, true]); // republica
    expect((await at(31)).getTime()).toBeGreaterThan(old.getTime());
  }, 60_000);
});
