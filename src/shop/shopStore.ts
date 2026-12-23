import { create } from 'zustand';
import { db } from '../data';
import { useAuthStore } from '../store/authStore';
import { useCollectionStore } from '../store/collectionStore';
import { adminList, adminRemoveItem, adminSetFeatured, adminSetItem, buyCard, fetchShopState, sellCard, type AdminItem } from './shopApi';
import { flushPendingDrops, onDropSync } from './dropSync';
import { canAfford, describeShopError, isDefinitiveShopError, parsePrice, saleValue, sellBlockedByDeck } from './shopLogic';

/**
 * Estado da loja no cliente. Saldo, catálogo e vendáveis vêm SEMPRE do servidor
 * (RPC shop_state); aqui nada é guardado no navegador.
 */

export type ShopStatus = 'idle' | 'loading' | 'ready' | 'error';
export interface ShopNotice { kind: 'success' | 'error'; text: string }

interface ShopStore {
  status: ShopStatus;
  stars: number;
  isAdmin: boolean;
  catalog: { cardId: number; price: number; featured: boolean; addedAt?: number }[];
  sellable: Record<number, number>;
  adminItems: AdminItem[];
  /** Identificador da operação em andamento (impede cliques duplos). */
  busy: string | null;
  notice: ShopNotice | null;
  refresh: () => Promise<void>;
  buy: (cardId: number) => Promise<boolean>;
  sell: (cardId: number) => Promise<boolean>;
  loadAdmin: () => Promise<void>;
  adminSave: (cardId: number, priceText: string, published: boolean) => Promise<boolean>;
  adminRemove: (cardId: number) => Promise<boolean>;
  adminFeature: (cardId: number, featured: boolean) => Promise<boolean>;
  dismissNotice: () => void;
  reset: () => void;
}

const INITIAL = { status: 'idle' as ShopStatus, stars: 0, isAdmin: false, catalog: [], sellable: {}, adminItems: [], busy: null, notice: null };

/** Mesmo id para reenvios após falha de rede: o servidor garante que processa uma vez só. */
const requestIds = new Map<string, string>();
function requestIdFor(key: string): string {
  let id = requestIds.get(key);
  if (!id) { id = crypto.randomUUID(); requestIds.set(key, id); }
  return id;
}

let generation = 0;
let inflight: Promise<void> | null = null;
let rerun = false;

export const useShopStore = create<ShopStore>((set, get) => {
  /** Sincroniza a conta antes de operar para o servidor enxergar o deck atual e os drops novos. */
  async function prepare(): Promise<void> {
    await useAuthStore.getState().syncNow();
  }
  async function run(key: string, work: () => Promise<boolean>): Promise<boolean> {
    if (get().busy) return false;
    set({ busy: key, notice: null });
    try { return await work(); } finally { set({ busy: null }); }
  }
  const fail = (key: string, error: unknown): false => {
    if (isDefinitiveShopError(error)) requestIds.delete(key);
    set({ notice: { kind: 'error', text: describeShopError(error) } });
    return false;
  };

  return {
    ...INITIAL,

    refresh: () => {
      // Pedidos simultâneos viram um só; se chegar outro durante o voo, roda mais uma vez ao final.
      if (inflight) { rerun = true; return inflight; }
      const mine = generation;
      const user = useAuthStore.getState().user;
      if (!user) { set({ ...INITIAL }); return Promise.resolve(); }
      set((state) => ({ status: state.status === 'ready' ? 'ready' : 'loading' }));
      inflight = (async () => {
        try {
          // Drops recém-ganhos precisam estar no livro-razão do servidor antes de consultar os vendáveis.
          await flushPendingDrops(user.id).catch(() => undefined);
          const data = await fetchShopState();
          if (mine !== generation) return;
          set({ status: 'ready', stars: data.stars, isAdmin: data.isAdmin, catalog: data.catalog, sellable: data.sellable });
        } catch (error) {
          if (mine !== generation) return;
          set((state) => state.status === 'ready' ? {} : { status: 'error', notice: { kind: 'error', text: describeShopError(error) } });
        }
      })().finally(() => {
        inflight = null;
        if (rerun) { rerun = false; if (mine === generation) void get().refresh(); }
      });
      return inflight;
    },

    buy: (cardId) => run(`buy:${cardId}`, async () => {
      const key = `buy:${cardId}`;
      const entry = get().catalog.find((item) => item.cardId === cardId);
      if (!entry) return fail(key, new Error('not_for_sale'));
      if (!canAfford(get().stars, entry.price)) return fail(key, new Error('insufficient_stars'));
      try {
        await prepare();
        const result = await buyCard(requestIdFor(key), cardId);
        requestIds.delete(key);
        if (result.status === 'ok') useCollectionStore.getState().applyShopChange({ cardId, delta: 1 });
        else useCollectionStore.setState((state) => ({ owned: { ...state.owned, [cardId]: Math.max(state.owned[cardId] ?? 0, result.owned) } }));
        set({ stars: result.stars, notice: { kind: 'success', text: `${db.getCard(cardId).name} adicionada à sua coleção por ${result.price} Stars.` } });
        await get().refresh();
        return true;
      } catch (error) { return fail(key, error); }
    }),

    sell: (cardId) => run(`sell:${cardId}`, async () => {
      const key = `sell:${cardId}`;
      const card = db.getCard(cardId);
      const { owned, deck, draftDeck } = useCollectionStore.getState();
      if ((get().sellable[cardId] ?? 0) <= 0) return fail(key, new Error('no_eligible_copy'));
      if (sellBlockedByDeck(cardId, owned[cardId] ?? 0, deck, draftDeck)) return fail(key, new Error('card_in_deck'));
      try {
        await prepare();
        const result = await sellCard(requestIdFor(key), cardId);
        requestIds.delete(key);
        if (result.status === 'ok') useCollectionStore.getState().applyShopChange({ cardId, delta: -1 });
        set({ stars: result.stars, notice: { kind: 'success', text: `${card.name} vendida por ${result.received || saleValue(card)} Stars.` } });
        await get().refresh();
        return true;
      } catch (error) { return fail(key, error); }
    }),

    loadAdmin: async () => {
      if (!get().isAdmin) return;
      try { set({ adminItems: await adminList() }); }
      catch (error) { set({ notice: { kind: 'error', text: describeShopError(error) } }); }
    },

    adminSave: (cardId, priceText, published) => run(`admin:${cardId}`, async () => {
      const price = parsePrice(priceText);
      if (price === null) return fail('admin', new Error('invalid_price'));
      try {
        await adminSetItem(cardId, price, published);
        set({ adminItems: await adminList(), notice: { kind: 'success', text: published ? `${db.getCard(cardId).name} publicada por ${price} Stars.` : `${db.getCard(cardId).name} salva sem publicar.` } });
        await get().refresh();
        return true;
      } catch (error) { return fail('admin', error); }
    }),

    adminFeature: (cardId, featured) => run(`admin:${cardId}`, async () => {
      try {
        await adminSetFeatured(cardId, featured);
        set({ adminItems: await adminList(), notice: { kind: 'success', text: featured ? `${db.getCard(cardId).name} agora está em destaque.` : `Destaque removido de ${db.getCard(cardId).name}.` } });
        await get().refresh();
        return true;
      } catch (error) { return fail('admin', error); }
    }),

    adminRemove: (cardId) => run(`admin:${cardId}`, async () => {
      try {
        await adminRemoveItem(cardId);
        set({ adminItems: await adminList(), notice: { kind: 'success', text: `${db.getCard(cardId).name} removida da loja.` } });
        await get().refresh();
        return true;
      } catch (error) { return fail('admin', error); }
    }),

    dismissNotice: () => set({ notice: null }),
    reset: () => { generation += 1; inflight = null; rerun = false; requestIds.clear(); set({ ...INITIAL }); },
  };
});

// Troca de conta (ou logout) nunca mistura saldo/inventário de outra pessoa.
useAuthStore.subscribe((state, previous) => {
  if (state.user?.id !== previous.user?.id || state.dataRevision !== previous.dataRevision) useShopStore.getState().reset();
});

// Drop novo (ou enviado ao servidor) atualiza a aba "Vender" na hora, sem recarregar o jogo.
onDropSync(() => {
  const { status, busy } = useShopStore.getState();
  if (status === 'idle' || !useAuthStore.getState().user) return;   // ainda não aberta: o próximo acesso já busca
  if (busy) return;                                                   // compra/venda em curso já termina com refresh
  void useShopStore.getState().refresh();
});
