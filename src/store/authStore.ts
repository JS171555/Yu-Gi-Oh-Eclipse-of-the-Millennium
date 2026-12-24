import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { getCollectionSnapshot, defaultCollection, useCollectionStore, type CollectionSnapshot } from './collectionStore';
import { getSettingsSnapshot, useSettingsStore, type SettingsSnapshot } from './settingsStore';
import { applyProgress, clearProgress, hasCompletedMillenniumWelcome, readProgress, type ProgressSnapshot } from '../ui/freeDuelProgress';
import { supabase, isSupabaseConfigured, type RemotePlayerSave } from '../lib/supabase';
import { flushPendingDrops, setDropSyncUser } from '../shop/dropSync';
import { useNewCardsStore } from './newCardsStore';
import { getProfileSnapshot, useProfileStore } from './profileStore';
import { useShopAlertStore } from './shopAlertStore';
import { LEGAL_VERSION } from '../legal/legalDocuments';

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
  dataRevision: number;
  /** Aceite da Política de Privacidade e dos Termos nesta visita. Obrigatório para entrar com Google ou e-mail; o modo convidado não depende dele. */
  legalAccepted: boolean;
  setLegalAccepted: (accepted: boolean) => void;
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
let activeUserId: string | null = null;
let syncGeneration = 0;
let autoSyncTimer: number | null = null;
let autoSyncBlocked = false;

const LEGAL_PENDING_KEY = 'eclipse:legal-pending';
export const LEGAL_REQUIRED_MESSAGE = 'Aceite a Política de Privacidade e os Termos e Condições para continuar.';

/** Guarda (só até o login concluir) a versão e o instante do aceite, para gravá-los na conta; sobrevive ao redirecionamento do Google. */
function markLegalPending(): { version: string; at: string } {
  const consent = { version: LEGAL_VERSION, at: new Date().toISOString() };
  try { window.sessionStorage.setItem(LEGAL_PENDING_KEY, JSON.stringify(consent)); } catch { /* sem armazenamento: o aceite do cadastro por e-mail ainda vai nos metadados */ }
  return consent;
}

function takeLegalPending(): { version: string; at: string } | null {
  try {
    const raw = window.sessionStorage.getItem(LEGAL_PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { version?: unknown; at?: unknown };
    return typeof parsed.version === 'string' && typeof parsed.at === 'string' ? { version: parsed.version, at: parsed.at } : null;
  } catch { return null; }
}

function clearLegalPending(): void {
  try { window.sessionStorage.removeItem(LEGAL_PENDING_KEY); } catch { /* ignore */ }
}

/** Registra no perfil da conta (metadados de autenticação) a versão e a data do aceite feito no login. */
async function recordLegalConsent(user: User): Promise<void> {
  if (!supabase) return;
  const pending = takeLegalPending();
  if (!pending) return;
  const current = (user.user_metadata as { legal_accepted?: { version?: string } } | undefined)?.legal_accepted;
  if (current?.version === pending.version) { clearLegalPending(); return; }
  const { error } = await supabase.auth.updateUser({ data: { legal_accepted: pending } });
  if (!error) clearLegalPending();
}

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
  try {
    if (name) window.localStorage.setItem(LOCAL_PVP_NAME_KEY, name);
    else window.localStorage.removeItem(LOCAL_PVP_NAME_KEY);
  } catch { /* opcional */ }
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
/** Avisos do menu (NOVA, bolinhas) pertencem a uma conta: trocam junto com a sessão e sobrevivem a recarregamentos. */
function setAlertScope(userId: string | null): void {
  useNewCardsStore.getState().setScope(userId);
  useShopAlertStore.getState().setScope(userId);
}

export function clearLocalPlayerData(): void {
  useCollectionStore.getState().replaceCollection(defaultCollection());
  useSettingsStore.getState().resetSettings();
  useProfileStore.getState().replaceProfile(null);
  clearProgress();
  try { window.localStorage.removeItem(LOCAL_PVP_NAME_KEY); } catch { /* opcional */ }
}

function emptyPayload(userId: string): SavePayload {
  return {
    collection: defaultCollection(),
    progress: {
      simonDefeatCount: 0,
      ionaDefeatCount: 0,
      royalGuardDefeatCount: 0,
      dartzDefeatCount: 0,
      millenniumChestComplete: hasCompletedMillenniumWelcome(userId),
    },
    settings: { effectsMode: 'full', reducedMotion: false },
    pvp_name: null,
  };
}

/** O perfil viaja dentro de `settings` (coluna jsonb já existente): não exige mudança no banco. */
function withProfile(settings: SettingsSnapshot): SettingsSnapshot {
  return { ...settings, profile: getProfileSnapshot() } as SettingsSnapshot;
}

function localPayload(userId: string): SavePayload {
  return {
    collection: getCollectionSnapshot(),
    progress: readProgress(undefined, userId),
    settings: withProfile(getSettingsSnapshot()),
    pvp_name: localPvpName(),
  };
}

function safeProgressCount(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function remotePayload(row: RemotePlayerSave, userId: string): SavePayload {
  const progress = row.progress && typeof row.progress === 'object' ? row.progress : {};
  return {
    collection: row.collection as unknown as CollectionSnapshot,
    progress: {
      simonDefeatCount: safeProgressCount(progress.simonDefeatCount),
      ionaDefeatCount: safeProgressCount(progress.ionaDefeatCount),
      royalGuardDefeatCount: safeProgressCount(progress.royalGuardDefeatCount),
      dartzDefeatCount: safeProgressCount(progress.dartzDefeatCount),
      millenniumChestComplete: progress.millenniumChestComplete === true || hasCompletedMillenniumWelcome(userId),
    },
    settings: row.settings as unknown as SettingsSnapshot,
    pvp_name: row.pvp_name,
  };
}

async function syncUserData(userId: string, hydrate = false): Promise<boolean> {
  if (!supabase || activeUserId !== userId) return false;
  const generation = syncGeneration;
  if (hydrate) autoSyncBlocked = true;
  useAuthStore.setState({ syncState: 'syncing', error: null });
  try {
    // Drops novos precisam estar no livro-razão do servidor ANTES de a coleção ser gravada,
    // senão o servidor não os reconhece (e não os aceita no save).
    await flushPendingDrops(userId);
    if (generation !== syncGeneration || activeUserId !== userId) return false;
    const { data, error } = await supabase.from('player_saves').select('user_id,collection,progress,settings,pvp_name,updated_at').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    if (generation !== syncGeneration || activeUserId !== userId || useAuthStore.getState().user?.id !== userId) return false;
    // A login hidrata exclusivamente a conta autenticada. Nunca mistura o
    // localStorage deixado pela conta anterior com o registo remoto novo.
    const payload = hydrate ? (data ? remotePayload(data as RemotePlayerSave, userId) : emptyPayload(userId)) : localPayload(userId);
    if (hydrate) {
      useCollectionStore.getState().replaceCollection(payload.collection);
      useNewCardsStore.getState().retainOwned(useCollectionStore.getState().owned);
      useSettingsStore.getState().replaceSettings(payload.settings);
      useProfileStore.getState().replaceProfile((payload.settings as { profile?: unknown } | null)?.profile);
      applyProgress(payload.progress, undefined, userId);
      persistPvpName(payload.pvp_name);
      useAuthStore.setState({ dataRevision: useAuthStore.getState().dataRevision + 1 });
    }
    const { error: saveError } = await supabase.from('player_saves').upsert({ user_id: userId, ...payload }, { onConflict: 'user_id' });
    if (saveError) throw saveError;
    if (generation !== syncGeneration || activeUserId !== userId) return false;
    useAuthStore.setState({ syncState: 'synced' });
    return true;
  } catch (error) {
    if (generation === syncGeneration && activeUserId === userId) useAuthStore.setState({ syncState: 'error', error: feedbackMessage(error) });
    return false;
  } finally {
    if (hydrate) autoSyncBlocked = false;
  }
}

function beginUserSession(userId: string): void {
  if (activeUserId === userId) return;
  syncGeneration += 1;
  activeUserId = userId;
  autoSyncBlocked = true;
  setDropSyncUser(userId, () => { void useAuthStore.getState().syncNow(); });
  setAlertScope(userId);
  clearLocalPlayerData();
  useAuthStore.setState((state) => ({ syncState: 'idle', dataRevision: state.dataRevision + 1 }));
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  session: null,
  initialized: false,
  loading: false,
  authView: 'login',
  legalAccepted: false,
  error: null,
  message: null,
  syncState: 'idle',
  dataRevision: 0,

  init: () => {
    if (get().initialized) return;
    set({ initialized: true });
    if (typeof window !== 'undefined' && isPasswordRecoveryUrl(window.location.href)) {
      set({ authView: 'update-password' });
    }
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      set({ session: data.session, user: data.session?.user ?? null });
      if (data.session?.user) {
        beginUserSession(data.session.user.id);
        void syncUserData(data.session.user.id, true);
      } else {
        activeUserId = null;
        setDropSyncUser(null);
        setAlertScope(null);
        clearLocalPlayerData();
      }
    });
    unsubscribe?.();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      set({ session, user: session?.user ?? null });
      if (event === 'PASSWORD_RECOVERY') set({ authView: 'update-password', error: null, message: null });
      if (session?.user && event === 'SIGNED_IN') void recordLegalConsent(session.user);
      if (session?.user && event !== 'TOKEN_REFRESHED') {
        beginUserSession(session.user.id);
        void syncUserData(session.user.id, true);
      }
      if (!session?.user && event === 'SIGNED_OUT') {
        syncGeneration += 1;
        activeUserId = null;
        setDropSyncUser(null);
        setAlertScope(null);
        clearLocalPlayerData();
        set((state) => ({ syncState: 'idle', dataRevision: state.dataRevision + 1 }));
      }
    });
    unsubscribe = () => data.subscription.unsubscribe();
  },
  setLegalAccepted: (legalAccepted) => set(legalAccepted ? { legalAccepted, error: null } : { legalAccepted }),
  setAuthView: (authView) => set({ authView, error: null, message: null }),
  signIn: async (email, password) => {
    if (!get().legalAccepted) { set({ error: LEGAL_REQUIRED_MESSAGE, message: null }); return false; }
    if (!supabase) { set({ error: 'A autenticação ainda não foi configurada neste ambiente.' }); return false; }
    markLegalPending();
    set({ loading: true, error: null, message: null });
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    set({ loading: false });
    if (error) { set({ error: feedbackMessage(error) }); return false; }
    return true;
  },
  signUp: async (email, password) => {
    if (!get().legalAccepted) { set({ error: LEGAL_REQUIRED_MESSAGE, message: null }); return false; }
    if (!supabase) { set({ error: 'A autenticação ainda não foi configurada neste ambiente.' }); return false; }
    const consent = markLegalPending();
    set({ loading: true, error: null, message: null });
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { legal_accepted: consent } } });
    set({ loading: false });
    if (error) { set({ error: feedbackMessage(error) }); return false; }
    set({ message: data.session ? 'Conta criada. Seu progresso já foi sincronizado.' : 'Conta criada. Verifique seu e-mail para confirmar o acesso.' });
    return true;
  },
  signInWithGoogle: async () => {
    if (!get().legalAccepted) { set({ error: LEGAL_REQUIRED_MESSAGE, message: null }); return false; }
    if (!supabase) { set({ error: 'A autenticação ainda não foi configurada neste ambiente.' }); return false; }
    markLegalPending();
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
      // Não abandona a conta enquanto o último clique no editor ainda está
      // apenas na fila do autosave.
      if (get().user) await get().syncNow();
      if (supabase) await supabase.auth.signOut();
    } finally {
      if (autoSyncTimer !== null) {
        window.clearTimeout(autoSyncTimer);
        autoSyncTimer = null;
      }
      syncGeneration += 1;
      activeUserId = null;
      setDropSyncUser(null);
      setAlertScope(null);
      autoSyncBlocked = false;
      clearLocalPlayerData();
      set((state) => ({ user: null, session: null, syncState: 'idle', authView: 'login', dataRevision: state.dataRevision + 1, message: 'Você saiu da conta. Os dados locais foram desvinculados.' }));
    }
  },
  syncNow: async () => {
    const user = get().user;
    return user ? syncUserData(user.id, false) : false;
  },
  clearFeedback: () => set({ error: null, message: null }),
}));

export { isSupabaseConfigured };

/**
 * Qualquer alteração local da coleção/deck é enviada para a conta autenticada.
 * O pequeno debounce agrupa cliques rápidos no editor e evita várias gravações
 * concorrentes no Supabase. Convidados continuam apenas no localStorage.
 */
function scheduleAutoSync(): void {
  if (!activeUserId || !supabase || autoSyncBlocked) return;
  if (autoSyncTimer !== null) window.clearTimeout(autoSyncTimer);
  autoSyncTimer = window.setTimeout(() => {
    autoSyncTimer = null;
    const userId = activeUserId;
    if (userId) void syncUserData(userId);
  }, 250);
}

useCollectionStore.subscribe(scheduleAutoSync);
useSettingsStore.subscribe(scheduleAutoSync);
useProfileStore.subscribe(scheduleAutoSync);
