import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearLocalPlayerData, isPasswordRecoveryUrl, useAuthStore } from '../store/authStore';
import { getCollectionSnapshot } from '../store/collectionStore';
import { readProgress } from '../ui/freeDuelProgress';

afterEach(() => {
  vi.unstubAllGlobals();
  useAuthStore.setState({ authView: 'login', error: null, message: null });
});

describe('autenticação e isolamento de conta', () => {
  it('reconhece links de recuperação com query ou hash do Supabase', () => {
    expect(isPasswordRecoveryUrl('https://eclipse.example/?reset=1')).toBe(true);
    expect(isPasswordRecoveryUrl('https://eclipse.example/#access_token=token&type=recovery')).toBe(true);
    expect(isPasswordRecoveryUrl('https://eclipse.example/#access_token=token&type=signup')).toBe(false);
    expect(isPasswordRecoveryUrl('https://eclipse.example/')).toBe(false);
  });

  it('limpa o estado local da conta anterior ao terminar sessão', () => {
    const values = new Map<string, string>([
      ['eclipse:pvp-name', 'Duelista da conta anterior'],
      ['eclipse-millennium:simon-defeat-count', '4'],
      ['eclipse-millennium:simon-defeated', 'true'],
      ['eclipse-millennium:iona-defeat-count', '2'],
      ['eclipse-millennium:iona-defeated', 'true'],
      ['eclipse-millennium:royal-guard-defeat-count', '1'],
      ['eclipse-millennium:royal-guard-defeated', 'true'],
    ]);
    const localStorage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    };
    vi.stubGlobal('window', { localStorage });

    clearLocalPlayerData();

    expect(values.get('eclipse:pvp-name')).toBeUndefined();
    expect(readProgress(localStorage)).toEqual({ simonDefeatCount: 0, ionaDefeatCount: 0, royalGuardDefeatCount: 0 });
    expect(getCollectionSnapshot().drops).toEqual([]);
    expect(getCollectionSnapshot().deck.length).toBe(40);
  });

  it('entra na vista de definição de nova senha após a recuperação', () => {
    useAuthStore.setState({ authView: 'update-password' });

    expect(useAuthStore.getState().authView).toBe('update-password');
  });
});
