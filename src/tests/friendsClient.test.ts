import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  ensureMyPublicProfile: vi.fn(),
  listFriends: vi.fn(),
  listRequests: vi.fn(),
  listDuelInvites: vi.fn(),
  sendFriendRequest: vi.fn(),
  respondFriendRequest: vi.fn(),
  cancelFriendRequest: vi.fn(),
  removeFriend: vi.fn(),
  sendDuelInvite: vi.fn(),
  respondDuelInvite: vi.fn(),
  cancelDuelInvite: vi.fn(),
}));
vi.mock('../friends/friendsApi', async (importOriginal) => ({ ...(await importOriginal<typeof import('../friends/friendsApi')>()), ...api }));

import { FriendsError, formatPublicId, friendsErrorText, looksLikePublicId, normalizePublicId } from '../friends/friendsApi';
import { selectIncomingInvite, selectPendingRequestCount, useFriendsStore } from '../friends/friendsStore';
import { FriendGroup, RequestsPanel } from '../components/friends/FriendsScreen';

const friend = { publicId: 'ABCD2345', name: 'Joey Wheeler', avatar: 'yugi' as const, tier: 3, stars: 2, since: '2026-12-01T00:00:00Z' };
const request = (over: Record<string, unknown> = {}) => ({ id: 'r1', direction: 'incoming' as const, publicId: 'ZXCV6789', name: 'Mai Valentine', avatar: 'iona' as const, tier: null, stars: null, createdAt: '2026-12-02T00:00:00Z', ...over });

beforeEach(() => {
  vi.clearAllMocks();
  useFriendsStore.getState().stop();
  api.ensureMyPublicProfile.mockResolvedValue({ publicId: 'MEUID234', name: 'Eu' });
  api.listFriends.mockResolvedValue([]);
  api.listRequests.mockResolvedValue([]);
  api.listDuelInvites.mockResolvedValue([]);
});

describe('amigos: utilidades do ID público', () => {
  it('formata, normaliza e reconhece IDs', () => {
    expect(formatPublicId('ABCD2345')).toBe('ABCD-2345');
    expect(normalizePublicId(' abcd-2345 ')).toBe('ABCD2345');
    expect(looksLikePublicId('abcd-2345')).toBe(true);
    expect(looksLikePublicId('Kaiba')).toBe(false);
    expect(looksLikePublicId('ABCD-2340')).toBe(false); // 0 e 1/I/O não existem no alfabeto de IDs
  });

  it('traduz códigos do banco em mensagens claras e esconde detalhes técnicos', () => {
    expect(friendsErrorText(new FriendsError('CANNOT_ADD_SELF', 'CANNOT_ADD_SELF'))).toContain('a si mesmo');
    expect(friendsErrorText(new FriendsError('ALREADY_FRIENDS', 'x'))).toContain('já são amigos');
    expect(friendsErrorText(new FriendsError('TARGET_BUSY', 'x'))).toContain('outro convite');
    expect(friendsErrorText(new FriendsError('UNKNOWN', 'select * from secrets'))).not.toContain('secrets');
    expect(friendsErrorText(new Error('fetch failed'))).toContain('Sem conexão');
  });
});

describe('amigos: store', () => {
  it('start publica o perfil, carrega as listas e expõe o ID público', async () => {
    api.listFriends.mockResolvedValue([friend]);
    api.listRequests.mockResolvedValue([request()]);
    await useFriendsStore.getState().start('u1', { name: 'Eu', avatar: 'yugi', favorites: [1, 2] });
    const s = useFriendsStore.getState();
    expect(api.ensureMyPublicProfile).toHaveBeenCalledWith('Eu', 'yugi', [1, 2]);
    expect(s.myPublicId).toBe('MEUID234');
    expect(s.friends).toHaveLength(1);
    expect(s.loaded).toBe(true);
    expect(selectPendingRequestCount(s)).toBe(1);
  });

  it('só pedidos RECEBIDOS contam para a bolinha do menu', () => {
    expect(selectPendingRequestCount({ requests: [request(), request({ id: 'r2', direction: 'outgoing' })] })).toBe(1);
    expect(selectPendingRequestCount({ requests: [request({ direction: 'outgoing' })] })).toBe(0);
  });

  it('ações mostram feedback de sucesso e recarregam as listas', async () => {
    await useFriendsStore.getState().start('u1', { name: 'Eu', avatar: 'yugi', favorites: [] });
    api.sendFriendRequest.mockResolvedValue('sent');
    api.listRequests.mockResolvedValue([request({ direction: 'outgoing' })]);
    expect(await useFriendsStore.getState().sendRequest('ZXCV6789')).toBe(true);
    expect(useFriendsStore.getState().notice).toMatchObject({ kind: 'success', text: 'Pedido de amizade enviado.' });
    expect(useFriendsStore.getState().requests).toHaveLength(1);
    api.sendFriendRequest.mockResolvedValue('accepted');
    await useFriendsStore.getState().sendRequest('ZXCV6789');
    expect(useFriendsStore.getState().notice?.text).toContain('vocês agora são amigos');
  });

  it('erro do servidor vira mensagem amigável e a lista é reconciliada', async () => {
    await useFriendsStore.getState().start('u1', { name: 'Eu', avatar: 'yugi', favorites: [] });
    api.sendFriendRequest.mockRejectedValue(new FriendsError('REQUEST_ALREADY_SENT', 'REQUEST_ALREADY_SENT'));
    const listCalls = api.listFriends.mock.calls.length;
    expect(await useFriendsStore.getState().sendRequest('ZXCV6789')).toBe(false);
    expect(useFriendsStore.getState().notice).toMatchObject({ kind: 'error', text: 'Você já enviou um pedido para este jogador.' });
    await vi.waitFor(() => expect(api.listFriends.mock.calls.length).toBeGreaterThan(listCalls));
  });

  it('aceitar, recusar, cancelar, remover e desafiar chamam a API certa', async () => {
    await useFriendsStore.getState().start('u1', { name: 'Eu', avatar: 'yugi', favorites: [] });
    for (const fn of [api.respondFriendRequest, api.cancelFriendRequest, api.removeFriend, api.sendDuelInvite, api.respondDuelInvite, api.cancelDuelInvite]) fn.mockResolvedValue('ok');
    const s = useFriendsStore.getState();
    await s.respondRequest('r1', true); await s.respondRequest('r2', false); await s.cancelRequest('r3'); await s.remove('ABCD2345');
    await s.challenge('ABCD2345'); await s.respondInvite('i1', true); await s.cancelInvite('i2');
    expect(api.respondFriendRequest.mock.calls).toEqual([['r1', true], ['r2', false]]);
    expect(api.cancelFriendRequest).toHaveBeenCalledWith('r3');
    expect(api.removeFriend).toHaveBeenCalledWith('ABCD2345');
    expect(api.sendDuelInvite).toHaveBeenCalledWith('ABCD2345');
    expect(api.respondDuelInvite).toHaveBeenCalledWith('i1', true);
    expect(api.cancelDuelInvite).toHaveBeenCalledWith('i2');
  });

  it('falha ao carregar mostra erro (sem travar o carregamento) e stop descarta tudo (isolamento entre contas)', async () => {
    api.listFriends.mockRejectedValue(new Error('rede'));
    await useFriendsStore.getState().start('u1', { name: 'Eu', avatar: 'yugi', favorites: [] });
    expect(useFriendsStore.getState()).toMatchObject({ loaded: true, loading: false, error: expect.stringContaining('Sem conexão') });
    api.listFriends.mockResolvedValue([friend]);
    await useFriendsStore.getState().refresh();
    expect(useFriendsStore.getState().friends).toHaveLength(1);
    useFriendsStore.getState().stop();
    expect(useFriendsStore.getState()).toMatchObject({ userId: null, myPublicId: null, friends: [], requests: [], invites: [] });
  });

  it('start com perfil público indisponível (sem migração aplicada) mostra erro em vez de quebrar', async () => {
    api.ensureMyPublicProfile.mockRejectedValue(new FriendsError('UNKNOWN', 'function friends_ensure_profile does not exist'));
    await useFriendsStore.getState().start('u1', { name: 'Eu', avatar: 'yugi', favorites: [] });
    expect(useFriendsStore.getState().error).toBeTruthy();
    expect(useFriendsStore.getState().loaded).toBe(true);
  });

  it('seleciona o convite recebido pendente e registra convites já abertos uma só vez', () => {
    const invite = { id: 'i1', direction: 'incoming' as const, status: 'pending' as const, publicId: 'ABCD2345', name: 'Joey', avatar: 'yugi' as const, expiresAt: '2026-12-24T00:00:00Z', createdAt: '2026-12-24T00:00:00Z' };
    expect(selectIncomingInvite({ invites: [invite] })?.id).toBe('i1');
    expect(selectIncomingInvite({ invites: [{ ...invite, status: 'accepted' }] })).toBeNull();
    expect(selectIncomingInvite({ invites: [{ ...invite, direction: 'outgoing' }] })).toBeNull();
    useFriendsStore.getState().markJoined('i1'); useFriendsStore.getState().markJoined('i1');
    expect(useFriendsStore.getState().joinedInvites).toEqual(['i1']);
  });
});

describe('amigos: telas (renderização)', () => {
  it('lista de amigos mostra avatar, nome, ID, status e ações; online é destacado e offline não desafia', () => {
    const statusOf = (id: string) => (id === 'ABCD2345' ? ('online' as const) : ('offline' as const));
    const online = renderToStaticMarkup(createElement(FriendGroup, { title: 'Online', count: 1, tone: 'online', friends: [friend], statusOf, onOpenProfile: () => undefined, canChallenge: true }));
    expect(online).toContain('Joey Wheeler');
    expect(online).not.toContain('ABCD-2345'); // o ID não se repete na lista; fica no perfil
    expect(online).toContain('Ver perfil de Joey Wheeler');
    expect(online).toContain('Desafiar');
    expect(/data-testid="friend-challenge"/.test(online) && !/disabled=""[^>]*data-testid="friend-challenge"|data-testid="friend-challenge"[^>]*disabled=""/.test(online)).toBe(true);
    const offline = renderToStaticMarkup(createElement(FriendGroup, { title: 'Offline', count: 1, tone: 'offline', friends: [friend], statusOf: () => 'offline' as const, onOpenProfile: () => undefined, canChallenge: false }));
    expect(offline).toContain('Offline');
    expect(offline).not.toContain('friend-challenge'); // amigo offline não tem botão de desafio
    const inDuel = renderToStaticMarkup(createElement(FriendGroup, { title: 'Online', count: 1, tone: 'online', friends: [friend], statusOf: () => 'in-duel' as const, onOpenProfile: () => undefined, canChallenge: true }));
    expect(inDuel).toContain('Em duelo');
    expect(inDuel).toMatch(/<button[^>]*disabled=""[^>]*data-testid="friend-challenge"|<button[^>]*data-testid="friend-challenge"[^>]*disabled=""/);
  });

  it('grupo online vazio mostra a mensagem de vazio', () => {
    const html = renderToStaticMarkup(createElement(FriendGroup, { title: 'Online', count: 0, tone: 'online', friends: [], statusOf: () => 'offline' as const, onOpenProfile: () => undefined, canChallenge: true, emptyText: 'Nenhum amigo online agora.' }));
    expect(html).toContain('Nenhum amigo online agora.');
  });

  it('pedidos: recebidos têm aceitar/recusar, enviados têm cancelar e vazio tem estado próprio', () => {
    const both = renderToStaticMarkup(createElement(RequestsPanel, { requests: [request(), request({ id: 'r2', direction: 'outgoing', name: 'Tea Gardner' })], loaded: true, onOpenProfile: () => undefined }));
    expect(both).toContain('Mai Valentine');
    expect(both).toContain('request-accept');
    expect(both).toContain('request-decline');
    expect(both).toContain('Tea Gardner');
    expect(both).toContain('request-cancel');
    expect(renderToStaticMarkup(createElement(RequestsPanel, { requests: [], loaded: true, onOpenProfile: () => undefined }))).toContain('Nenhum pedido de amizade pendente');
    expect(renderToStaticMarkup(createElement(RequestsPanel, { requests: [], loaded: false, onOpenProfile: () => undefined }))).toContain('aria-busy="true"');
  });

  it('convidado vê o aviso para entrar, sem listas', async () => {
    const { FriendsScreen } = await import('../components/friends/FriendsScreen');
    const html = renderToStaticMarkup(createElement(FriendsScreen, { onBack: () => undefined, onOpenProfile: () => undefined }));
    expect(html).toContain('data-testid="friends-screen"');
    expect(html).toContain('data-testid="friends-guest"');
    expect(html).not.toContain('friends-tab-requests');
  });
});
