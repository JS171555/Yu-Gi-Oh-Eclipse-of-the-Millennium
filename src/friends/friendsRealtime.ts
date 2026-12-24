import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { PresenceStatus } from './friendsApi';

const POLL_MS = 30_000;
const PRESENCE_CHANNEL = 'eclipse-friends-presence';

export interface FriendsRealtime {
  setStatus(status: PresenceStatus): void;
  stop(): void;
}

/**
 * Tempo real dos amigos: mudanças nas tabelas (pedidos, amizades, convites) chegam pelo Supabase Realtime
 * (a RLS entrega só as linhas do jogador) e a presença usa um canal de Presence indexado pelo ID público.
 * A presença é apenas informativa; nada de segurança depende dela. Há também uma varredura periódica
 * como rede de segurança caso o Realtime caia.
 */
export function startFriendsRealtime(options: { publicId: string; onChange: () => void; onPresence: (state: Record<string, PresenceStatus>) => void; initialStatus?: PresenceStatus }): FriendsRealtime {
  const client = supabase;
  if (!client) return { setStatus: () => undefined, stop: () => undefined };
  let status: PresenceStatus = options.initialStatus ?? 'online';
  let stopped = false;
  let debounce: ReturnType<typeof setTimeout> | null = null;
  const changed = () => {
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => { debounce = null; if (!stopped) options.onChange(); }, 250);
  };

  const data: RealtimeChannel = client.channel(`eclipse-friends-${options.publicId}`);
  for (const table of ['friend_requests', 'friendships', 'duel_invites']) {
    data.on('postgres_changes', { event: '*', schema: 'public', table }, changed);
  }
  data.subscribe();

  const presence: RealtimeChannel = client.channel(PRESENCE_CHANNEL, { config: { presence: { key: options.publicId } } });
  const publish = () => {
    const raw = presence.presenceState() as Record<string, Array<{ status?: string }>>;
    const next: Record<string, PresenceStatus> = {};
    for (const [key, metas] of Object.entries(raw)) {
      if (key === options.publicId || !/^[A-HJ-NP-Z2-9]{8}$/.test(key)) continue;
      next[key] = metas.some((meta) => meta.status === 'in-duel') ? 'in-duel' : 'online';
    }
    options.onPresence(next);
  };
  presence.on('presence', { event: 'sync' }, publish);
  presence.subscribe((state) => { if (state === 'SUBSCRIBED') void presence.track({ status }); });

  const poll = setInterval(() => { if (typeof document === 'undefined' || document.visibilityState === 'visible') options.onChange(); }, POLL_MS);
  const onVisible = () => { if (document.visibilityState === 'visible') options.onChange(); };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);

  return {
    setStatus(next) {
      if (next === status) return;
      status = next;
      void presence.track({ status });
    },
    stop() {
      stopped = true;
      if (debounce) clearTimeout(debounce);
      clearInterval(poll);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
      void client.removeChannel(data);
      void client.removeChannel(presence);
    },
  };
}
