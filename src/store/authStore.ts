import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { getCollectionSnapshot, defaultCollection, useCollectionStore, type CollectionSnapshot } from './collectionStore';
import { getSettingsSnapshot, useSettingsStore, type SettingsSnapshot } from './settingsStore';
import { applyProgress, clearProgress, readProgress, type ProgressSnapshot } from '../ui/freeDuelProgress';
import { supabase, isSupabaseConfigured, type RemotePlayerSave } from '../lib/supabase';

export type AuthView = 'login' | 'signup' | 'recovery' | 'update-password';
export type SyncState = 'idle' | 'syncing' | 'synced' | 'error';

interface SavePayload {
  collection: CollectionSnapshot;
  progress: ProgressSnapshot;
  settings: SettingsSnapshot;
  pvp_name: string | null;
}

interface AuthStore {
  user: User | null;
  session: Session | null;
  initialized: boolean;
  loading: boolean;
  authView: AuthView;
  error: string | null;
  message: string | null;
  syncState: SyncState;
  init: () => void;
  setAuthView: (view: AuthView) => void;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (email: string, password: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  updatePassword: (password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<boolean>;
  clearFeedback: () => void;
}

const LOCAL_PVP_NAME_KEY = 'eclipse:pvp-name';
let unsubscribe: (() => void) | null = null;
let syncing = false;

function feedbackMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.toLowerCase().includes('invalid login')) return 'E-mail ou senha incorretos.';
  if (message.toLowerCase().includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar.';
  if (message.toLowerCase().includes('already registered')) return 'Este e-mail já possui uma conta.';
  return message || 'Não foi possível concluir a operação.';
}

function localPvpName(): string | null {
  try { return window.localStorage.getItem(LOCAL_PVP_NAME_KEY); } catch { return null; }
}

function persistPvpName(name: string | null): void {
  if (!name) return;
  try { window.localStorage.setItem(LOCAL_PVP_NAME_KEY, name); } catch { /* opcional */ }
}

export function isPasswordRecoveryUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.searchParams.get('reset') === '1') return true;
    return new URLSearchParams(parsed.hash.replace(/^#/, '')).get('type') === 'recovery';
  } catch {
    return false;
  }
}

/** Remove o estado que não pode atravessar contas no mesmo navegador. */
export function clearLocalPlayerData(): void {
  useCollectionStore.getState().replaceCollection(defaultCollection());
  clearProgress();
  try { window.localStorage.removeItem(LOCAL_PVP_NAME_KEY); } catch { /* opcional */ }
}

function localPayload(): SavePayload {
  return {
    collection: getCollectionSnapshot(),
    progress: readProgress(),
    settings: getSettingsSnapshot(),
    pvp_name: localPvpName(),
  };
}

function remotePayload(row: RemotePlayerSave): SavePayload {
  return {
    collection: row.collection as unknown as CollectionSnapshot,
    progress: row.progress as unknown as ProgressSnapshot,
    settings: row.settings as unknown as SettingsSnapshot,
    pvp_name: row.pvp_name,
  };
}

function mergePayload(local: SavePayload, remote: SavePayload | null): SavePayload {
  if (!remote) return local;
  const owned: Record<number, number> = { ...remote.collection.owned };
  for (const [id, count] of Object.entries(local.collection.owned)) {
    const numericId = Number(id);
    owned[numericId] = Math.max(Number(owned[numericId] ?? 0), Number(count));
  }
  const drops = [...new Set([...remote.collection.drops, ...local.collection.drops])];
  const starter = defaultCollection().deck;
  const localIsStarter = JSON.stringify(local.collection.deck) === JSON.stringify(starter);
  const collection: CollectionSnapshot = {
    owned,
    drops,
    deck: localIsStarter ? [...remote.collection.deck] : [...local.collection.deck],
    draftDeck: localIsStarter ? [...remote.collection.draftDeck] : [...local.collection.draftDeck],
  };
  return {
    collection,
    progress: {
      simonDefeatCount: Math.max(local.progress.simonDefeatCount, remote.progress.simonDefeatCount),
      ionaDefeatCount: Math.max(local.progress.ionaDefeatCount, remote.progress.ionaDefeatCount),
      royalGuardDefeatCount: Math.max(local.progress.royalGuardDefeatCount, remote.progress.royalGuardDefeatCount),
    },
    settings: local.settings,
    pvp_name: local.pvp_name ?? remote.pvp_name,
  };
}

async function syncUserData(userId: string): Promise<boolean> {
  if (!supabase || syncing) return false;
  syncing = true;
  useAuthStore.setState({ syncState: 'syncing', error: null });
  try {
    const { data, error } = await supabase.from('player_saves').select('user_id,collection,progress,settings,pvp_name,updated_at').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    const merged = mergePayload(localPayload(), data ? remotePayload(data as RemotePlayerSave) : null);
    useCollectionStore.getState().replaceCollection(merged.collection);
    useSettingsStore.getState().replaceSettings(merged.settings);
    applyProgress(merged.progress);
    persistPvpName(merged.pvp_name);
    const { error: saveError } = await supabase.from('player_saves').upsert({ user_id: userId, ...merged }, { onConflict: 'user_id' });
    if (saveError) throw saveError;
    useAuthStore.setState({ syncState: 'synced' });
    return true;
  } catch (error) {
    useAuthStore.setState({ syncState: 'error', error: feedbackMessage(error) });
    return false;
  } finally {
    syncing = false;
  }
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  session: null,
  initialized: false,
  loading: false,
  authView: 'login',
  error: null,
  message: null,
  syncState: 'idle',

  init: () => {
    if (get().initialized) return;
    set({ initialized: true });
    if (typeof window !== 'undefined' && isPasswordRecoveryUrl(window.location.href)) {
      set({ authView: 'update-password' });
    }
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      set({ session: data.session, user: data.session?.user ?? null });
      if (data.session?.user) void syncUserData(data.session.user.id);
    });
    unsubscribe?.();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      set({ session, user: session?.user ?? null });
      if (event === 'PASSWORD_RECOVERY') set({ authView: 'update-password', error: null, message: null });
      if (session?.user && event !== 'TOKEN_REFRESHED') void syncUserData(session.user.id);
    });
    unsubscribe = () => data.subscription.unsubscribe();
  },
  setAuthView: (authView) => set({ authView, error: null, message: null }),
  signIn: async (email, password) => {
    if (!supabase) { set({ error: 'A autenticação ainda não foi configurada neste ambiente.' }); return false; }
    set({ loading: true, error: null, message: null });
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    set({ loading: false });
    if (error) { set({ error: feedbackMessage(error) }); return false; }
    return true;
  },
  signUp: async (email, password) => {
    if (!supabase) { set({ error: 'A autenticação ainda não foi configurada neste ambiente.' }); return false; }
    set({ loading: true, error: null, message: null });
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
    set({ loading: false });
    if (error) { set({ error: feedbackMessage(error) }); return false; }
    set({ message: data.session ? 'Conta criada. Seu progresso já foi sincronizado.' : 'Conta criada. Verifique seu e-mail para confirmar o acesso.' });
    return true;
  },
  signInWithGoogle: async () => {
    if (!supabase) { set({ error: 'A autenticação ainda não foi configurada neste ambiente.' }); return false; }
    set({ loading: true, error: null });
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
    set({ loading: false });
    if (error) { set({ error: feedbackMessage(error) }); return false; }
    return true;
  },
  sendPasswordReset: async (email) => {
    if (!supabase) { set({ error: 'A autenticação ainda não foi configurada neste ambiente.' }); return false; }
    set({ loading: true, error: null, message: null });
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/?reset=1` });
    set({ loading: false });
    if (error) { set({ error: feedbackMessage(error) }); return false; }
    set({ message: 'Enviamos um link de recuperação para seu e-mail.' });
    return true;
  },
  updatePassword: async (password) => {
    if (!supabase) { set({ error: 'A autenticação ainda não foi configurada neste ambiente.' }); return false; }
    set({ loading: true, error: null, message: null });
    const { error } = await supabase.auth.updateUser({ password });
    set({ loading: false });
    if (error) { set({ error: feedbackMessage(error) }); return false; }
    set({ authView: 'login', message: 'Senha atualizada com segurança.' });
    return true;
  },
  signOut: async () => {
    try {
      if (supabase) await supabase.auth.signOut();
    } finally {
      clearLocalPlayerData();
      set({ user: null, session: null, syncState: 'idle', authView: 'login', message: 'Você saiu da conta. Os dados locais foram desvinculados.' });
    }
  },
  syncNow: async () => {
    const user = get().user;
    return user ? syncUserData(user.id) : false;
  },
  clearFeedback: () => set({ error: null, message: null }),
}));

export { isSupabaseConfigured };
