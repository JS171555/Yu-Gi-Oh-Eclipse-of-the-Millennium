import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const seeded = vi.hoisted(() => ({ requests: [] as Array<{ direction: 'incoming' | 'outgoing' }> }));
vi.mock('../friends/friendsStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../friends/friendsStore')>();
  return { ...actual, useFriendsStore: ((selector: (s: unknown) => unknown) => selector({ requests: seeded.requests })) as unknown as typeof actual.useFriendsStore };
});

import { TitleScreen } from '../components/TitleScreen';

const props = () => ({ onStart: vi.fn(), onDeck: vi.fn(), onOpenFreeDuel: vi.fn(), onOpenSpecialEvents: vi.fn(), onOpenOnline: vi.fn(), onOpenCardShop: vi.fn(), onOpenSettings: vi.fn(), onLogout: vi.fn() });
const button = (markup: string) => /<button\b[^>]*data-testid="menu-friends"[^>]*>/.exec(markup)?.[0] ?? '';

describe('menu: botão de Amigos', () => {
  it('fica ao lado do Perfil, entre ele e o Oracle, com o ícone dedicado', () => {
    const markup = renderToStaticMarkup(createElement(TitleScreen, { ...props(), onOpenProfile: vi.fn(), onOpenFriends: vi.fn() }));
    const order = [...markup.matchAll(/data-testid="menu-(profile|friends|oracle|settings|logout)"/g)].map((m) => m[1]);
    expect(order).toEqual(['profile', 'friends', 'oracle', 'settings', 'logout']);
    expect(markup).toContain('src="/assets/menu/icons/friends.webp"');
    expect(button(markup)).toContain('aria-label="Amigos"');
    expect(button(markup)).not.toContain('disabled');
  });

  it('sem handler o botão fica inerte', () => {
    expect(button(renderToStaticMarkup(createElement(TitleScreen, { ...props(), onOpenProfile: vi.fn() })))).toContain('disabled');
  });

  it('bolinha vermelha só aparece com pedidos recebidos pendentes', () => {
    seeded.requests = [];
    const none = renderToStaticMarkup(createElement(TitleScreen, { ...props(), onOpenFriends: vi.fn() }));
    expect(none).not.toContain('data-testid="menu-friends-alert"');
    seeded.requests = [{ direction: 'outgoing' }];
    expect(renderToStaticMarkup(createElement(TitleScreen, { ...props(), onOpenFriends: vi.fn() }))).not.toContain('data-testid="menu-friends-alert"');
    seeded.requests = [{ direction: 'incoming' }, { direction: 'incoming' }];
    const alert = renderToStaticMarkup(createElement(TitleScreen, { ...props(), onOpenFriends: vi.fn() }));
    expect(alert).toContain('data-testid="menu-friends-alert"');
    expect(button(alert)).toContain('2 pedidos pendentes');
  });
});
