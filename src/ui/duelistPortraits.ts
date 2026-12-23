import { DARTZ_DUELIST_ID, IONA_DUELIST_ID, ROYAL_GUARD_DUELIST_ID } from '../data';

export const PLAYER_PORTRAIT_SRC = '/assets/portraits/yugi-muto-centered.webp';
export const DARTZ_PORTRAIT_SRC = '/assets/portraits/dartz-centered.webp';

/** Retrato do oponente nas telas de duelo (barra do duelista e apresentação). Simon é o padrão. */
export function getOpponentPortraitSrc(opponentId: number): string {
  if (opponentId === DARTZ_DUELIST_ID) return DARTZ_PORTRAIT_SRC;
  if (opponentId === ROYAL_GUARD_DUELIST_ID) return '/assets/portraits/royal-guard-centered.webp';
  if (opponentId === IONA_DUELIST_ID) return '/assets/portraits/iona-demon-centered.webp';
  return '/assets/portraits/simon-muran-centered.webp';
}
