import { create } from 'zustand';
import { RANKED_CONFIG } from './rankConfig';
import { loadHistory, loadLeaderboard, loadMyPosition, loadMyProfile, loadPastSeasons, loadSeason, type LeaderboardRow, type PastSeasonRow, type RankedMatchRow, type RankedProfile, type RankedSeason } from './rankedApi';

type RankedStore = {
  userId: string | null;
  profile: RankedProfile | null;
  season: RankedSeason | null;
  position: { rank: number | null; total: number } | null;
  leaderboard: LeaderboardRow[];
  leaderboardDone: boolean;
  history: RankedMatchRow[];
  historyDone: boolean;
  pastSeasons: PastSeasonRow[];
  loading: boolean;
  error: string | null;
  refresh: (userId: string, displayName: string) => Promise<void>;
  loadMoreLeaderboard: () => Promise<void>;
  loadMoreHistory: () => Promise<void>;
  reset: () => void;
};

const empty = { userId: null, profile: null, season: null, position: null, leaderboard: [], leaderboardDone: false, history: [], historyDone: false, pastSeasons: [], loading: false, error: null };
let requestId = 0;

/** Estado de exibição do ranqueado. A fonte da verdade é o Supabase; nada aqui é persistido no navegador. */
export const useRankedStore = create<RankedStore>((set, get) => ({
  ...empty,
  refresh: async (userId, displayName) => {
    // Isolamento entre contas: trocar de usuário descarta tudo do anterior imediatamente.
    if (get().userId !== userId) set({ ...empty, userId });
    const mine = ++requestId;
    set({ loading: true, error: null });
    try {
      const [profile, season, position, leaderboard, history, pastSeasons] = await Promise.all([
        loadMyProfile(displayName), loadSeason(), loadMyPosition(),
        loadLeaderboard(RANKED_CONFIG.leaderboard.pageSize, 0), loadHistory(RANKED_CONFIG.history.pageSize, 0), loadPastSeasons(),
      ]);
      if (mine !== requestId || get().userId !== userId) return;
      set({ profile, season, position, leaderboard, leaderboardDone: leaderboard.length < RANKED_CONFIG.leaderboard.pageSize, history, historyDone: history.length < RANKED_CONFIG.history.pageSize, pastSeasons, loading: false });
    } catch (cause) {
      if (mine !== requestId) return;
      set({ loading: false, error: cause instanceof Error ? cause.message : 'Falha ao carregar o ranqueado' });
    }
  },
  loadMoreLeaderboard: async () => {
    const { leaderboard, leaderboardDone } = get();
    if (leaderboardDone) return;
    const page = await loadLeaderboard(RANKED_CONFIG.leaderboard.pageSize, leaderboard.length);
    set({ leaderboard: [...leaderboard, ...page], leaderboardDone: page.length < RANKED_CONFIG.leaderboard.pageSize });
  },
  loadMoreHistory: async () => {
    const { history, historyDone } = get();
    if (historyDone) return;
    const page = await loadHistory(RANKED_CONFIG.history.pageSize, history.length);
    set({ history: [...history, ...page], historyDone: page.length < RANKED_CONFIG.history.pageSize });
  },
  reset: () => { requestId += 1; set({ ...empty }); },
}));
