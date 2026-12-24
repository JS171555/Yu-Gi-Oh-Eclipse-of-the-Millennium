import { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import { useCollectionStore } from '../store/collectionStore';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { readProgress } from '../ui/freeDuelProgress';
import { resolveAvatar } from '../ui/profileAvatars';
import { readPvpPlayerName } from '../ui/pvpStorage';
import { supabase } from '../lib/supabase';
import { useFriendsStore } from './friendsStore';

/** Dados públicos do jogador que os amigos enxergam (nome, retrato liberado e cartas favoritas que ele possui). */
export function currentPublicProfile(userId: string) {
  const profile = useProfileStore.getState();
  const owned = useCollectionStore.getState().owned;
  const name = profile.name ?? readPvpPlayerName() ?? 'Duelista';
  return {
    name: name.trim().length >= 2 ? name.trim() : 'Duelista',
    avatar: resolveAvatar(profile.avatar, readProgress(undefined, userId)).id,
    favorites: profile.favorites.filter((id) => (owned[id] ?? 0) > 0),
  };
}

/**
 * Liga o sistema de amigos à conta: publica o perfil público, abre o tempo real/presença, mantém o perfil
 * público em dia e abre a sala do duelo quando um convite é aceito. Tudo é encerrado ao sair da conta.
 */
export function useFriendsBootstrap(onChallengeStart: () => void): void {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const syncState = useAuthStore((s) => s.syncState);
  const dataRevision = useAuthStore((s) => s.dataRevision);
  const inDuel = useGameStore((s) => Boolean(s.game) || s.online);
  const invites = useFriendsStore((s) => s.invites);
  const joined = useFriendsStore((s) => s.joinedInvites);
  const startCallback = useRef(onChallengeStart);
  startCallback.current = onChallengeStart;

  // Sessão: inicia depois da hidratação da conta (assim nome/retrato/favoritas já são os da conta).
  useEffect(() => {
    if (!userId) { useFriendsStore.getState().stop(); return undefined; }
    if (syncState !== 'synced') return undefined;
    void useFriendsStore.getState().start(userId, currentPublicProfile(userId));
    return undefined;
  }, [userId, syncState, dataRevision]);
  useEffect(() => () => useFriendsStore.getState().stop(), []);

  // Mantém o perfil público atualizado quando o jogador muda nome, retrato ou favoritas.
  useEffect(() => {
    if (!userId) return undefined;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void useFriendsStore.getState().syncProfile(currentPublicProfile(userId)); }, 1500);
    };
    const unsubscribeProfile = useProfileStore.subscribe(schedule);
    const unsubscribeNames = useCollectionStore.subscribe((state, prev) => { if (state.owned !== prev.owned) schedule(); });
    return () => { unsubscribeProfile(); unsubscribeNames(); if (timer) clearTimeout(timer); };
  }, [userId]);

  useEffect(() => { useFriendsStore.getState().setMyStatus(inDuel ? 'in-duel' : 'online'); }, [inDuel]);

  // Convite aceito (pelos dois lados): cada jogador abre a sala direta uma única vez.
  useEffect(() => {
    if (!userId || inDuel) return;
    const accepted = invites.find((invite) => invite.status === 'accepted' && !joined.includes(invite.id));
    if (!accepted || !supabase) return;
    useFriendsStore.getState().markJoined(accepted.id);
    void supabase.auth.getSession().then(({ data }) => {
      const accessToken = data.session?.access_token;
      if (!accessToken) { useFriendsStore.setState({ notice: { id: Date.now(), kind: 'error', text: 'Sessão expirada. Entre novamente para duelar.' } }); return; }
      useGameStore.getState().startChallenge(accepted.id, accessToken);
      startCallback.current();
    });
  }, [userId, inDuel, invites, joined]);
}
