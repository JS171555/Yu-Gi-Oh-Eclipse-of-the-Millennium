import type { GuardianStarName } from '../types/card';

/**
 * Ciclos de vantagem (GuardianStar.java do YGOFM-gamedata; conferido com a
 * Yugipedia): Sun > Moon > Venus > Mercury > Sun e
 * Mars > Jupiter > Saturn > Uranus > Pluto > Neptune > Mars.
 * `STRONG_AGAINST[x]` é a estrela que x vence.
 */
export const STRONG_AGAINST: Readonly<Record<GuardianStarName, GuardianStarName>> = {
  Sun: 'Moon',
  Moon: 'Venus',
  Venus: 'Mercury',
  Mercury: 'Sun',
  Mars: 'Jupiter',
  Jupiter: 'Saturn',
  Saturn: 'Uranus',
  Uranus: 'Pluto',
  Pluto: 'Neptune',
  Neptune: 'Mars',
};

export const STAR_BONUS = 500;

export const isStrongAgainst = (a: GuardianStarName, b: GuardianStarName): boolean => STRONG_AGAINST[a] === b;

/** Quem recebe o bônus de +500 ATK/DEF numa batalha: o atacante, o defensor ou ninguém. */
export function starAdvantage(attacker: GuardianStarName, defender: GuardianStarName): 'attacker' | 'defender' | null {
  if (isStrongAgainst(attacker, defender)) return 'attacker';
  if (isStrongAgainst(defender, attacker)) return 'defender';
  return null;
}
