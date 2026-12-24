import { AVATAR_OPTIONS, type AvatarId } from '../../ui/profileAvatars';
import { getTierConfig } from '../../ranked/rankConfig';
import type { PresenceStatus } from '../../friends/friendsApi';

export type FriendStatus = PresenceStatus | 'offline';

export const STATUS_LABEL: Record<FriendStatus, string> = { online: 'Online', 'in-duel': 'Em duelo', offline: 'Offline' };

/** Retrato público de um jogador (qualquer retrato é exibido; o bloqueio vale só para quem escolhe). */
export function avatarSrc(id: AvatarId): string {
  return (AVATAR_OPTIONS.find((option) => option.id === id) ?? AVATAR_OPTIONS[0]).src;
}

export function FriendAvatar({ avatar, status, size = 48 }: { avatar: AvatarId; status?: FriendStatus; size?: number }) {
  return (
    <span className={`friend-avatar${status ? ` is-${status}` : ''}`} style={{ width: size, height: size }}>
      <img src={avatarSrc(avatar)} alt="" width={size} height={size} decoding="async" draggable={false} loading="lazy" />
      {status ? <i className="friend-avatar__dot" role="img" aria-label={STATUS_LABEL[status]} /> : null}
    </span>
  );
}

/** Selo de elo compacto (emblema + nome), ou nada se o jogador ainda não tem perfil ranqueado. */
export function TierTag({ tier, stars }: { tier: number | null; stars: number | null }) {
  if (!tier) return <span className="friend-tier is-none">Sem elo</span>;
  const config = getTierConfig(tier as 1 | 2 | 3 | 4 | 5 | 6);
  return (
    <span className="friend-tier" data-tier={config.key}>
      <img src={`/assets/ranked/rank-${config.key}.webp`} alt="" width={20} height={20} decoding="async" draggable={false} loading="lazy" />
      {config.name}{stars ? <small>{stars}★</small> : null}
    </span>
  );
}

export function AttackIcon({ small = false }: { small?: boolean }) {
  return <img className={`friends-ico${small ? ' is-sm' : ''}`} src="/assets/duel-buttons/mobile/attack.webp" alt="" width={128} height={128} aria-hidden="true" draggable={false} />;
}

export function CancelAttackIcon({ small = false }: { small?: boolean }) {
  return <img className={`friends-ico${small ? ' is-sm' : ''}`} src="/assets/duel-buttons/mobile/cancel-attack.webp" alt="" width={128} height={128} aria-hidden="true" draggable={false} />;
}
