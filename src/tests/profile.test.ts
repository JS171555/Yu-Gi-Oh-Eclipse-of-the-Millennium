import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AVATAR_OPTIONS, isAvatarUnlocked, resolveAvatar } from '../ui/profileAvatars';
import { collectionSummary, currentStreak, daysLeft, toMatchEntries, uniqueDeckCards, winRate } from '../ui/profileStats';
import type { RankedMatchRow } from '../ranked/rankedApi';

const none = { simonDefeatCount: 0, ionaDefeatCount: 0, royalGuardDefeatCount: 0, dartzDefeatCount: 0 };

describe('fotos de perfil', () => {
  it('só o retrato inicial vem liberado; os demais exigem derrotar o duelista', () => {
    expect(AVATAR_OPTIONS.filter((option) => isAvatarUnlocked(option.id, none)).map((option) => option.id)).toEqual(['yugi']);
    expect(isAvatarUnlocked('simon', { ...none, simonDefeatCount: 1 })).toBe(true);
    expect(isAvatarUnlocked('dartz', { ...none, simonDefeatCount: 3 })).toBe(false);
    expect(isAvatarUnlocked('iona', { ...none, ionaDefeatCount: 1 })).toBe(true);
    expect(isAvatarUnlocked('royal-guard', { ...none, royalGuardDefeatCount: 2 })).toBe(true);
  });
  it('um retrato bloqueado nunca é exibido, mesmo que esteja salvo no perfil', () => {
    expect(resolveAvatar('dartz', none).id).toBe('yugi');
    expect(resolveAvatar('dartz', { ...none, dartzDefeatCount: 1 }).id).toBe('dartz');
  });
  it('todos os retratos existem em public', async () => {
    const { existsSync } = await import('node:fs');
    for (const option of AVATAR_OPTIONS) expect(existsSync(`public${option.src}`)).toBe(true);
  });
});

describe('estatísticas do perfil', () => {
  const row = (id: string, winner: string, loser: string, winnerXp = 50, loserXp = -10): RankedMatchRow => ({
    match_id: id, winner_id: winner, loser_id: loser, winner_name: `W-${id}`, loser_name: `L-${id}`, reason: 'life-points',
    winner_xp_delta: winnerXp, loser_xp_delta: loserXp, winner_after: { tier: 1, stars: 1, xp: 50, change: 'star-up' }, loser_after: { tier: 1, stars: 1, xp: 0 }, created_at: '2026-12-20T12:00:00Z',
  });
  it('lê cada partida do ponto de vista do jogador', () => {
    const [won, lost] = toMatchEntries([row('a', 'me', 'x'), row('b', 'y', 'me')], 'me');
    expect(won).toMatchObject({ won: true, opponent: 'L-a', xpDelta: 50, change: 'star-up' });
    expect(lost).toMatchObject({ won: false, opponent: 'W-b', xpDelta: -10 });
  });
  it('sequência atual conta partidas seguidas do mesmo resultado', () => {
    expect(currentStreak([])).toBeNull();
    expect(currentStreak([{ won: true }, { won: true }, { won: false }, { won: true }])).toEqual({ won: true, length: 2 });
    expect(currentStreak([{ won: false }, { won: true }])).toEqual({ won: false, length: 1 });
  });
  it('aproveitamento e dias restantes', () => {
    expect(winRate(0, 0)).toBe(0);
    expect(winRate(2, 3)).toBe(67);
    expect(daysLeft('2026-12-31T00:00:00Z', Date.parse('2026-12-29T12:00:00Z'))).toBe(2);
    expect(daysLeft('2026-12-01T00:00:00Z', Date.parse('2026-12-29T12:00:00Z'))).toBe(0);
  });
  it('resumo da coleção e cartas únicas do deck', () => {
    const summary = collectionSummary({ 1: 2, 2: 1, 3: 0 }, [1, 1, 2], [1, 2, 1]);
    expect(summary).toMatchObject({ unique: 2, copies: 3, deckCards: 3, drops: 3 });
    expect(summary.total).toBeGreaterThan(600);
    expect(uniqueDeckCards([1, 1, 2, 999999])).toEqual([1, 2]);
  });
});

function memoryStorage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, removeItem: (k: string) => { data.delete(k); } };
}

describe('store do perfil', () => {
  beforeEach(() => {
    const storage = memoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
    vi.stubGlobal('localStorage', storage);
    vi.resetModules();
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  it('valida o nome (2 a 24 caracteres, sem espaços extras nem controle)', async () => {
    const { cleanProfileName } = await import('../store/profileStore');
    expect(cleanProfileName('  Yugi   Muto ')).toBe('Yugi Muto');
    expect(cleanProfileName('A')).toBeNull();
    expect(cleanProfileName('x'.repeat(25))).toBeNull();
    expect(cleanProfileName('x'.repeat(24))).toHaveLength(24);
    expect(cleanProfileName('Ab\u0007c')).toBe('Abc');
    expect(cleanProfileName(42)).toBeNull();
  });
  it('guarda no aparelho, sobrevive a recarregar e aceita até 5 cartas favoritas sem repetição', async () => {
    const first = await import('../store/profileStore');
    expect(first.useProfileStore.getState().name).toBeNull();
    expect(first.useProfileStore.getState().setName('Kaiba')).toBe(true);
    expect(first.useProfileStore.getState().setName('x')).toBe(false);
    first.useProfileStore.getState().setFavorites([1, 1, 2, 3, 4, 5, 6, 7]);
    expect(first.useProfileStore.getState().favorites).toEqual([1, 2, 3, 4, 5]);
    first.useProfileStore.getState().setAvatar('simon');

    vi.resetModules();
    const reloaded = await import('../store/profileStore');
    expect(reloaded.getProfileSnapshot()).toEqual({ name: 'Kaiba', avatar: 'simon', favorites: [1, 2, 3, 4, 5] });
  });
  it('dados remotos inválidos viram valores seguros', async () => {
    const { sanitizeProfile, EMPTY_PROFILE } = await import('../store/profileStore');
    expect(sanitizeProfile(null)).toEqual(EMPTY_PROFILE);
    expect(sanitizeProfile({ name: 7, avatar: 'hacker', favorites: ['a', -1, 999999, 2] })).toEqual({ name: null, avatar: 'yugi', favorites: [2] });
  });
  it('o perfil viaja em settings e é limpo ao sair da conta', async () => {
    const auth = await import('node:fs').then((fs) => fs.readFileSync('src/store/authStore.ts', 'utf8'));
    expect(auth).toContain('profile: getProfileSnapshot()');
    expect(auth).toMatch(/replaceProfile\(null\)/);
    expect(auth).toMatch(/replaceProfile\(\(payload\.settings/);
  });
});

describe('tela de perfil', () => {
  it('convidado vê o perfil local e o aviso para entrar, sem dados de ranqueado', async () => {
    const [{ createElement }, { renderToStaticMarkup }, { ProfileScreen }] = await Promise.all([import('react'), import('react-dom/server'), import('../components/ProfileScreen')]);
    const markup = renderToStaticMarkup(createElement(ProfileScreen, { onBack: () => undefined }));
    expect(markup).toContain('data-testid="profile-screen"');
    expect(markup).toContain('Entre na sua conta para jogar o ranqueado');
    expect(markup).toContain('Cartas favoritas');
    expect(markup).not.toContain('Duelistas derrotados');
    expect(markup).not.toContain('data-testid="profile-collection"');
    expect(markup).not.toContain('data-testid="profile-history"');
  });
});
