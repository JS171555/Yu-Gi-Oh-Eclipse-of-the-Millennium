import { createRankedService, type RpcCaller, type SettleResult } from './rankedService.ts';
import { createSupabaseBackend, type TokenVerifier } from './supabaseBackend.ts';

export type RankedAuthResult =
  | { ok: true; userId: string; displayName: string; tier: number }
  | { ok: false; code: 'INVALID_TOKEN' | 'SEASON_TRANSITION' | 'RANKED_ERROR'; message: string };

export type ChallengeLookup = { status: 'not_found' | 'pending' | 'accepted' | 'declined' | 'cancelled' | 'expired' | 'started'; role: 'challenger' | 'challenged' | null; opponentName: string | null; ownName: string | null };
export type ChallengeVerify = { ok: true; userId: string } | { ok: false; code: 'INVALID_TOKEN' | 'CHALLENGE_ERROR'; message: string };

export type RankedRuntime = {
  /** Valida o access token do Supabase NO SERVIDOR e deriva a identidade da sessão verificada. */
  authenticate(accessToken: string, displayName: string): Promise<RankedAuthResult>;
  settle(input: { matchId: string; winnerId: string; loserId: string; reason: string }): Promise<SettleResult>;
  maintainSeasons(): Promise<unknown>;
  /** Desafios 1v1 entre amigos: valida a sessão, os participantes do convite e consome o convite uma vez. */
  challenge?: {
    verify(accessToken: string): Promise<ChallengeVerify>;
    lookup(inviteId: string, userId: string): Promise<ChallengeLookup>;
    start(inviteId: string): Promise<boolean>;
  };
};

export function sanitizeDisplayName(raw: string): string {
  // eslint-disable-next-line no-control-regex
  const clean = raw.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
  return clean || 'Duelista';
}

export function createRankedRuntime(deps: { rpc: RpcCaller; verifyToken: TokenVerifier; now?: () => Date }): RankedRuntime {
  const service = createRankedService(deps.rpc, deps.now);
  return {
    async authenticate(accessToken, displayName) {
      let identity;
      try { identity = await deps.verifyToken(accessToken); } catch { return { ok: false, code: 'RANKED_ERROR', message: 'Não foi possível validar sua sessão agora' }; }
      if (!identity) return { ok: false, code: 'INVALID_TOKEN', message: 'Sessão inválida ou expirada; entre novamente na sua conta' };
      try {
        const profile = await service.getProfile(identity.userId, sanitizeDisplayName(displayName), true);
        if (!profile) return { ok: false, code: 'SEASON_TRANSITION', message: 'A temporada está em transição; tente novamente em instantes' };
        return { ok: true, userId: identity.userId, displayName: profile.display_name, tier: profile.tier };
      } catch (cause) {
        console.error('[ranked] falha ao carregar perfil', cause);
        return { ok: false, code: 'RANKED_ERROR', message: 'Ranqueado indisponível no momento' };
      }
    },
    settle: (input) => service.settleMatch(input),
    maintainSeasons: () => service.maintainSeasons(),
    challenge: {
      async verify(accessToken) {
        try {
          const identity = await deps.verifyToken(accessToken);
          return identity ? { ok: true, userId: identity.userId } : { ok: false, code: 'INVALID_TOKEN', message: 'Sessão inválida ou expirada; entre novamente na sua conta' };
        } catch { return { ok: false, code: 'CHALLENGE_ERROR', message: 'Não foi possível validar sua sessão agora' }; }
      },
      async lookup(inviteId, userId) {
        const data = await deps.rpc('duel_invite_for_join', { p_invite_id: inviteId, p_user_id: userId });
        const row = (Array.isArray(data) ? data[0] : data) as { status?: string; role?: string | null; opponent_name?: string | null; own_name?: string | null } | null;
        return { status: (row?.status ?? 'not_found') as ChallengeLookup['status'], role: (row?.role ?? null) as ChallengeLookup['role'], opponentName: row?.opponent_name ?? null, ownName: row?.own_name ?? null };
      },
      async start(inviteId) { return (await deps.rpc('duel_invite_start', { p_invite_id: inviteId })) === true; },
    },
  };
}

/** Constrói o runtime a partir do ambiente do servidor; null se SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY não estiverem definidos. */
export function createRankedRuntimeFromEnv(env: Record<string, string | undefined> = process.env): RankedRuntime | null {
  const backend = createSupabaseBackend(env);
  return backend ? createRankedRuntime(backend) : null;
}
