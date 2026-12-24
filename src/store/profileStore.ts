import { create } from 'zustand';
import { db } from '../data';
import { DEFAULT_AVATAR, isAvatarId, type AvatarId } from '../ui/profileAvatars';

/**
 * Perfil do jogador (nome de exibição, foto e 5 cartas favoritas). É só apresentação:
 * XP, elo e histórico vêm do servidor e nunca passam por aqui. Salvo no aparelho e sincronizado
 * com a conta (dentro de `settings.profile` do save). Convidados usam só o aparelho.
 */
export const PROFILE_STORAGE_KEY = 'eclipse:profile';
export const PROFILE_NAME_MIN = 2;
export const PROFILE_NAME_MAX = 24;
export const PROFILE_FAVORITES_MAX = 5;

export interface ProfileSnapshot {
  /** `null` = ainda não escolheu (a conta nova vê o pedido de nome). */
  name: string | null;
  avatar: AvatarId;
  favorites: number[];
}

export const EMPTY_PROFILE: ProfileSnapshot = { name: null, avatar: DEFAULT_AVATAR, favorites: [] };

/** Nome limpo (sem espaços extras) ou `null` se inválido. Sem caracteres de controle. */
export function cleanProfileName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  // eslint-disable-next-line no-control-regex
  const name = value.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
  return name.length >= PROFILE_NAME_MIN && name.length <= PROFILE_NAME_MAX ? name : null;
}

export function sanitizeProfile(raw: unknown): ProfileSnapshot {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const favorites = Array.isArray(value.favorites)
    ? [...new Set(value.favorites.map(Number).filter((id) => Number.isInteger(id) && !!db.findCard(id)))].slice(0, PROFILE_FAVORITES_MAX)
    : [];
  return { name: cleanProfileName(value.name), avatar: isAvatarId(value.avatar) ? value.avatar : DEFAULT_AVATAR, favorites };
}

function load(): ProfileSnapshot {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return { ...EMPTY_PROFILE };
    return sanitizeProfile(JSON.parse(window.localStorage.getItem(PROFILE_STORAGE_KEY) ?? 'null'));
  } catch {
    return { ...EMPTY_PROFILE };
  }
}

function save(profile: ProfileSnapshot): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Sem armazenamento: o perfil vale só nesta sessão.
  }
}

export interface ProfileStore extends ProfileSnapshot {
  /** Define o nome; devolve `false` se for inválido. */
  setName: (name: string) => boolean;
  setAvatar: (avatar: AvatarId) => void;
  /** Troca as cartas favoritas (até 5, sem repetição, só cartas existentes). */
  setFavorites: (cardIds: readonly number[]) => void;
  /** Troca o perfil inteiro (ao carregar a conta) ou volta ao vazio (ao sair). */
  replaceProfile: (raw: unknown) => void;
}

export function getProfileSnapshot(): ProfileSnapshot {
  const { name, avatar, favorites } = useProfileStore.getState();
  return { name, avatar, favorites: [...favorites] };
}

export const useProfileStore = create<ProfileStore>((set, get) => {
  const commit = (patch: Partial<ProfileSnapshot>) => {
    const next: ProfileSnapshot = { name: get().name, avatar: get().avatar, favorites: get().favorites, ...patch };
    set(next);
    save(next);
  };
  return {
    ...load(),
    setName: (name) => {
      const clean = cleanProfileName(name);
      if (!clean) return false;
      commit({ name: clean });
      return true;
    },
    setAvatar: (avatar) => { if (isAvatarId(avatar)) commit({ avatar }); },
    setFavorites: (cardIds) => commit({ favorites: sanitizeProfile({ favorites: cardIds }).favorites }),
    replaceProfile: (raw) => {
      const next = sanitizeProfile(raw);
      set(next);
      save(next);
    },
  };
});
