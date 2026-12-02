import { create } from 'zustand';
import type { PlayerId } from '../types/player';
import type { SpellEntryVisual } from './spellFx';

/** Estado puramente visual (seleção, foco, animações). Nenhuma regra de jogo vive aqui. */

export type Focus =
  | { kind: 'hand'; index: number }
  | { kind: 'own'; slot: number }
  | { kind: 'foe'; slot: number }
  | { kind: 'spell'; owner: PlayerId; slot: number };

export type PosChoice = 'attack' | 'defense' | 'facedown' | 'attack-facedown';

export interface Ghost {
  id: number;
  player: PlayerId;
  slot: number;
  cardId: number;
}

export interface Floater {
  id: number;
  player: PlayerId;
  text: string;
  kind: 'damage' | 'heal';
}

export interface UiStore {
  selection: number[];
  fieldTarget: number | null;
  focus: Focus | null;
  attackerSlot: number | null;
  posChoice: PosChoice;
  starIndex: 0 | 1;
  panelOpen: boolean;
  toast: { id: number; text: string } | null;
  banner: { id: number; text: string } | null;
  log: string[];
  /** Classes de animação por chave `${jogador}:${slot}` (ou `lp:${jogador}`). */
  fx: Record<string, string>;
  ghosts: Ghost[];
  floaters: Floater[];
  /** Quantas cartas novas o jogador acabou de comprar (animação de compra). */
  freshDraw: { id: number; count: number };
  /** Carta temporária que está chegando ou acabou de aterrissar em um espaço de magia. */
  spellEntry: SpellEntryVisual | null;

  setFocus: (f: Focus | null) => void;
  toggleHand: (index: number) => void;
  toggleFieldTarget: (slot: number) => void;
  clearSelection: () => void;
  setAttacker: (slot: number | null) => void;
  setPosChoice: (p: PosChoice) => void;
  setStarIndex: (i: 0 | 1) => void;
  closePanel: () => void;
  dismissPanel: () => void;
  showToast: (text: string) => void;
  showBanner: (text: string) => void;
  pushLog: (messages: string[]) => void;
  addFx: (entries: Record<string, string>, ms?: number) => void;
  addGhost: (g: Omit<Ghost, 'id'>) => void;
  addFloater: (f: Omit<Floater, 'id'>) => void;
  setFreshDraw: (count: number) => void;
  setSpellEntry: (entry: SpellEntryVisual) => void;
  clearSpellEntry: () => void;
  resetAll: () => void;
}

let seq = 1;
const next = () => seq++;

const EMPTY = {
  selection: [] as number[],
  fieldTarget: null as number | null,
  focus: null as Focus | null,
  attackerSlot: null as number | null,
  posChoice: 'attack' as PosChoice,
  starIndex: 0 as 0 | 1,
  panelOpen: false,
};

export const useUiStore = create<UiStore>((set, get) => ({
  ...EMPTY,
  toast: null,
  banner: null,
  log: [],
  fx: {},
  ghosts: [],
  floaters: [],
  freshDraw: { id: 0, count: 0 },
  spellEntry: null,

  setFocus: (focus) => set({ focus, panelOpen: focus !== null }),

  toggleHand: (index) => {
    const { selection } = get();
    const nextSel = selection.includes(index) ? selection.filter((i) => i !== index) : [...selection, index];
    set({
      selection: nextSel,
      focus: { kind: 'hand', index },
      panelOpen: true,
      attackerSlot: null,
      posChoice: 'attack',
      starIndex: 0,
    });
  },

  toggleFieldTarget: (slot) => {
    const { fieldTarget } = get();
    set({ fieldTarget: fieldTarget === slot ? null : slot, focus: { kind: 'own', slot }, panelOpen: true, posChoice: 'attack', starIndex: 0 });
  },

  clearSelection: () => set({ selection: [], fieldTarget: null, posChoice: 'attack', starIndex: 0 }),

  setAttacker: (slot) => set({ attackerSlot: slot }),
  setPosChoice: (posChoice) => set({ posChoice }),
  setStarIndex: (starIndex) => set({ starIndex }),
  closePanel: () => set({ panelOpen: false, focus: null, attackerSlot: null }),
  dismissPanel: () => set({ panelOpen: false, focus: null }),

  showToast: (text) => {
    const id = next();
    set({ toast: { id, text } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 2600);
  },

  showBanner: (text) => {
    const id = next();
    set({ banner: { id, text } });
    setTimeout(() => {
      if (get().banner?.id === id) set({ banner: null });
    }, 1700);
  },

  pushLog: (messages) => set((s) => ({ log: [...s.log, ...messages].slice(-40) })),

  addFx: (entries, ms = 1000) => {
    set((s) => ({ fx: { ...s.fx, ...entries } }));
    setTimeout(() => {
      set((s) => {
        const fx = { ...s.fx };
        for (const [k, v] of Object.entries(entries)) if (fx[k] === v) delete fx[k];
        return { fx };
      });
    }, ms);
  },

  addGhost: (g) => {
    const id = next();
    set((s) => ({ ghosts: [...s.ghosts, { ...g, id }] }));
    setTimeout(() => set((s) => ({ ghosts: s.ghosts.filter((x) => x.id !== id) })), 1100);
  },

  addFloater: (f) => {
    const id = next();
    set((s) => ({ floaters: [...s.floaters, { ...f, id }] }));
    setTimeout(() => set((s) => ({ floaters: s.floaters.filter((x) => x.id !== id) })), 1400);
  },

  setFreshDraw: (count) => {
    const id = next();
    set({ freshDraw: { id, count } });
    setTimeout(() => {
      if (get().freshDraw.id === id) set({ freshDraw: { id, count: 0 } });
    }, 1800);
  },

  setSpellEntry: (spellEntry) => set({ spellEntry }),
  clearSpellEntry: () => set({ spellEntry: null }),

  resetAll: () =>
    set({ ...EMPTY, toast: null, banner: null, log: [], fx: {}, ghosts: [], floaters: [], freshDraw: { id: 0, count: 0 }, spellEntry: null }),
}));
