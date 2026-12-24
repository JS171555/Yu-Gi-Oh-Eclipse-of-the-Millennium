import { create } from 'zustand';
import { SANTA_CLAWS_ID } from '../data/expansionCards';
import { useAuthStore } from '../store/authStore';
import { useCollectionStore } from '../store/collectionStore';
import { claimChristmasGift, fetchChristmasGiftState } from './christmasGiftApi';

/**
 * Presente de Natal (Santa Claws). A fonte da verdade é o servidor: este store só guarda o que ele respondeu
 * para a conta atual, nunca em localStorage. `available` só é verdadeiro para conta Google ainda sem resgate.
 */
export type ChristmasGiftStatus = 'unknown' | 'loading' | 'available' | 'claimed' | 'ineligible' | 'error';

interface ChristmasGiftStore {
  status: ChristmasGiftStatus;
  userId: string | null;
  /** Consulta o servidor para a conta informada (descarta respostas de uma conta anterior). */
  refresh: (userId: string | null) => Promise<void>;
  /** Pede o resgate ao servidor. true = o servidor confirmou (ou já havia concedido); false = falhou. */
  claim: () => Promise<boolean>;
  reset: () => void;
}

let refreshSeq = 0;
let inflightClaim: Promise<boolean> | null = null;

/** A carta só entra na coleção local depois da confirmação do servidor, e no máximo uma vez. */
function addCardLocally(): void {
  const store = useCollectionStore.getState();
  if ((store.owned[SANTA_CLAWS_ID] ?? 0) < 1) store.applyShopChange({ cardId: SANTA_CLAWS_ID, delta: 1 });
}

export const useChristmasGiftStore = create<ChristmasGiftStore>((set, get) => ({
  status: 'unknown',
  userId: null,

  refresh: async (userId) => {
    const seq = ++refreshSeq;
    if (!userId) { set({ status: 'unknown', userId: null }); return; }
    set({ userId, status: get().userId === userId && get().status !== 'unknown' ? get().status : 'loading' });
    try {
      const state = await fetchChristmasGiftState();
      if (seq !== refreshSeq) return;
      set({ status: !state.eligible ? 'ineligible' : state.claimed ? 'claimed' : 'available' });
      // Já resgatada (outro aparelho, retry após falha de rede): garante a carta na coleção local.
      if (state.eligible && state.claimed) addCardLocally();
    } catch {
      if (seq !== refreshSeq) return;
      // Falha de rede: não mostra o baú (não dá para confirmar elegibilidade) e tenta de novo na próxima atualização.
      set({ status: 'error' });
    }
  },

  claim: () => {
    if (inflightClaim) return inflightClaim;
    if (get().status !== 'available') return Promise.resolve(false);
    const owner = get().userId;
    inflightClaim = (async () => {
      try {
        await claimChristmasGift();
        if (get().userId !== owner) return false;
        addCardLocally();
        set({ status: 'claimed' });
        // O servidor já gravou a cópia no save; a sincronização só alinha o restante do estado local.
        void useAuthStore.getState().syncNow().catch(() => undefined);
        return true;
      } catch {
        return false;
      } finally {
        inflightClaim = null;
      }
    })();
    return inflightClaim;
  },

  reset: () => { refreshSeq += 1; inflightClaim = null; set({ status: 'unknown', userId: null }); },
}));
