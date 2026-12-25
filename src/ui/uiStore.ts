import { create } from 'zustand';
import type { PlayerId } from '../types/player';

/** Estado puramente visual (seleção, foco, animações). Nenhuma regra de jogo vive aqui. */

export type Focus =
  | { kind: 'hand'; index: number }
  | { kind: 'own'; slot: number }
  | { kind: 'foe'; slot: number }
  | { kind: 'spell'; owner: PlayerId; slot: number };

export type PosChoice = 'attack' | 'defense' | 'facedown' | 'attack-facedown';
export type FusionPreviewPhase = 'idle' | 'combining' | 'result';

export interface Ghost {
  id: number;
  /** Zona onde o fantasma aparece; padrão: espaço de monstro. */
  zone?: 'monster' | 'spell';
  player: PlayerId;
  slot: number;
  cardId: number;
  /** Atraso extra (ms) antes de o fantasma desaparecer, p.ex. enquanto o bônus de Guardian Star anima. */
  delayMs?: number;
}

export interface Floater {
  id: number;
  player: PlayerId;
  text: string;
  kind: 'damage' | 'heal';
}

export interface UiStore {
  selection: number[];
  fusionMode: boolean;
  fusionPreviewPhase: FusionPreviewPhase;
  fusionPreviewCardId: number | null;
  fusionPreviewIsFusionResult: boolean;
  fusionPreviewCommitPending: boolean;
  invocationPreviewActive: boolean;
  invocationPreviewReturning: boolean;
  invocationInProgress: boolean;
  fieldTarget: number | null;
  equipActivationTarget: number | null;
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
  /** Armadilha virada para baixo que está sendo revelada no campo (Fake Trap). */
  trapReveal: { owner: PlayerId; slot: number; cardId: number } | null;

  setFocus: (f: Focus | null) => void;
  toggleHand: (index: number) => void;
  enableFusionMode: () => void;
  startFusionPreview: (cardId: number, isFusionResult: boolean) => void;
  finishFusionPreviewAnimation: () => void;
  setFusionPreviewCommitPending: (pending: boolean) => void;
  consumeFusionPreviewCommitPending: () => boolean;
  setInvocationPreviewActive: (active: boolean) => void;
  finishInvocationPreviewReturn: () => void;
  setInvocationInProgress: (inProgress: boolean) => void;
  toggleFieldTarget: (slot: number) => void;
  setEquipActivationTarget: (slot: number | null) => void;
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
  setTrapReveal: (reveal: UiStore['trapReveal']) => void;
  resetAll: () => void;
}

let seq = 1;
const next = () => seq++;

const EMPTY = {
  selection: [] as number[],
  fusionMode: false,
  fusionPreviewPhase: 'idle' as FusionPreviewPhase,
  fusionPreviewCardId: null as number | null,
  fusionPreviewIsFusionResult: false,
  fusionPreviewCommitPending: false,
  invocationPreviewActive: false,
  invocationPreviewReturning: false,
  invocationInProgress: false,
  fieldTarget: null as number | null,
  equipActivationTarget: null as number | null,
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
  trapReveal: null,

  setFocus: (focus) => set({ focus, panelOpen: focus !== null, equipActivationTarget: null }),

  toggleHand: (index) => {
    const { selection, fusionMode, invocationPreviewActive, fusionPreviewPhase } = get();
    if (fusionPreviewPhase !== 'idle' || (!selection.includes(index) && invocationPreviewActive)) return;
    const nextSel = selection.includes(index) ? selection.filter((i) => i !== index) : [...selection, index];
    set({
      selection: nextSel,
      fusionMode: nextSel.length <= 1 ? false : fusionMode,
      invocationPreviewActive: false,
      invocationPreviewReturning: false,
      focus: { kind: 'hand', index },
      panelOpen: true,
      attackerSlot: null,
      equipActivationTarget: null,
      posChoice: 'attack',
      starIndex: 0,
    });
  },

  enableFusionMode: () => {
    if (get().selection.length === 0 || get().fusionPreviewPhase !== 'idle') return;
    set({ fusionMode: true, invocationPreviewActive: false, invocationPreviewReturning: false });
  },

  startFusionPreview: (fusionPreviewCardId, fusionPreviewIsFusionResult) => set({
    fusionPreviewPhase: 'combining',
    fusionPreviewCardId,
    fusionPreviewIsFusionResult,
    fusionPreviewCommitPending: false,
    invocationPreviewActive: false,
    invocationPreviewReturning: false,
  }),

  finishFusionPreviewAnimation: () => set((state) => (
    state.fusionPreviewPhase === 'combining' ? { fusionPreviewPhase: 'result' } : state
  )),

  setFusionPreviewCommitPending: (fusionPreviewCommitPending) => set({ fusionPreviewCommitPending }),

  consumeFusionPreviewCommitPending: () => {
    const pending = get().fusionPreviewCommitPending;
    if (pending) set({ fusionPreviewCommitPending: false });
    return pending;
  },

  setInvocationPreviewActive: (invocationPreviewActive) => set({ invocationPreviewActive }),

  finishInvocationPreviewReturn: () => set({
    invocationPreviewActive: false,
    invocationPreviewReturning: false,
    panelOpen: false,
    focus: null,
    equipActivationTarget: null,
  }),

  setInvocationInProgress: (invocationInProgress) => set({ invocationInProgress }),

  toggleFieldTarget: (slot) => {
    const { fieldTarget } = get();
    set({ fieldTarget: fieldTarget === slot ? null : slot, focus: { kind: 'own', slot }, panelOpen: true, equipActivationTarget: null, posChoice: 'attack', starIndex: 0 });
  },

  setEquipActivationTarget: (equipActivationTarget) => set({ equipActivationTarget }),
  clearSelection: () => set({ selection: [], fusionMode: false, fusionPreviewPhase: 'idle', fusionPreviewCardId: null, fusionPreviewIsFusionResult: false, invocationPreviewActive: false, invocationPreviewReturning: false, fieldTarget: null, equipActivationTarget: null, posChoice: 'attack', starIndex: 0 }),

  setAttacker: (slot) => set({ attackerSlot: slot }),
  setPosChoice: (posChoice) => set({ posChoice }),
  setStarIndex: (starIndex) => set({ starIndex }),
  closePanel: () => set({ panelOpen: false, focus: null, attackerSlot: null, equipActivationTarget: null }),
  dismissPanel: () => {
    const { fusionPreviewPhase, invocationPreviewActive, invocationPreviewReturning } = get();
    if (fusionPreviewPhase !== 'idle') return;
    if (invocationPreviewActive && !invocationPreviewReturning) {
      set({ panelOpen: false, focus: null, invocationPreviewReturning: true, equipActivationTarget: null });
      return;
    }
    set({ panelOpen: false, focus: null, equipActivationTarget: null });
  },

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
    setTimeout(() => set((s) => ({ ghosts: s.ghosts.filter((x) => x.id !== id) })), 1100 + (g.delayMs ?? 0));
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

  resetAll: () =>
    set({ ...EMPTY, toast: null, banner: null, log: [], fx: {}, ghosts: [], floaters: [], freshDraw: { id: 0, count: 0 }, trapReveal: null }),
  setTrapReveal: (trapReveal) => set({ trapReveal }),
}));
