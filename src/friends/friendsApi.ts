import { supabase } from '../lib/supabase';
import type { AvatarId } from '../ui/profileAvatars';

export type Relation = 'none' | 'friend' | 'outgoing' | 'incoming' | 'self';
export type PresenceStatus = 'online' | 'in-duel';

export interface FriendEntry { publicId: string; name: string; avatar: AvatarId; tier: number | null; stars: number | null; since: string }
export interface FriendRequest { id: string; direction: 'incoming' | 'outgoing'; publicId: string; name: string; avatar: AvatarId; tier: number | null; stars: number | null; createdAt: string }
export interface SearchResult { publicId: string; name: string; avatar: AvatarId; tier: number | null; stars: number | null; relation: Relation }
export interface PublicProfile {
  publicId: string; name: string; avatar: AvatarId; favorites: number[]; memberSince: string;
  tier: number | null; stars: number | null; wins: number; losses: number; totalMatches: number; seasonWins: number; seasonLosses: number; seasonXp: number;
  relation: Relation;
}
export interface DuelInvite { id: string; direction: 'incoming' | 'outgoing'; status: 'pending' | 'accepted'; publicId: string; name: string; avatar: AvatarId; expiresAt: string; createdAt: string }

/** Erro de uma operação de amigos; `code` é o código estável vindo do banco. */
export class FriendsError extends Error {
  constructor(readonly code: string, message: string) { super(message); this.name = 'FriendsError'; }
}

const MESSAGES: Record<string, string> = {
  NOT_AUTHENTICATED: 'Entre na sua conta para usar os amigos.',
  INVALID_NAME: 'Escolha um nome de perfil com 2 a 24 caracteres.',
  PLAYER_NOT_FOUND: 'Jogador não encontrado.',
  CANNOT_ADD_SELF: 'Você não pode adicionar a si mesmo.',
  ALREADY_FRIENDS: 'Vocês já são amigos.',
  REQUEST_ALREADY_SENT: 'Você já enviou um pedido para este jogador.',
  TOO_MANY_REQUESTS: 'Você tem pedidos pendentes demais. Aguarde respostas ou cancele alguns.',
  REQUEST_NOT_FOUND: 'Este pedido não existe mais.',
  REQUEST_NOT_PENDING: 'Este pedido já foi respondido.',
  NOT_FRIENDS: 'Vocês não são amigos.',
  CANNOT_CHALLENGE_SELF: 'Você não pode desafiar a si mesmo.',
  YOU_HAVE_ACTIVE_INVITE: 'Você já tem um convite de duelo em andamento.',
  TARGET_BUSY: 'Este jogador já está com outro convite de duelo.',
  INVITE_NOT_FOUND: 'Este convite não existe mais.',
  INVITE_NOT_PENDING: 'Este convite já foi respondido.',
  INVITE_EXPIRED: 'O convite expirou.',
};
export function friendsErrorText(cause: unknown): string {
  if (cause instanceof FriendsError) return MESSAGES[cause.code] ?? 'Não foi possível concluir a ação. Tente novamente.';
  return 'Sem conexão com o servidor. Tente novamente.';
}

function client() {
  if (!supabase) throw new FriendsError('UNAVAILABLE', 'Supabase não configurado');
  return supabase;
}
async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await client().rpc(fn, args ?? {});
  if (error) {
    const code = /^[A-Z_]+$/.test(error.message) ? error.message : 'UNKNOWN';
    throw new FriendsError(code, error.message);
  }
  return data as T;
}
const rows = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
const toAvatar = (value: unknown): AvatarId => (['yugi', 'simon', 'royal-guard', 'iona', 'dartz'].includes(String(value)) ? (value as AvatarId) : 'yugi');
const num = (value: unknown): number | null => (value === null || value === undefined ? null : Number(value));

/** Formata o ID público para exibição (XXXX-XXXX) e normaliza o que o jogador digita. */
export function formatPublicId(id: string): string { return id.length === 8 ? `${id.slice(0, 4)}-${id.slice(4)}` : id; }
export function normalizePublicId(input: string): string { return input.toUpperCase().replace(/[^A-Z0-9]/g, ''); }
export function looksLikePublicId(input: string): boolean { return /^[A-HJ-NP-Z2-9]{8}$/.test(normalizePublicId(input)) && /^[A-Za-z0-9-\s#]+$/.test(input.trim()); }

/** Publica (ou atualiza) o perfil público e devolve o ID público permanente. */
export async function ensureMyPublicProfile(name: string, avatar: AvatarId, favorites: readonly number[]): Promise<{ publicId: string; name: string }> {
  const [row] = rows<{ public_id: string; display_name: string }>(await rpc('friends_ensure_profile', { p_name: name, p_avatar: avatar, p_favorites: [...favorites] }));
  if (!row) throw new FriendsError('UNKNOWN', 'Perfil público indisponível');
  return { publicId: row.public_id, name: row.display_name };
}
export async function searchPlayers(query: string): Promise<SearchResult[]> {
  const data = rows<Record<string, unknown>>(await rpc('friends_search', { p_query: query }));
  return data.map((r) => ({ publicId: String(r.public_id), name: String(r.display_name), avatar: toAvatar(r.avatar), tier: num(r.tier), stars: num(r.stars), relation: r.relation as Relation }));
}
export async function listFriends(): Promise<FriendEntry[]> {
  return rows<Record<string, unknown>>(await rpc('friends_list')).map((r) => ({ publicId: String(r.public_id), name: String(r.display_name), avatar: toAvatar(r.avatar), tier: num(r.tier), stars: num(r.stars), since: String(r.since) }));
}
export async function listRequests(): Promise<FriendRequest[]> {
  return rows<Record<string, unknown>>(await rpc('friends_requests')).map((r) => ({ id: String(r.id), direction: r.direction as 'incoming' | 'outgoing', publicId: String(r.public_id), name: String(r.display_name), avatar: toAvatar(r.avatar), tier: num(r.tier), stars: num(r.stars), createdAt: String(r.created_at) }));
}
export async function sendFriendRequest(publicId: string): Promise<'sent' | 'accepted'> {
  const [row] = rows<{ result: 'sent' | 'accepted' }>(await rpc('friends_send_request', { p_public_id: publicId }));
  return row?.result ?? 'sent';
}
export const respondFriendRequest = (id: string, accept: boolean) => rpc<string>('friends_respond_request', { p_request_id: id, p_accept: accept });
export const cancelFriendRequest = (id: string) => rpc<string>('friends_cancel_request', { p_request_id: id });
export const removeFriend = (publicId: string) => rpc<string>('friends_remove', { p_public_id: publicId });
export async function loadPublicProfile(publicId: string): Promise<PublicProfile | null> {
  const [r] = rows<Record<string, unknown>>(await rpc('friends_public_profile', { p_public_id: publicId }));
  if (!r) return null;
  return {
    publicId: String(r.public_id), name: String(r.display_name), avatar: toAvatar(r.avatar), favorites: Array.isArray(r.favorites) ? (r.favorites as number[]).map(Number) : [], memberSince: String(r.member_since),
    tier: num(r.tier), stars: num(r.stars), wins: Number(r.wins ?? 0), losses: Number(r.losses ?? 0), totalMatches: Number(r.total_matches ?? 0),
    seasonWins: Number(r.season_wins ?? 0), seasonLosses: Number(r.season_losses ?? 0), seasonXp: Number(r.season_xp ?? 0), relation: r.relation as Relation,
  };
}
export async function sendDuelInvite(publicId: string): Promise<{ id: string; expiresAt: string }> {
  const [row] = rows<{ id: string; expires_at: string }>(await rpc('duel_invite_send', { p_public_id: publicId }));
  if (!row) throw new FriendsError('UNKNOWN', 'Convite indisponível');
  return { id: row.id, expiresAt: row.expires_at };
}
export const respondDuelInvite = (id: string, accept: boolean) => rpc<string>('duel_invite_respond', { p_invite_id: id, p_accept: accept });
export const cancelDuelInvite = (id: string) => rpc<string>('duel_invite_cancel', { p_invite_id: id });
export async function listDuelInvites(): Promise<DuelInvite[]> {
  return rows<Record<string, unknown>>(await rpc('duel_invites_active')).map((r) => ({
    id: String(r.id), direction: r.direction as 'incoming' | 'outgoing', status: r.status as 'pending' | 'accepted', publicId: String(r.public_id), name: String(r.display_name),
    avatar: toAvatar(r.avatar), expiresAt: String(r.expires_at), createdAt: String(r.created_at),
  }));
}
