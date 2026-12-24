import { supabase } from '../lib/supabase';

export type RankedProfile = {
  user_id: string; display_name: string; season_key: string; tier: number; stars: number; xp: number;
  season_xp: number; season_wins: number; season_losses: number; wins: number; losses: number; total_matches: number;
};
export type RankedSeason = { season_key: string; status: 'active' | 'closing'; starts_at: string; ends_at: string };
export type LeaderboardRow = { rank_position: number; display_name: string; tier: number; stars: number; xp: number; season_xp: number; season_wins: number; season_losses: number; is_me: boolean; public_id?: string | null; avatar?: string | null };
export type RankedMatchRow = {
  match_id: string; winner_id: string; loser_id: string; winner_name: string; loser_name: string; reason: string;
  winner_xp_delta: number; loser_xp_delta: number; winner_after: { tier: number; stars: number; xp: number; change?: string };
  loser_after: { tier: number; stars: number; xp: number; change?: string }; created_at: string;
};
export type PastSeasonRow = { season_key: string; final_position: number; tier: number; stars: number; season_xp: number; season_wins: number; season_losses: number };

function client() {
  if (!supabase) throw new Error('Supabase não configurado');
  return supabase;
}
function check<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

/** Perfil ranqueado da conta autenticada (criado com o estado inicial se for a primeira vez). Dados vêm do banco, nunca do navegador. */
export async function loadMyProfile(displayName: string): Promise<RankedProfile> {
  return check(await client().rpc('ranked_ensure_my_profile', { p_display_name: displayName })) as RankedProfile;
}
export async function loadSeason(): Promise<RankedSeason | null> {
  const rows = check(await client().rpc('ranked_season_info')) as RankedSeason[];
  return rows[0] ?? null;
}
export async function loadMyPosition(): Promise<{ rank: number | null; total: number }> {
  const rows = check(await client().rpc('ranked_my_position')) as { rank_position: number | null; total: number }[];
  const row = rows[0];
  return { rank: row?.rank_position == null ? null : Number(row.rank_position), total: Number(row?.total ?? 0) };
}
export async function loadLeaderboard(limit: number, offset: number): Promise<LeaderboardRow[]> {
  // v2 traz retrato + ID público; se a migração ainda não foi aplicada, cai no placar original.
  const v2 = await client().rpc('ranked_leaderboard_v2', { p_limit: limit, p_offset: offset });
  const rows = (v2.error ? check(await client().rpc('ranked_leaderboard', { p_limit: limit, p_offset: offset })) : v2.data) as LeaderboardRow[];
  return rows.map((row) => ({ ...row, rank_position: Number(row.rank_position) }));
}
export async function loadHistory(limit: number, offset: number): Promise<RankedMatchRow[]> {
  // A RLS já restringe às partidas do usuário; o índice (winner_id|loser_id, created_at) serve a ordenação.
  return check(await client().from('ranked_matches').select('*').order('created_at', { ascending: false }).range(offset, offset + limit - 1)) as RankedMatchRow[];
}
export async function loadPastSeasons(): Promise<PastSeasonRow[]> {
  return check(await client().from('ranked_season_results').select('season_key, final_position, tier, stars, season_xp, season_wins, season_losses').order('season_key', { ascending: false }).limit(12)) as PastSeasonRow[];
}
