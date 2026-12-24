import { create } from 'zustand';
import {
  cancelDuelInvite, cancelFriendRequest, ensureMyPublicProfile, friendsErrorText, listDuelInvites, listFriends, listRequests, removeFriend, respondDuelInvite,
  respondFriendRequest, sendDuelInvite, sendFriendRequest,
  type DuelInvite, type FriendEntry, type FriendRequest, type PresenceStatus,
} from './friendsApi';
import { startFriendsRealtime, type FriendsRealtime } from './friendsRealtime';
import type { AvatarId } from '../ui/profileAvatars';

export interface FriendsNotice { id: number; kind: 'success' | 'error'; text: string }

interface FriendsStore {
  userId: string | null;
  myPublicId: string | null;
  friends: FriendEntry[];
  requests: FriendRequest[];
  invites: DuelInvite[];
  presence: Record<string, PresenceStatus>;
  loading: boolean;
  loaded: boolean;
  error: string | null;
  notice: FriendsNotice | null;
  /** Uma tela de amigos está aberta e mostra os próprios avisos (evita aviso duplicado). */
  screenOpen: boolean;
  /** Convites aceitos cuja sala o cliente já abriu (evita entrar duas vezes). */
  joinedInvites: string[];
  start: (userId: string, profile: { name: string; avatar: AvatarId; favorites: readonly number[] }) => Promise<void>;
  stop: () => void;
  refresh: () => Promise<void>;
  syncProfile: (profile: { name: string; avatar: AvatarId; favorites: readonly number[] }) => Promise<void>;
  setMyStatus: (status: PresenceStatus) => void;
  markJoined: (inviteId: string) => void;
  dismissNotice: () => void;
  sendRequest: (publicId: string) => Promise<boolean>;
  respondRequest: (id: string, accept: boolean) => Promise<boolean>;
  cancelRequest: (id: string) => Promise<boolean>;
  remove: (publicId: string) => Promise<boolean>;
  challenge: (publicId: string) => Promise<boolean>;
  respondInvite: (id: string, accept: boolean) => Promise<boolean>;
  cancelInvite: (id: string) => Promise<boolean>;
}

const empty = { userId: null, myPublicId: null, friends: [], requests: [], invites: [], presence: {}, loading: false, loaded: false, error: null, notice: null, screenOpen: false, joinedInvites: [] as string[] };
let realtime: FriendsRealtime | null = null;
let noticeId = 0;
let generation = 0;
let desiredStatus: PresenceStatus = 'online';

/** Estado dos amigos. A fonte da verdade é o Supabase; nada aqui é persistido no navegador. */
export const useFriendsStore = create<FriendsStore>((set, get) => {
  const say = (kind: FriendsNotice['kind'], text: string) => set({ notice: { id: ++noticeId, kind, text } });
  /** Executa uma ação, mostra o feedback e atualiza as listas. */
  async function act(work: () => Promise<string | void>, success: string | ((result: string | void) => string)): Promise<boolean> {
    try {
      const result = await work();
      say('success', typeof success === 'function' ? success(result) : success);
      await get().refresh();
      return true;
    } catch (cause) {
      say('error', friendsErrorText(cause));
      void get().refresh();
      return false;
    }
  }
  return {
    ...empty,
    async start(userId, profile) {
      if (get().userId === userId && realtime) return;
      get().stop();
      const mine = ++generation;
      set({ ...empty, userId, loading: true });
      try {
        const me = await ensureMyPublicProfile(profile.name, profile.avatar, profile.favorites);
        if (mine !== generation) return;
        set({ myPublicId: me.publicId });
        realtime = startFriendsRealtime({
          publicId: me.publicId,
          initialStatus: desiredStatus,
          onChange: () => { void get().refresh(); },
          onPresence: (presence) => { if (mine === generation) set({ presence }); },
        });
        await get().refresh();
      } catch (cause) {
        if (mine === generation) set({ loading: false, loaded: true, error: friendsErrorText(cause) });
      }
    },
    stop() {
      generation += 1;
      realtime?.stop();
      realtime = null;
      set({ ...empty });
    },
    async refresh() {
      const mine = generation;
      if (!get().userId) return;
      try {
        const [friends, requests, invites] = await Promise.all([listFriends(), listRequests(), listDuelInvites()]);
        if (mine !== generation) return;
        set({ friends, requests, invites, loading: false, loaded: true, error: null });
      } catch (cause) {
        if (mine !== generation) return;
        set({ loading: false, loaded: true, error: friendsErrorText(cause) });
      }
    },
    async syncProfile(profile) {
      if (!get().userId || !get().myPublicId) return;
      try { await ensureMyPublicProfile(profile.name, profile.avatar, profile.favorites); } catch { /* tenta de novo na próxima mudança */ }
    },
    setMyStatus(status) { desiredStatus = status; realtime?.setStatus(status); },
    markJoined(inviteId) { set((s) => (s.joinedInvites.includes(inviteId) ? s : { joinedInvites: [...s.joinedInvites.slice(-19), inviteId] })); },
    dismissNotice() { set({ notice: null }); },
    sendRequest: (publicId) => act(() => sendFriendRequest(publicId), (r) => (r === 'accepted' ? 'Pedido aceito: vocês agora são amigos!' : 'Pedido de amizade enviado.')),
    respondRequest: (id, accept) => act(() => respondFriendRequest(id, accept), accept ? 'Amigo adicionado!' : 'Pedido recusado.'),
    cancelRequest: (id) => act(() => cancelFriendRequest(id), 'Pedido cancelado.'),
    remove: (publicId) => act(() => removeFriend(publicId), 'Amigo removido.'),
    challenge: (publicId) => act(async () => { await sendDuelInvite(publicId); }, 'Desafio enviado! Aguardando seu amigo aceitar…'),
    respondInvite: (id, accept) => act(() => respondDuelInvite(id, accept), accept ? 'Desafio aceito! Entrando no duelo…' : 'Desafio recusado.'),
    cancelInvite: (id) => act(() => cancelDuelInvite(id), 'Desafio cancelado.'),
  };
});

export const selectPendingRequestCount = (s: Pick<FriendsStore, 'requests'>): number => s.requests.filter((r) => r.direction === 'incoming').length;
export const selectIncomingInvite = (s: Pick<FriendsStore, 'invites'>): DuelInvite | null => s.invites.find((i) => i.direction === 'incoming' && i.status === 'pending') ?? null;
