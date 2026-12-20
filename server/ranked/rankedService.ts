import { applyResult, type RankChangeKind, type RankOutcome, type RankState } from '../../src/ranked/rankProgression.ts';
import { nextSeasonKey, seasonKeyFor, softResetState } from '../../src/ranked/seasonReset.ts';

/** Chamada de função SQL (RPC). Em produção usa o service_role do Supabase; nos testes, um Postgres local. */
export type RpcCaller = (fn: string, args?: Record<string, unknown>) => Promise<unknown>;

export type RankedProfileRow = {
  user_id: string; display_name: string; season_key: string; tier: number; stars: number; xp: number;
  season_xp: number; season_wins: number; season_losses: number; wins: number; losses: number; total_matches: number; version: number;
};

export type SettleStatus = 'recorded' | 'duplicate' | 'conflict' | 'season_mismatch' | 'unknown_profile' | 'unavailable';
export type SettleResult = { status: SettleStatus; winner?: RankOutcome; loser?: RankOutcome };

const MAX_ATTEMPTS = 5;

function asRow<T>(raw: unknown): T | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || typeof value !== 'object') return null;
  return (value as { user_id?: unknown }).user_id ? (value as T) : null;
}
function stateOf(row: RankedProfileRow): RankState { return { tier: row.tier as RankState['tier'], stars: row.stars, xp: row.xp }; }
function payload(outcome: RankOutcome): Record<string, unknown> {
  return { tier: outcome.after.tier, stars: outcome.after.stars, xp: outcome.after.xp, xp_delta: outcome.xpDelta, season_xp_gain: outcome.seasonXpGain, change: outcome.change satisfies RankChangeKind };
}

export function createRankedService(rpc: RpcCaller, now: () => Date = () => new Date()) {
  /** Perfil do jogador na temporada ativa (cria com estado inicial fixo). null quando não há temporada ativa (virada em andamento). */
  async function getProfile(userId: string, displayName: string, refreshName = false): Promise<RankedProfileRow | null> {
    return asRow<RankedProfileRow>(await rpc('ranked_server_profile', { p_user: userId, p_display_name: displayName, p_refresh_name: refreshName }));
  }

  /**
   * Liquida UMA partida. Os valores de XP são calculados aqui (servidor confiável) a partir do estado
   * persistido; o banco só aceita se o match_id for novo e as versões dos perfis não tiverem mudado
   * (controle otimista) — em conflito relê e recalcula.
   */
  async function settleMatch(input: { matchId: string; winnerId: string; loserId: string; reason: string }): Promise<SettleResult> {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const winner = await getProfile(input.winnerId, 'Duelista');
      const loser = await getProfile(input.loserId, 'Duelista');
      if (!winner || !loser) return { status: 'unavailable' };
      const winOutcome = applyResult(stateOf(winner), true);
      const lossOutcome = applyResult(stateOf(loser), false);
      const response = (await rpc('ranked_record_match', {
        p_match_id: input.matchId, p_season: winner.season_key, p_winner: input.winnerId, p_loser: input.loserId, p_reason: input.reason,
        p_winner_version: winner.version, p_loser_version: loser.version,
        p_winner_after: payload(winOutcome), p_loser_after: payload(lossOutcome),
      })) as { status?: SettleStatus } | null;
      const status = response?.status ?? 'unavailable';
      if (status === 'conflict') continue;
      return status === 'recorded' ? { status, winner: winOutcome, loser: lossOutcome } : { status };
    }
    return { status: 'conflict' };
  }

  type SeasonInfo = { season_key: string; status: 'active' | 'closing'; starts_at: string; ends_at: string };
  async function currentSeason(): Promise<SeasonInfo | null> {
    const rows = (await rpc('ranked_season_info')) as SeasonInfo[] | SeasonInfo | null;
    const row = Array.isArray(rows) ? rows[0] : rows;
    return row && (row as SeasonInfo).season_key ? (row as SeasonInfo) : null;
  }

  async function rolloverStep(from: string, to: string): Promise<'completed' | 'pending' | 'noop' | 'missing'> {
    const status = (await rpc('ranked_season_begin_rollover', { p_from: from, p_to: to })) as string;
    if (status === 'missing') return 'missing';
    // Reentrante: se a temporada já fechou, nada a fazer. Se estiver 'closing', continua de onde parou.
    if (status === 'closed') return 'noop';
    for (let guard = 0; guard < 10_000; guard++) {
      const batch = (await rpc('ranked_season_pending_batch', { p_from: from, p_limit: 500 })) as { user_id: string; tier: number; stars: number; xp: number }[];
      if (!batch || batch.length === 0) break;
      const rows = batch.map((row) => {
        const next = softResetState({ tier: row.tier as RankState['tier'], stars: row.stars, xp: row.xp });
        return { user_id: row.user_id, tier: next.tier, stars: next.stars };
      });
      const applied = Number(await rpc('ranked_season_apply_reset', { p_from: from, p_to: to, p_rows: rows }));
      if (!applied) break; // temporada não está mais em 'closing' (outra instância concluiu)
    }
    return (await rpc('ranked_season_complete_rollover', { p_from: from, p_to: to })) as 'completed' | 'pending' | 'noop';
  }

  /**
   * Garante que a temporada vigente corresponde ao mês atual. Seguro para rodar de várias instâncias e
   * repetidamente: cada passo é idempotente no banco (travas + status) e retoma uma virada interrompida.
   */
  async function maintainSeasons(): Promise<{ active: string | null; rolledTo: string[] }> {
    const targetKey = seasonKeyFor(now());
    const rolledTo: string[] = [];
    let info = await currentSeason();
    if (!info) {
      await rpc('ranked_ensure_active_season', { p_key: targetKey });
      info = await currentSeason();
    }
    for (let guard = 0; info && guard < 36; guard++) {
      const due = info.season_key < targetKey;
      if (!due && info.status === 'active') break;
      const to = nextSeasonKey(info.season_key);
      const result = await rolloverStep(info.season_key, to);
      if (result === 'completed') rolledTo.push(to);
      if (result === 'pending' || result === 'missing') break;
      const after = await currentSeason();
      if (!after || (after.season_key === info.season_key && after.status === info.status)) break;
      info = after;
    }
    return { active: info?.season_key ?? null, rolledTo };
  }

  return { getProfile, settleMatch, currentSeason, maintainSeasons };
}
export type RankedService = ReturnType<typeof createRankedService>;
