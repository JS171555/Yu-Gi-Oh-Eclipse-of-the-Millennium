import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { readFileSync } from 'node:fs';

const api = vi.hoisted(() => ({
  fetchShopState: vi.fn(), buyCard: vi.fn(), sellCard: vi.fn(), recordDrop: vi.fn(),
  adminList: vi.fn(), adminSetItem: vi.fn(), adminRemoveItem: vi.fn(),
}));
vi.mock('../shop/shopApi', () => api);
vi.mock('../lib/supabase', () => ({ supabase: null, isSupabaseConfigured: true }));

import { db } from '../data';
import { useAuthStore } from '../store/authStore';
import { defaultCollection, useCollectionStore } from '../store/collectionStore';
import { useNewCardsStore } from '../store/newCardsStore';
import { useShopStore } from '../shop/shopStore';
import { canAfford, describeShopError, filterCards, isSaleEligibleKind, parsePrice, saleValue, sellBlockedByDeck, sortSellEntries, sortStoreEntries } from '../shop/shopLogic';
import { enqueueDrop, flushPendingDrops, pendingDropCount, setDropSyncUser } from '../shop/dropSync';
import { DeckShopScreen } from '../components/shop/DeckShopScreen';

const store = new Map<string, string>();
vi.stubGlobal('window', {
  localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  setTimeout: () => 1, clearTimeout: () => undefined,
});

const monster = db.cards.find((c) => c.kind === 'monster' && c.level === 4 && !db.starterDeck.cards.includes(c.id))!;
const magic = db.cards.find((c) => c.kind === 'magic')!;
const user = (id: string) => ({ id }) as never;

beforeEach(() => {
  store.clear(); Object.values(api).forEach((m) => m.mockReset());
  useCollectionStore.getState().replaceCollection(defaultCollection());
  useAuthStore.setState({ user: user('u1'), dataRevision: useAuthStore.getState().dataRevision + 1, syncNow: async () => true } as never);
  useShopStore.getState().reset();
});

describe('regras puras da loja', () => {
  it('valor de venda é o NÍVEL da carta, não as Estrelas Guardiãs', () => {
    for (const level of [1, 2, 4, 7]) expect(saleValue({ level })).toBe(level);
    const card = db.cards.find((c) => c.kind === 'monster' && c.stars)!;
    expect(saleValue(card)).toBe(card.level);
  });
  it('só monstros são elegíveis; magia/equip/armadilha/ritual não', () => {
    expect(isSaleEligibleKind({ kind: 'monster' })).toBe(true);
    for (const kind of ['magic', 'equip', 'trap', 'ritual'] as const) expect(isSaleEligibleKind({ kind })).toBe(false);
  });
  it('filtra por categoria e busca', () => {
    expect(filterCards(db.cards, 'magic', '').every((c) => c.kind === 'magic')).toBe(true);
    expect(filterCards(db.cards, 'all', 'blue-eyes white').map((c) => c.id)).toContain(1);
    expect(filterCards(db.cards, 'all', '').length).toBe(db.cards.length);
  });
  it('preço e saldo são validados', () => {
    expect(parsePrice('25')).toBe(25); expect(parsePrice(' 7 ')).toBe(7);
    for (const bad of ['', '0', '-3', '1.5', 'abc', '1000001', '99999999']) expect(parsePrice(bad)).toBeNull();
    expect(canAfford(10, 10)).toBe(true); expect(canAfford(9, 10)).toBe(false); expect(canAfford(5, 0)).toBe(false);
  });
  it('venda é bloqueada se deixaria o deck/rascunho sem cópias', () => {
    expect(sellBlockedByDeck(9, 1, [9], [9])).toBe(true);
    expect(sellBlockedByDeck(9, 2, [9], [9])).toBe(false);
    expect(sellBlockedByDeck(9, 1, [], [])).toBe(false);
  });
  it('traduz códigos do servidor em mensagens claras', () => {
    expect(describeShopError(new Error('insufficient_stars'))).toMatch(/insuficientes/);
    expect(describeShopError(new Error('card_in_deck'))).toMatch(/deck/);
    expect(describeShopError(new Error('boom'))).toMatch(/Não foi possível/);
  });
});

describe('coleção local (17: funcionalidade existente preservada)', () => {
  it('compra e venda confirmadas pelo servidor atualizam a coleção sem tocar no deck', () => {
    const c = useCollectionStore.getState();
    const deckBefore = [...c.deck];
    c.applyShopChange({ cardId: monster.id, delta: 1 });
    expect(useCollectionStore.getState().owned[monster.id]).toBe(1);
    expect(useCollectionStore.getState().deck).toEqual(deckBefore);
    useCollectionStore.setState({ drops: [monster.id, 5, monster.id] });
    useCollectionStore.getState().applyShopChange({ cardId: monster.id, delta: -1 });
    const after = useCollectionStore.getState();
    expect(after.owned[monster.id]).toBeUndefined();
    expect(after.drops).toEqual([5, monster.id]);
  });
  it('vender uma carta marcada como NOVA tira o selo, mesmo sobrando cópias', () => {
    const c = useCollectionStore.getState();
    c.applyShopChange({ cardId: monster.id, delta: 1 });
    c.applyShopChange({ cardId: monster.id, delta: 1 });
    expect(useNewCardsStore.getState().fresh).toContain(monster.id);
    c.applyShopChange({ cardId: monster.id, delta: -1 });
    expect(useCollectionStore.getState().owned[monster.id]).toBe(1);
    expect(useNewCardsStore.getState().fresh).not.toContain(monster.id);
  });
  it('limpar a coleção (ao recarregar a sessão) não apaga o selo NOVA; só retainOwned remove cartas que não são mais da conta', () => {
    useNewCardsStore.setState({ fresh: [monster.id] });
    useCollectionStore.getState().replaceCollection({ owned: {}, drops: [], deck: [], draftDeck: [] } as never);
    expect(useNewCardsStore.getState().fresh).toContain(monster.id);
    useNewCardsStore.getState().retainOwned({});
    expect(useNewCardsStore.getState().fresh).not.toContain(monster.id);
  });
  it('cartas compradas ficam disponíveis para o deck (propriedade validada pelo editor)', () => {
    useCollectionStore.getState().applyShopChange({ cardId: monster.id, delta: 1 });
    const draft = [...useCollectionStore.getState().draftDeck.slice(0, 39), monster.id];
    expect(useCollectionStore.getState().saveDraftChanges(draft)).toEqual([]);
    expect(useCollectionStore.getState().draftDeck).toContain(monster.id);
  });
  it('addDrop continua funcionando e avisa o registro de drops', () => {
    setDropSyncUser('u1');
    const duelist = db.duelists[0].id;
    const id = [...new Set([...db.getDropPools(duelist).BCD.map(([i]) => i)])][0];
    const res = useCollectionStore.getState().addDrop(id, duelist);
    expect(res.copies).toBeGreaterThan(0);
    expect(pendingDropCount('u1')).toBe(1);
  });
});

describe('store da loja', () => {
  const ready = (over: object = {}) => useShopStore.setState({ status: 'ready', stars: 10, catalog: [{ cardId: monster.id, price: 6 }], sellable: {}, ...over } as never);
  const serverState = (over: object = {}) => ({ stars: 4, isAdmin: false, catalog: [{ cardId: monster.id, price: 6 }], sellable: {}, ...over });

  it('compra: usa o resultado do servidor (saldo + 1 cópia) e mostra confirmação', async () => {
    ready();
    api.buyCard.mockResolvedValue({ status: 'ok', stars: 4, cardId: monster.id, owned: 1, price: 6 });
    api.fetchShopState.mockResolvedValue(serverState());
    expect(await useShopStore.getState().buy(monster.id)).toBe(true);
    expect(useShopStore.getState().stars).toBe(4);
    expect(useCollectionStore.getState().owned[monster.id]).toBe(1);
    expect(useShopStore.getState().notice).toMatchObject({ kind: 'success' });
    expect(api.buyCard).toHaveBeenCalledTimes(1);
    expect(api.buyCard.mock.calls[0][1]).toBe(monster.id);   // o cliente envia só o id da carta, nunca preço/saldo
    expect(api.buyCard.mock.calls[0]).toHaveLength(2);
  });
  it('Stars insuficientes: nem chama o servidor e mostra erro', async () => {
    ready({ stars: 5 });
    expect(await useShopStore.getState().buy(monster.id)).toBe(false);
    expect(api.buyCard).not.toHaveBeenCalled();
    expect(useShopStore.getState().notice).toMatchObject({ kind: 'error', text: expect.stringMatching(/insuficientes/) });
    expect(useCollectionStore.getState().owned[monster.id]).toBeUndefined();
  });
  it('erro do servidor não altera coleção nem saldo', async () => {
    ready();
    api.buyCard.mockRejectedValue(new Error('not_for_sale'));
    expect(await useShopStore.getState().buy(monster.id)).toBe(false);
    expect(useShopStore.getState().stars).toBe(10);
    expect(useCollectionStore.getState().owned[monster.id]).toBeUndefined();
    expect(useShopStore.getState().notice?.text).toMatch(/não está mais à venda/);
  });
  it('clique duplo não envia duas compras e falha de rede reutiliza o mesmo request_id', async () => {
    ready();
    let release: (v: unknown) => void = () => undefined;
    api.buyCard.mockReturnValueOnce(new Promise((r) => { release = r; }));
    const first = useShopStore.getState().buy(monster.id);
    expect(await useShopStore.getState().buy(monster.id)).toBe(false);
    release({ status: 'ok', stars: 4, cardId: monster.id, owned: 1, price: 6 });
    api.fetchShopState.mockResolvedValue(serverState());
    await first;
    expect(api.buyCard).toHaveBeenCalledTimes(1);

    ready(); useCollectionStore.getState().replaceCollection(defaultCollection());
    api.buyCard.mockReset();
    api.buyCard.mockRejectedValueOnce(new Error('Failed to fetch'));
    await useShopStore.getState().buy(monster.id);
    api.buyCard.mockResolvedValueOnce({ status: 'duplicate', stars: 4, cardId: monster.id, owned: 1, price: 6 });
    api.fetchShopState.mockResolvedValue(serverState());
    await useShopStore.getState().buy(monster.id);
    expect(api.buyCard.mock.calls[0][0]).toBe(api.buyCard.mock.calls[1][0]);
    expect(useCollectionStore.getState().owned[monster.id]).toBe(1);   // 'duplicate' não soma de novo
  });
  it('venda: remove 1 cópia, credita Stars do servidor; carta no deck é bloqueada antes de chamar o servidor', async () => {
    useCollectionStore.setState({ owned: { ...useCollectionStore.getState().owned, [monster.id]: 2 }, drops: [monster.id, monster.id] });
    ready({ sellable: { [monster.id]: 2 } });
    api.sellCard.mockResolvedValue({ status: 'ok', stars: 14, cardId: monster.id, owned: 1, received: 4 });
    api.fetchShopState.mockResolvedValue(serverState({ stars: 14, sellable: { [monster.id]: 1 } }));
    expect(await useShopStore.getState().sell(monster.id)).toBe(true);
    expect(useCollectionStore.getState().owned[monster.id]).toBe(1);
    expect(useShopStore.getState().stars).toBe(14);

    const deck = [...useCollectionStore.getState().deck.slice(0, 39), monster.id];
    useCollectionStore.setState({ deck, draftDeck: deck });
    api.sellCard.mockClear();
    expect(await useShopStore.getState().sell(monster.id)).toBe(false);
    expect(api.sellCard).not.toHaveBeenCalled();
    expect(useShopStore.getState().notice?.text).toMatch(/deck/);
  });
  it('carta não vendável (sem cópias elegíveis) nunca chega ao servidor', async () => {
    ready({ sellable: {} });
    expect(await useShopStore.getState().sell(magic.id)).toBe(false);
    expect(api.sellCard).not.toHaveBeenCalled();
  });
  it('15. trocar de conta zera saldo, catálogo e vendáveis (nada de mistura)', () => {
    ready({ sellable: { [monster.id]: 1 }, isAdmin: true });
    useAuthStore.setState({ user: user('u2') } as never);
    const s = useShopStore.getState();
    expect(s).toMatchObject({ status: 'idle', stars: 0, isAdmin: false, catalog: [], sellable: {} });
  });
  it('admin: valida o preço no cliente e delega salvar/remover ao servidor', async () => {
    useShopStore.setState({ status: 'ready', isAdmin: true } as never);
    api.adminList.mockResolvedValue([]); api.adminSetItem.mockResolvedValue({}); api.adminRemoveItem.mockResolvedValue(undefined);
    api.fetchShopState.mockResolvedValue(serverState({ isAdmin: true }));
    expect(await useShopStore.getState().adminSave(monster.id, '0', true)).toBe(false);
    expect(api.adminSetItem).not.toHaveBeenCalled();
    expect(await useShopStore.getState().adminSave(monster.id, '12', true)).toBe(true);
    expect(api.adminSetItem).toHaveBeenCalledWith(monster.id, 12, true);
    expect(await useShopStore.getState().adminRemove(monster.id)).toBe(true);
    expect(api.adminRemoveItem).toHaveBeenCalledWith(monster.id);
  });
  it('admin negado pelo servidor mostra erro e não altera nada', async () => {
    useShopStore.setState({ status: 'ready', isAdmin: true } as never);
    api.adminSetItem.mockRejectedValue(new Error('forbidden'));
    expect(await useShopStore.getState().adminSave(monster.id, '5', true)).toBe(false);
    expect(useShopStore.getState().notice?.text).toMatch(/permissão/);
  });
});

describe('fila de drops', () => {
  it('envia na ordem; ritmo limitado mantém na fila; rejeição definitiva descarta', async () => {
    setDropSyncUser('u1', () => undefined);
    enqueueDrop(5); enqueueDrop(6); enqueueDrop(7);
    api.recordDrop.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('rate_limited'));
    await flushPendingDrops('u1');
    expect(pendingDropCount('u1')).toBe(2);
    api.recordDrop.mockReset().mockRejectedValueOnce(new Error('invalid_drop')).mockResolvedValueOnce(undefined);
    await flushPendingDrops('u1');
    expect(pendingDropCount('u1')).toBe(0);
  });
  it('convidados não registram drops', () => {
    setDropSyncUser(null);
    enqueueDrop(5);
    expect(pendingDropCount('u1')).toBe(0);
  });
});

describe('interface', () => {
  // renderToStaticMarkup lê o snapshot INICIAL do zustand; por isso o estado de teste também vai nele.
  const seed = (auth: object, shop: object = {}) => {
    Object.assign(useAuthStore.getInitialState(), auth); useAuthStore.setState(auth as never);
    Object.assign(useShopStore.getInitialState(), shop); useShopStore.setState(shop as never);
  };
  const render = () => renderToStaticMarkup(createElement(DeckShopScreen, { onBack: () => undefined }));
  it('sem conta: mostra o aviso de login e nenhuma compra', () => {
    seed({ user: null });
    const html = render();
    expect(html).toContain('shop-locked'); expect(html).not.toContain('data-testid="shop-grid"');
  });
  it('1. mostra cartas publicadas com nome, categoria, nível, preço e saldo; abas Comprar/Vender', () => {
    seed({ user: user('u1') }, { status: 'ready', stars: 12, isAdmin: false, catalog: [{ cardId: monster.id, price: 6 }, { cardId: magic.id, price: 3 }] });
    const html = render();
    expect(html).toContain(monster.name); expect(html).toContain(magic.name);
    expect(html).toContain(`Nível ${monster.level}`); expect(html).toContain('Comprar'); expect(html).toContain('Vender');
    expect(html).toContain('12'); expect(html).toContain('/assets/ranked/star.webp');
    for (const label of ['Todas', 'Monstros', 'Magias', 'Equip', 'Armadilhas', 'Rituais']) expect(html).toContain(label);
  });
  it('13. a aba/painel de administração só aparece para administradores', () => {
    seed({ user: user('u1') }, { status: 'ready', isAdmin: false });
    expect(render()).not.toContain('Administração');
    seed({ user: user('u1') }, { status: 'ready', isAdmin: true });
    expect(render()).toContain('Administração');
  });
  it('estado vazio da loja e da venda', () => {
    seed({ user: user('u1') }, { status: 'ready', isAdmin: false, catalog: [], sellable: {} });
    expect(render()).toContain('Nenhuma carta está à venda');
  });
  it('o menu abre a loja (sem COMING SOON) e o App roteia para ela', () => {
    const title = readFileSync('src/components/TitleScreen.tsx', 'utf8');
    expect(title).toContain("navigate(onOpenCardShop, 'card-shop')");
    expect(title).not.toMatch(/card-shop[^\n]*COMING SOON/);
    expect(readFileSync('src/App.tsx', 'utf8')).toContain("<DeckShopScreen onBack={goBack} />");
  });
  it('o frontend nunca usa service-role nem decide saldo/posse por localStorage', () => {
    const files = ['shopStore.ts', 'shopApi.ts', 'dropSync.ts'].map((f) => readFileSync(`src/shop/${f}`, 'utf8')).join('\n');
    expect(files).not.toMatch(/service_role|SERVICE_ROLE/);
    expect(readFileSync('src/shop/shopStore.ts', 'utf8')).not.toMatch(/localStorage/);
  });

  it('Loja: destaques primeiro, depois as adições mais recentes; empates mantêm a ordem do catálogo', () => {
    const entries = [
      { id: 1, featured: false, addedAt: 100 },
      { id: 2, featured: false, addedAt: 300 },
      { id: 3, featured: true, addedAt: 50 },
      { id: 4, featured: false, addedAt: 300 },
      { id: 5, featured: false },
    ];
    expect(sortStoreEntries(entries).map((e) => e.id)).toEqual([3, 2, 4, 1, 5]);
    expect(entries.map((e) => e.id)).toEqual([1, 2, 3, 4, 5]);
  });
  it('Vender: cartas vendáveis no topo, bloqueadas pelo deck no fim, ordem preservada', () => {
    const blocked = new Set([2, 4]);
    expect(sortSellEntries([1, 2, 3, 4, 5], (id) => blocked.has(id))).toEqual([1, 3, 5, 2, 4]);
  });
});
