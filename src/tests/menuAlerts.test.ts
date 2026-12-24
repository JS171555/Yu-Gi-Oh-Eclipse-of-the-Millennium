import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
    clear: () => data.clear(),
  };
}

/** Simula "atualizar a página": módulos novos lendo o mesmo localStorage. */
async function freshModules() {
  vi.resetModules();
  const newCards = await import('../store/newCardsStore');
  const shopAlert = await import('../store/shopAlertStore');
  return { ...newCards, ...shopAlert };
}

describe('bolinhas de notificação do menu', () => {
  beforeEach(() => {
    const storage = memoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
    vi.stubGlobal('localStorage', storage);
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  it('carta nova (drop ou compra) acende a bolinha do Deck e sobrevive a recarregar a página', async () => {
    const first = await freshModules();
    first.useNewCardsStore.getState().setScope('u1');
    first.useNewCardsStore.getState().markNew(7);
    expect(first.useNewCardsStore.getState().deckAlert).toBe(true);

    const reloaded = await freshModules();
    reloaded.useNewCardsStore.getState().setScope('u1'); // a sessão restaurada escolhe a conta
    expect(reloaded.useNewCardsStore.getState().fresh).toEqual([7]);
    expect(reloaded.useNewCardsStore.getState().deckAlert).toBe(true);
  });

  it('tocar no ícone apaga a bolinha, mas o selo NOVA da carta fica até ela ser tocada no editor', async () => {
    const m = await freshModules();
    m.useNewCardsStore.getState().setScope('u1');
    m.useNewCardsStore.getState().markNew(7);
    m.useNewCardsStore.getState().markNew(9);
    m.useNewCardsStore.getState().clearDeckAlert();
    expect(m.useNewCardsStore.getState().deckAlert).toBe(false);
    expect(m.useNewCardsStore.getState().fresh).toEqual([9, 7]);

    const reloaded = await freshModules();
    reloaded.useNewCardsStore.getState().setScope('u1');
    expect(reloaded.useNewCardsStore.getState().deckAlert).toBe(false);
    expect(reloaded.useNewCardsStore.getState().fresh).toEqual([9, 7]);

    reloaded.useNewCardsStore.getState().acknowledge(9);
    const again = await freshModules();
    again.useNewCardsStore.getState().setScope('u1');
    expect(again.useNewCardsStore.getState().fresh).toEqual([7]);
  });

  it('uma carta nova depois do toque acende a bolinha de novo', async () => {
    const m = await freshModules();
    m.useNewCardsStore.getState().setScope('u1');
    m.useNewCardsStore.getState().markNew(7);
    m.useNewCardsStore.getState().clearDeckAlert();
    m.useNewCardsStore.getState().markNew(8);
    expect(m.useNewCardsStore.getState().deckAlert).toBe(true);
  });

  it('os avisos são por conta: trocar de conta não mostra nem apaga os da outra', async () => {
    const m = await freshModules();
    m.useNewCardsStore.getState().setScope('u1');
    m.useNewCardsStore.getState().markNew(7);
    m.useNewCardsStore.getState().setScope('u2');
    expect(m.useNewCardsStore.getState().fresh).toEqual([]);
    expect(m.useNewCardsStore.getState().deckAlert).toBe(false);
    m.useNewCardsStore.getState().setScope(null);
    m.useNewCardsStore.getState().setScope('u1');
    expect(m.useNewCardsStore.getState().fresh).toEqual([7]);
  });

  it('retainOwned só tira cartas que a conta não tem; sem nenhuma restante, apaga a bolinha', async () => {
    const m = await freshModules();
    m.useNewCardsStore.getState().setScope('u1');
    m.useNewCardsStore.getState().markNew(7);
    m.useNewCardsStore.getState().markNew(8);
    m.useNewCardsStore.getState().retainOwned({ 8: 1 });
    expect(m.useNewCardsStore.getState().fresh).toEqual([8]);
    expect(m.useNewCardsStore.getState().deckAlert).toBe(true);
    m.useNewCardsStore.getState().retainOwned({});
    expect(m.useNewCardsStore.getState().deckAlert).toBe(false);
  });

  it('formato antigo (lista de ids) ainda é lido', async () => {
    window.localStorage.setItem('yugioh-eclipse:new-cards:v1', JSON.stringify([3, 4]));
    const m = await freshModules();
    expect(m.useNewCardsStore.getState().fresh).toEqual([3, 4]);
    expect(m.useNewCardsStore.getState().deckAlert).toBe(true);
  });

  it('Shop: carta nova na loja (que o jogador não viu) acende a bolinha até tocar, e continua apagada após recarregar', async () => {
    const m = await freshModules();
    m.useShopAlertStore.getState().setScope('u1');
    expect(m.hasUnseenShopCards([10, 11], m.useShopAlertStore.getState().seen)).toBe(true);
    m.useShopAlertStore.getState().markSeen([10, 11]);
    expect(m.hasUnseenShopCards([10, 11], m.useShopAlertStore.getState().seen)).toBe(false);

    const reloaded = await freshModules();
    reloaded.useShopAlertStore.getState().setScope('u1');
    expect(reloaded.hasUnseenShopCards([10, 11], reloaded.useShopAlertStore.getState().seen)).toBe(false);
    // O admin coloca uma carta nova na loja: a bolinha volta.
    expect(reloaded.hasUnseenShopCards([10, 11, 12], reloaded.useShopAlertStore.getState().seen)).toBe(true);
    // Outra conta não herda o "visto".
    reloaded.useShopAlertStore.getState().setScope('u2');
    expect(reloaded.hasUnseenShopCards([10, 11], reloaded.useShopAlertStore.getState().seen)).toBe(true);
  });

  it('o menu desenha a bolinha do Deck só quando há aviso salvo', async () => {
    const props = { onStart: vi.fn(), onDeck: vi.fn(), onOpenFreeDuel: vi.fn(), onOpenSpecialEvents: vi.fn(), onOpenOnline: vi.fn(), onOpenCardShop: vi.fn(), onOpenSettings: vi.fn(), onLogout: vi.fn() };
    await freshModules();
    const { TitleScreen } = await import('../components/TitleScreen');
    expect(renderToStaticMarkup(createElement(TitleScreen, props))).not.toContain('menu-deck-alert');

    // Aviso já salvo antes de a página abrir (o SSR de teste lê o estado inicial da loja).
    window.localStorage.setItem('yugioh-eclipse:new-cards:v1', JSON.stringify({ fresh: [7], deckAlert: true }));
    await freshModules();
    const reopened = await import('../components/TitleScreen');
    const markup = renderToStaticMarkup(createElement(reopened.TitleScreen, props));
    expect(markup).toContain('data-testid="menu-deck-alert"');
    expect(markup).not.toContain('menu-card-shop-alert');
  });
});

describe('sair da conta pelo menu', () => {
  it('o orbe fica inerte durante a animação de sair e o estado "saindo" é zerado ao voltar ao login', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync('src/components/TitleScreen.tsx', 'utf8');
    expect(source).toContain('disabled={leavingTarget !== null || exiting}');
    expect(source).toMatch(/function activateSelectedOption\(\) \{[^}]*if \(exiting\) return undefined;/);
    expect(source).toMatch(/if \(!isAuth\) return;\s*setExiting\(false\);/);
  });
});
