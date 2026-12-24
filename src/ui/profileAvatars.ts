import type { ProgressSnapshot } from './freeDuelProgress';

/**
 * Fotos de perfil: o retrato padrão do jogador e os dos duelistas que ele já derrotou.
 * Um retrato bloqueado nunca pode ser escolhido nem exibido (a regra vale também para dados salvos antigos).
 */
export type AvatarId = 'yugi' | 'simon' | 'royal-guard' | 'iona' | 'dartz';

export interface AvatarOption {
  id: AvatarId;
  label: string;
  src: string;
  /** Quem precisa ser derrotado para liberar; `null` = sempre disponível (retrato inicial). */
  defeat: keyof Pick<ProgressSnapshot, 'simonDefeatCount' | 'ionaDefeatCount' | 'royalGuardDefeatCount' | 'dartzDefeatCount'> | null;
  hint: string;
}

export const DEFAULT_AVATAR: AvatarId = 'yugi';

export const AVATAR_OPTIONS: readonly AvatarOption[] = [
  { id: 'yugi', label: 'Duelista', src: '/assets/portraits/yugi-muto-centered.webp', defeat: null, hint: 'Retrato inicial' },
  { id: 'simon', label: 'Simon Muran', src: '/assets/portraits/simon-muran-centered.webp', defeat: 'simonDefeatCount', hint: 'Derrote Simon Muran' },
  { id: 'royal-guard', label: 'Guarda Real', src: '/assets/portraits/royal-guard-centered.webp', defeat: 'royalGuardDefeatCount', hint: 'Derrote o Guarda Real' },
  { id: 'iona', label: 'Iona', src: '/assets/portraits/iona-demon-centered.webp', defeat: 'ionaDefeatCount', hint: 'Derrote Iona' },
  { id: 'dartz', label: 'Dartz', src: '/assets/portraits/dartz-centered.webp', defeat: 'dartzDefeatCount', hint: 'Derrote Dartz' },
];

type DefeatCounts = Partial<Pick<ProgressSnapshot, 'simonDefeatCount' | 'ionaDefeatCount' | 'royalGuardDefeatCount' | 'dartzDefeatCount'>>;

export function isAvatarId(value: unknown): value is AvatarId {
  return AVATAR_OPTIONS.some((option) => option.id === value);
}

export function isAvatarUnlocked(id: AvatarId, progress: DefeatCounts): boolean {
  const option = AVATAR_OPTIONS.find((candidate) => candidate.id === id);
  if (!option) return false;
  if (option.defeat === null) return true;
  return (progress[option.defeat] ?? 0) > 0;
}

/** Retrato a exibir: o escolhido se ainda estiver liberado, senão o inicial. */
export function resolveAvatar(id: AvatarId, progress: DefeatCounts): AvatarOption {
  const wanted = AVATAR_OPTIONS.find((option) => option.id === id) ?? AVATAR_OPTIONS[0];
  return isAvatarUnlocked(wanted.id, progress) ? wanted : AVATAR_OPTIONS[0];
}
