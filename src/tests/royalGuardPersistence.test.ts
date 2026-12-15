import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const remoteSave = vi.hoisted(() => ({
  row: null as Record<string, any> | null,
  upserts: [] as Record<string, any>[],
}));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'royal-guard-player' } } } })),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn(async () => ({ data: remoteSave.row, error: null })),
        })),
      })),
      upsert: vi.fn(async (row: Record<string, any>) => {
        remoteSave.row = row;
        remoteSave.upserts.push(row);
        return { error: null };
      }),
    })),
  },
}));

function stubLocalStorage() {
  const values = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
  vi.stubGlobal('window', { localStorage, location: { href: 'https://eclipse.test/' } });
  return { values, localStorage };
}

beforeEach(() => {
  remoteSave.row = null;
  remoteSave.upserts.length = 0;
  vi.resetModules();
  stubLocalStorage();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('persistência da vitória do Guarda Real', () => {
  it('sincroniza a vitória real no save remoto e a restaura após reabrir o jogo', async () => {
    const { useAuthStore } = await import('../store/authStore');
    useAuthStore.getState().init();
    await vi.waitFor(() => expect(useAuthStore.getState().syncState).toBe('synced'));

    const [{ createGame }, { db, ROYAL_GUARD_DUELIST_ID }, progress] = await Promise.all([
      import('../engine/gameEngine'),
      import('../data'),
      import('../ui/freeDuelProgress'),
    ]);
    const { state } = createGame({
      seed: 42,
      playerDeck: db.starterDeck.cards,
      duelistId: ROYAL_GUARD_DUELIST_ID,
    });
    state.winner = 'player';

    expect(state.players.opponent.name).toBe('Guarda Real');
    expect(progress.recordRoyalGuardVictory(state)).toBe(true);
    expect(progress.getRoyalGuardDefeatCount()).toBe(1);

    expect(await useAuthStore.getState().syncNow()).toBe(true);
    expect(remoteSave.row?.progress.royalGuardDefeatCount).toBe(1);

    vi.resetModules();
    const { useAuthStore: reloadedAuth } = await import('../store/authStore');
    reloadedAuth.getState().init();
    await vi.waitFor(() => expect(reloadedAuth.getState().syncState).toBe('synced'));

    const reloadedProgress = await import('../ui/freeDuelProgress');
    expect(reloadedProgress.getRoyalGuardDefeatCount()).toBe(1);
    expect(reloadedProgress.hasDefeatedRoyalGuard()).toBe(true);
  });
});
