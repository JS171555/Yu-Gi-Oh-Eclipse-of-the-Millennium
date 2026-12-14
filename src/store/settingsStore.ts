import { create } from 'zustand';

export type EffectsMode = 'full' | 'reduced' | 'off';

export interface SettingsSnapshot {
  effectsMode: EffectsMode;
  reducedMotion: boolean;
}

export interface SettingsStore extends SettingsSnapshot {
  setEffectsMode: (effectsMode: EffectsMode) => void;
  setReducedMotion: (reducedMotion: boolean) => void;
  resetSettings: () => void;
  replaceSettings: (settings: SettingsSnapshot) => void;
}

const STORAGE_KEY = 'eclipse:settings';
const DEFAULTS: SettingsSnapshot = { effectsMode: 'full', reducedMotion: false };

function readSettings(): SettingsSnapshot {
  if (typeof window === 'undefined') return DEFAULTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<SettingsSnapshot>;
    return {
      effectsMode: parsed.effectsMode === 'reduced' || parsed.effectsMode === 'off' ? parsed.effectsMode : 'full',
      reducedMotion: parsed.reducedMotion === true,
    };
  } catch {
    return DEFAULTS;
  }
}

function applySettingsToDocument(settings: SettingsSnapshot): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.effects = settings.effectsMode;
  document.documentElement.dataset.motion = settings.reducedMotion ? 'reduced' : 'full';
}

function persist(settings: SettingsSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // A preferência de desempenho continua válida mesmo se o armazenamento estiver indisponível.
  }
}

const initial = readSettings();
applySettingsToDocument(initial);

export function getSettingsSnapshot(): SettingsSnapshot {
  const { effectsMode, reducedMotion } = useSettingsStore.getState();
  return { effectsMode, reducedMotion };
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  ...initial,
  setEffectsMode: (effectsMode) => {
    const next = { ...get(), effectsMode };
    set({ effectsMode });
    applySettingsToDocument(next);
    persist(next);
  },
  setReducedMotion: (reducedMotion) => {
    const next = { ...get(), reducedMotion };
    set({ reducedMotion });
    applySettingsToDocument(next);
    persist(next);
  },
  resetSettings: () => {
    set(DEFAULTS);
    applySettingsToDocument(DEFAULTS);
    persist(DEFAULTS);
  },
  replaceSettings: (settings) => {
    const next: SettingsSnapshot = {
      effectsMode: settings.effectsMode === 'reduced' || settings.effectsMode === 'off' ? settings.effectsMode : 'full',
      reducedMotion: settings.reducedMotion === true,
    };
    set(next);
    applySettingsToDocument(next);
    persist(next);
  },
}));

export function areEffectsDisabled(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.effects === 'off';
}

export function shouldReduceMotion(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.dataset.motion === 'reduced'
    || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
}
