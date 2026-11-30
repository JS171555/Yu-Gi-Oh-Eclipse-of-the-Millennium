import type { BattleOutcome } from '../engine/battleRules';

export type BadgeTone = 'win' | 'lose' | 'draw' | 'neutral' | 'unknown';

/** Texto curto do resultado previsto de um ataque (null = alvo oculto, resultado desconhecido). */
export function battleBadge(o: BattleOutcome | null): { text: string; tone: BadgeTone } {
  if (!o) return { text: '?', tone: 'unknown' };
  if (o.defenderDestroyed && o.attackerDestroyed) return { text: 'Troca', tone: 'draw' };
  if (o.defenderDestroyed) return { text: o.damageToDefender > 0 ? `Vence −${o.damageToDefender}` : 'Vence', tone: 'win' };
  if (o.attackerDestroyed) return { text: `Perde −${o.damageToAttacker}`, tone: 'lose' };
  if (o.damageToAttacker > 0) return { text: `Rebate −${o.damageToAttacker}`, tone: 'lose' };
  return { text: 'Nada', tone: 'neutral' };
}

export const BADGE_CLASS: Record<BadgeTone, string> = {
  win: 'bg-emerald-700 text-white',
  lose: 'bg-crimson text-white',
  draw: 'bg-amber-600 text-black',
  neutral: 'bg-slate-600 text-white',
  unknown: 'bg-slate-700 text-amber-100',
};
